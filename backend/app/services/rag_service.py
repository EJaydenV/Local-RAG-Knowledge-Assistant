"""
RAG Orchestrator
================
Coordinates the full Retrieval-Augmented Generation pipeline:

  1. Retrieve  — embed the query and fetch the top-k most similar chunks.
  2. Assemble  — collect chunk text into an ordered context block.
  3. Generate  — send the context + question to the LLM and return its answer.

Timing is measured at each stage so the UI can display latency breakdowns.
"""

import time

from app.config import Settings
from app.models.query import QueryRequest, QueryResponse
from app.services.generation_service import GenerationService
from app.services.retrieval_service import RetrievalService
from app.utils.logger import get_logger

logger = get_logger(__name__)

_NO_CONTEXT_ANSWER = (
    "I couldn't find relevant information in the knowledge base to answer your question. "
    "Please upload documents that cover the topic you're asking about."
)


class RAGService:
    """
    Thin orchestration layer that wires retrieval and generation together.

    Keeping orchestration separate from the individual services makes it
    easy to swap in alternative retrievers or generators without touching
    the API layer.
    """

    def __init__(
        self,
        retrieval: RetrievalService,
        generation: GenerationService,
        settings: Settings,
    ) -> None:
        self.retrieval = retrieval
        self.generation = generation
        self.settings = settings

    async def answer(self, request: QueryRequest) -> QueryResponse:
        """Run the RAG pipeline and return a structured response."""
        t_total = time.perf_counter()

        top_k = request.top_k or self.settings.TOP_K
        threshold = request.similarity_threshold or self.settings.SIMILARITY_THRESHOLD

        # ── Stage 1: Retrieval ────────────────────────────────────────
        t_retrieval = time.perf_counter()
        chunks = await self.retrieval.search(
            query=request.question,
            top_k=top_k,
            similarity_threshold=threshold,
        )
        retrieval_ms = (time.perf_counter() - t_retrieval) * 1000

        logger.info(
            "rag.retrieval",
            question_preview=request.question[:80],
            chunks_found=len(chunks),
            retrieval_ms=round(retrieval_ms),
        )

        # ── Stage 2: Generation ───────────────────────────────────────
        if not chunks:
            answer_text = _NO_CONTEXT_ANSWER
            gen_ms = 0.0
        else:
            answer_text, gen_ms = await self.generation.generate(
                question=request.question,
                context_chunks=[c.content for c in chunks],
                model=request.model,
            )

        total_ms = (time.perf_counter() - t_total) * 1000
        model_used = request.model or self.settings.OLLAMA_MODEL

        logger.info(
            "rag.complete",
            model=model_used,
            retrieval_ms=round(retrieval_ms),
            gen_ms=round(gen_ms),
            total_ms=round(total_ms),
        )

        return QueryResponse(
            question=request.question,
            answer=answer_text,
            retrieved_chunks=chunks,
            model_used=model_used,
            retrieval_time_ms=round(retrieval_ms, 2),
            generation_time_ms=round(gen_ms, 2),
            total_time_ms=round(total_ms, 2),
        )
