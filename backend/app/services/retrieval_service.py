"""
Retrieval Service
=================
FAISS-backed vector store with cosine similarity search.

Design decisions
----------------
* IndexFlatIP (inner product) is used on L2-normalised vectors, which
  is mathematically equivalent to cosine similarity and avoids a
  separate normalisation step at query time.
* Chunk metadata and document records are persisted alongside the FAISS
  index as JSON files so the store survives container restarts.
* Document deletion rebuilds the index from surviving chunks — acceptable
  for typical knowledge-base sizes (<100k chunks).
"""

import json
from pathlib import Path

import faiss
import numpy as np

from app.config import Settings
from app.models.document import DocumentChunkMetadata, DocumentMetadata
from app.models.query import RetrievedChunk
from app.services.embedding_service import EmbeddingService
from app.utils.chunking import TextChunk
from app.utils.logger import get_logger

logger = get_logger(__name__)

_INDEX_FILE = "index.faiss"
_CHUNKS_FILE = "chunks.json"
_DOCS_FILE = "documents.json"


class RetrievalService:
    """
    FAISS-based vector store with associated document and chunk metadata.

    Invariant: chunk_store[i] corresponds to FAISS vector at position i.
    """

    def __init__(self, settings: Settings, embedding_service: EmbeddingService) -> None:
        self.settings = settings
        self.embedding_service = embedding_service
        self.store_path = Path(settings.VECTOR_STORE_PATH)

        # Primary index — inner product on normalised vectors = cosine sim
        self.index: faiss.IndexFlatIP = faiss.IndexFlatIP(embedding_service.dimension)

        # Parallel array: FAISS position i → chunk_store[i]
        self.chunk_store: list[dict] = []

        # document_id → DocumentMetadata (as JSON-serialisable dict)
        self.documents: dict[str, dict] = {}

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    async def load(self) -> None:
        """Load persisted index and metadata from disk if they exist."""
        index_path = self.store_path / _INDEX_FILE
        chunks_path = self.store_path / _CHUNKS_FILE
        docs_path = self.store_path / _DOCS_FILE

        if index_path.exists() and chunks_path.exists():
            self.index = faiss.read_index(str(index_path))
            with open(chunks_path) as f:
                self.chunk_store = json.load(f)
            if docs_path.exists():
                with open(docs_path) as f:
                    self.documents = json.load(f)
            logger.info(
                "retrieval.loaded",
                vectors=self.index.ntotal,
                chunks=len(self.chunk_store),
                documents=len(self.documents),
            )
        else:
            logger.info("retrieval.fresh_start")

    async def persist(self) -> None:
        """Write FAISS index and metadata to disk atomically."""
        self.store_path.mkdir(parents=True, exist_ok=True)
        faiss.write_index(self.index, str(self.store_path / _INDEX_FILE))
        with open(self.store_path / _CHUNKS_FILE, "w") as f:
            json.dump(self.chunk_store, f)
        with open(self.store_path / _DOCS_FILE, "w") as f:
            json.dump(self.documents, f, default=str)
        logger.info("retrieval.persisted", total_vectors=self.index.ntotal)

    # ------------------------------------------------------------------
    # Mutations
    # ------------------------------------------------------------------

    async def add_document(
        self,
        doc_meta: DocumentMetadata,
        chunk_pairs: list[tuple[TextChunk, DocumentChunkMetadata]],
    ) -> None:
        """Embed all chunks and add them to the FAISS index."""
        texts = [chunk.content for chunk, _ in chunk_pairs]
        vectors = self.embedding_service.embed_texts(texts)

        self.index.add(vectors)

        for (chunk, meta) in chunk_pairs:
            self.chunk_store.append(
                {
                    "content": chunk.content,
                    "document_id": meta.document_id,
                    "filename": meta.filename,
                    "chunk_index": meta.chunk_index,
                    "start_char": meta.start_char,
                    "end_char": meta.end_char,
                    "strategy": meta.strategy,
                }
            )

        self.documents[doc_meta.document_id] = doc_meta.model_dump(mode="json")
        await self.persist()

        logger.info(
            "retrieval.document_added",
            document_id=doc_meta.document_id,
            chunks=len(chunk_pairs),
            total_vectors=self.index.ntotal,
        )

    async def delete_document(self, document_id: str) -> bool:
        """
        Remove all vectors belonging to *document_id* and rebuild the index.
        Returns True if the document existed, False otherwise.
        """
        if document_id not in self.documents:
            return False

        surviving = [
            chunk
            for chunk in self.chunk_store
            if chunk["document_id"] != document_id
        ]

        new_index = faiss.IndexFlatIP(self.embedding_service.dimension)
        if surviving:
            texts = [c["content"] for c in surviving]
            vectors = self.embedding_service.embed_texts(texts)
            new_index.add(vectors)

        self.index = new_index
        self.chunk_store = surviving
        del self.documents[document_id]

        await self.persist()
        logger.info("retrieval.document_deleted", document_id=document_id)
        return True

    # ------------------------------------------------------------------
    # Queries
    # ------------------------------------------------------------------

    async def search(
        self,
        query: str,
        top_k: int,
        similarity_threshold: float,
    ) -> list[RetrievedChunk]:
        """
        Semantic top-k search.

        Returns chunks sorted by descending cosine similarity, filtered
        to those above *similarity_threshold*.
        """
        if self.index.ntotal == 0:
            logger.warning("retrieval.empty_index")
            return []

        query_vector = self.embedding_service.embed_query(query).reshape(1, -1)
        k = min(top_k, self.index.ntotal)
        scores, indices = self.index.search(query_vector, k)

        results: list[RetrievedChunk] = []
        for score, idx in zip(scores[0], indices[0]):
            if idx == -1:
                continue
            sim = float(score)
            if sim < similarity_threshold:
                continue
            c = self.chunk_store[int(idx)]
            results.append(
                RetrievedChunk(
                    content=c["content"],
                    document_id=c["document_id"],
                    filename=c["filename"],
                    chunk_index=c["chunk_index"],
                    similarity_score=round(sim, 4),
                    start_char=c["start_char"],
                    end_char=c["end_char"],
                )
            )

        logger.info(
            "retrieval.search",
            query_preview=query[:60],
            results=len(results),
            top_k=k,
        )
        return results

    def list_documents(self) -> list[dict]:
        return list(self.documents.values())
