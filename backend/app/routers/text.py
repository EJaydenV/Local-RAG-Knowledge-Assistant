import uuid

from fastapi import APIRouter, HTTPException, Request

from app.models.document import TextIngestionRequest, UploadResponse
from app.utils.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)


@router.post(
    "/ingest",
    response_model=UploadResponse,
    summary="Ingest raw text directly into the knowledge base",
)
async def ingest_text(
    request: Request,
    body: TextIngestionRequest,
) -> UploadResponse:
    ingestion_svc = request.app.state.ingestion_service
    retrieval_svc = request.app.state.retrieval_service

    doc_name = body.doc_name or f"text_{uuid.uuid4().hex[:8]}.txt"
    if not doc_name.endswith(".txt"):
        doc_name += ".txt"

    try:
        file_bytes = body.text.encode("utf-8")
        doc_meta, chunk_pairs = await ingestion_svc.ingest(doc_name, file_bytes)
        await retrieval_svc.add_document(doc_meta, chunk_pairs)
        logger.info("text.ingested", doc_name=doc_name, chunks=doc_meta.chunk_count)
        return UploadResponse(
            document_id=doc_meta.document_id,
            filename=doc_meta.filename,
            chunks_created=doc_meta.chunk_count,
            message=f"Text ingested as '{doc_name}' with {doc_meta.chunk_count} chunks.",
        )
    except Exception as exc:
        logger.error("text.ingest.failed", error=str(exc))
        raise HTTPException(status_code=500, detail=f"Failed to ingest text: {exc}")
