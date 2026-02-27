from fastapi import APIRouter, HTTPException, Request

from app.models.query import QueryRequest, QueryResponse
from app.utils.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)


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
        return await rag_svc.answer(body)
    except RuntimeError as exc:
        # Ollama connectivity or model errors
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        logger.error("query.failed", error=str(exc))
        raise HTTPException(status_code=500, detail="An internal error occurred during query processing.")
