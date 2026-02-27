from fastapi import APIRouter, HTTPException, Request, UploadFile, File

from app.models.document import DeleteResponse, DocumentListResponse, UploadResponse
from app.utils.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)


@router.post(
    "/upload",
    response_model=UploadResponse,
    summary="Ingest a PDF or TXT document into the knowledge base",
)
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
) -> UploadResponse:
    settings = request.app.state.settings
    ingestion_svc = request.app.state.ingestion_service
    retrieval_svc = request.app.state.retrieval_service

    # Size guard
    file_bytes = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds the {settings.MAX_UPLOAD_SIZE_MB} MB limit.",
        )

    try:
        doc_meta, chunk_pairs = await ingestion_svc.ingest(file.filename or "upload", file_bytes)
        await retrieval_svc.add_document(doc_meta, chunk_pairs)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception as exc:
        logger.error("documents.upload_failed", filename=file.filename, error=str(exc))
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {exc}")

    return UploadResponse(
        document_id=doc_meta.document_id,
        filename=doc_meta.filename,
        chunks_created=doc_meta.chunk_count,
        message=(
            f"Successfully indexed '{doc_meta.filename}' into "
            f"{doc_meta.chunk_count} searchable chunks."
        ),
    )


@router.get(
    "/",
    response_model=DocumentListResponse,
    summary="List all indexed documents",
)
async def list_documents(request: Request) -> DocumentListResponse:
    retrieval_svc = request.app.state.retrieval_service
    docs = retrieval_svc.list_documents()
    return DocumentListResponse(documents=docs, total=len(docs))


@router.delete(
    "/{document_id}",
    response_model=DeleteResponse,
    summary="Remove a document and all its chunks from the knowledge base",
)
async def delete_document(document_id: str, request: Request) -> DeleteResponse:
    retrieval_svc = request.app.state.retrieval_service
    deleted = await retrieval_svc.delete_document(document_id)
    if not deleted:
        raise HTTPException(
            status_code=404,
            detail=f"Document '{document_id}' not found in the knowledge base.",
        )
    return DeleteResponse(
        document_id=document_id,
        message="Document and all associated chunks removed successfully.",
    )
