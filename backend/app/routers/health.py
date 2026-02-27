from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.utils.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)


class HealthResponse(BaseModel):
    status: str
    ollama_connected: bool
    indexed_chunks: int
    indexed_documents: int
    available_models: list[str]


@router.get("/health", response_model=HealthResponse, summary="System health check")
async def health_check(request: Request) -> HealthResponse:
    """
    Returns connectivity status, available Ollama models,
    and the current size of the vector store.
    """
    gen_svc = request.app.state.generation_service
    retrieval_svc = request.app.state.retrieval_service

    ollama_ok = await gen_svc.health_check()
    models = await gen_svc.list_models() if ollama_ok else []

    return HealthResponse(
        status="ok",
        ollama_connected=ollama_ok,
        indexed_chunks=retrieval_svc.index.ntotal,
        indexed_documents=len(retrieval_svc.documents),
        available_models=models,
    )
