"""
Generation Service
==================
Communicates with the local Ollama inference server to generate
grounded answers from retrieved context.

The prompt is structured to:
  1. Instruct the model to answer only from context.
  2. Present numbered context chunks clearly.
  3. Ask the question at the end (standard RAG prompt pattern).

Temperature is kept near-zero (0.1) for factual, reproducible answers.
"""

import time

import httpx

from app.config import Settings
from app.utils.logger import get_logger

logger = get_logger(__name__)

_SYSTEM_INSTRUCTION = (
    "You are a precise, knowledgeable assistant. "
    "Answer the user's question using ONLY the information provided in the context below. "
    "If the context does not contain enough information, say so explicitly — do not guess or fabricate. "
    "Keep answers concise, accurate, and well-structured."
)

_SYSTEM_INSTRUCTION_NO_CONTEXT = (
    "You are a helpful, friendly assistant. "
    "Answer the user's question using your general knowledge. "
    "Keep answers concise and accurate."
)

_PROMPT_TEMPLATE = """\
{system_instruction}

=== RETRIEVED CONTEXT ===
{context}
=== END CONTEXT ===

Question: {question}

Answer:"""

_PROMPT_TEMPLATE_NO_CONTEXT = """\
{system_instruction}

Question: {question}

Answer:"""


class GenerationService:
    """Async client for the Ollama /api/generate endpoint."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.base_url = settings.OLLAMA_BASE_URL.rstrip("/")
        self.default_model = settings.OLLAMA_MODEL
        self.timeout = settings.OLLAMA_TIMEOUT

    async def generate(
        self,
        question: str,
        context_chunks: list[str],
        model: str | None = None,
    ) -> tuple[str, float]:
        """
        Generate an answer grounded in *context_chunks*.

        Returns:
            (answer_text, generation_time_ms)

        Raises:
            RuntimeError: If Ollama is unreachable or returns an error.
        """
        model = model or self.default_model
        if context_chunks:
            context = self._format_context(context_chunks)
            prompt = _PROMPT_TEMPLATE.format(
                system_instruction=_SYSTEM_INSTRUCTION,
                context=context,
                question=question,
            )
        else:
            prompt = _PROMPT_TEMPLATE_NO_CONTEXT.format(
                system_instruction=_SYSTEM_INSTRUCTION_NO_CONTEXT,
                question=question,
            )

        payload = {
            "model": model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": 0.1,
                "top_p": 0.9,
                "num_predict": 1024,
            },
        }

        t0 = time.perf_counter()
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/api/generate",
                    json=payload,
                )
                response.raise_for_status()
        except httpx.ConnectError:
            raise RuntimeError(
                f"Cannot connect to Ollama at '{self.base_url}'. "
                "Ensure the Ollama service is running and the OLLAMA_BASE_URL is correct."
            )
        except httpx.HTTPStatusError as exc:
            raise RuntimeError(
                f"Ollama responded with HTTP {exc.response.status_code}: {exc.response.text}"
            )

        elapsed_ms = (time.perf_counter() - t0) * 1000
        data = response.json()
        answer = data.get("response", "").strip()

        logger.info(
            "generation.complete",
            model=model,
            duration_ms=round(elapsed_ms),
            eval_count=data.get("eval_count"),
        )
        return answer, elapsed_ms

    async def list_models(self) -> list[str]:
        """Return the names of locally available Ollama models."""
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.get(f"{self.base_url}/api/tags")
                resp.raise_for_status()
                return [m["name"] for m in resp.json().get("models", [])]
        except Exception as exc:
            logger.warning("generation.list_models_failed", error=str(exc))
            return []

    async def health_check(self) -> bool:
        """Return True if Ollama is reachable."""
        try:
            async with httpx.AsyncClient(timeout=5) as client:
                resp = await client.get(f"{self.base_url}/api/tags")
                return resp.status_code == 200
        except Exception:
            return False

    # ------------------------------------------------------------------

    def _format_context(self, chunks: list[str]) -> str:
        parts = [f"[Chunk {i + 1}]\n{chunk}" for i, chunk in enumerate(chunks)]
        return "\n\n".join(parts)
