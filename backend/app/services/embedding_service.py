"""
Embedding Service
=================
Wraps a sentence-transformers model to produce L2-normalised dense
vector embeddings.  Normalisation ensures that inner-product search
in FAISS is equivalent to cosine similarity — higher score = more similar.
"""

import numpy as np
from sentence_transformers import SentenceTransformer

from app.config import Settings
from app.utils.logger import get_logger

logger = get_logger(__name__)


class EmbeddingService:
    """Generate L2-normalised sentence embeddings via sentence-transformers."""

    def __init__(self, settings: Settings) -> None:
        logger.info("embedding.loading", model=settings.EMBEDDING_MODEL)
        self.model = SentenceTransformer(settings.EMBEDDING_MODEL)
        self.dimension: int = self.model.get_sentence_embedding_dimension()
        logger.info("embedding.ready", dimension=self.dimension)

    def embed_texts(self, texts: list[str]) -> np.ndarray:
        """
        Encode a batch of texts and return float32 vectors, shape (N, D).
        Vectors are L2-normalised so inner-product = cosine similarity.
        """
        if not texts:
            return np.empty((0, self.dimension), dtype=np.float32)

        vectors = self.model.encode(
            texts,
            convert_to_numpy=True,
            normalize_embeddings=True,   # cosine via inner product
            batch_size=64,
            show_progress_bar=False,
        )
        return vectors.astype(np.float32)

    def embed_query(self, query: str) -> np.ndarray:
        """Encode a single query string, returning shape (D,)."""
        return self.embed_texts([query])[0]
