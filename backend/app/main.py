"""
Local RAG Knowledge Assistant — FastAPI entry point.

Service wiring follows the dependency-injection pattern via app.state so
that services are initialised once at startup and shared across requests
without module-level globals.
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import documents, health, query, text
from app.services.embedding_service import EmbeddingService
from app.services.generation_service import GenerationService
from app.services.ingestion_service import IngestionService
from app.services.rag_service import RAGService
from app.services.retrieval_service import RetrievalService
from app.utils.logger import configure_logging, get_logger

settings = get_settings()
configure_logging(log_level=settings.LOG_LEVEL, debug=settings.DEBUG)
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ── Startup ────────────────────────────────────────────────────────
    logger.info(
        "app.startup",
        name=settings.APP_NAME,
        embedding_model=settings.EMBEDDING_MODEL,
        ollama_model=settings.OLLAMA_MODEL,
        chunking_strategy=settings.CHUNKING_STRATEGY,
    )

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(settings.VECTOR_STORE_PATH, exist_ok=True)

    # Instantiate services (order matters for dependencies)
    embedding_svc = EmbeddingService(settings)
    retrieval_svc = RetrievalService(settings, embedding_svc)
    ingestion_svc = IngestionService(settings)
    generation_svc = GenerationService(settings)
    rag_svc = RAGService(retrieval_svc, generation_svc, settings)

    # Load persisted FAISS index
    await retrieval_svc.load()

    # Attach to app.state for router access
    app.state.settings = settings
    app.state.embedding_service = embedding_svc
    app.state.retrieval_service = retrieval_svc
    app.state.ingestion_service = ingestion_svc
    app.state.generation_service = generation_svc
    app.state.rag_service = rag_svc

    logger.info("app.ready")
    yield

    # ── Shutdown ───────────────────────────────────────────────────────
    logger.info("app.shutdown")
    await retrieval_svc.persist()


app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "Fully offline Retrieval-Augmented Generation system. "
        "Upload PDF/TXT documents, then ask questions grounded in their content."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://frontend:3000",
        "http://localhost:80",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api/v1", tags=["health"])
app.include_router(documents.router, prefix="/api/v1/documents", tags=["documents"])
app.include_router(query.router, prefix="/api/v1/query", tags=["query"])
app.include_router(text.router, prefix="/api/v1/text", tags=["text"])
