import asyncio
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request

from app.models.query import QueryRequest, QueryResponse
from app.utils.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)


async def _index_conversation(request: Request, question: str, answer: str) -> None:
    """Fire-and-forget: ingest the Q&A pair so future queries can reference it."""
    try:
        ingestion_svc = request.app.state.ingestion_service
        retrieval_svc = request.app.state.retrieval_service
        ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        doc_name = f"conversation_{ts}_{uuid.uuid4().hex[:6]}.txt"
        text = f"Q: {question}\n\nA: {answer}"
        file_bytes = text.encode("utf-8")
        doc_meta, chunk_pairs = await ingestion_svc.ingest(doc_name, file_bytes)
        await retrieval_svc.add_document(doc_meta, chunk_pairs)
        logger.info("conversation.indexed", doc_name=doc_name, chunks=doc_meta.chunk_count)
    except Exception as exc:
        logger.error("conversation.index.failed", error=str(exc))


@router.post(
    "/",
    response_model=QueryResponse,
    summary="Ask a question against the indexed knowledge base",
)
async def query_knowledge_base(
    request: Request,
    body: QueryRequest,
) -> QueryResponse:
    rag_svc = request.app.state.rag_service
    try:
        response = await rag_svc.answer(body)
        # Index the Q&A asynchronously — does not block the response
        asyncio.create_task(
            _index_conversation(request, body.question, response.answer)
        )
        return response
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        logger.error("query.failed", error=str(exc))
        raise HTTPException(status_code=500, detail="An internal error occurred during query processing.")
