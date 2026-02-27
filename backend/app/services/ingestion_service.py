"""
Ingestion Service
=================
Responsible for:
  1. Parsing raw file bytes (PDF or plain text).
  2. Extracting clean text.
  3. Chunking the text into overlapping segments.
  4. Returning structured metadata for downstream embedding & indexing.
"""

import io
import uuid
from pathlib import Path

import pdfplumber

from app.config import Settings
from app.models.document import DocumentChunkMetadata, DocumentMetadata
from app.utils.chunking import TextChunk, TextChunker
from app.utils.logger import get_logger

logger = get_logger(__name__)

SUPPORTED_EXTENSIONS = {".pdf", ".txt"}


class IngestionService:
    """Parse and chunk documents into indexable text segments."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.chunker = TextChunker(
            chunk_size=settings.CHUNK_SIZE,
            chunk_overlap=settings.CHUNK_OVERLAP,
            strategy=settings.CHUNKING_STRATEGY,  # type: ignore[arg-type]
        )

    async def ingest(
        self,
        filename: str,
        file_bytes: bytes,
    ) -> tuple[DocumentMetadata, list[tuple[TextChunk, DocumentChunkMetadata]]]:
        """
        Parse *file_bytes* and return document metadata alongside
        a list of (TextChunk, DocumentChunkMetadata) pairs ready for embedding.

        Raises:
            ValueError: If the file extension is not supported.
        """
        ext = Path(filename).suffix.lower()
        if ext not in SUPPORTED_EXTENSIONS:
            raise ValueError(
                f"Unsupported file type '{ext}'. Accepted: {sorted(SUPPORTED_EXTENSIONS)}"
            )

        document_id = str(uuid.uuid4())
        logger.info(
            "ingestion.start",
            document_id=document_id,
            filename=filename,
            size_bytes=len(file_bytes),
        )

        text = self._extract_text(ext, file_bytes)
        logger.info(
            "ingestion.extracted",
            document_id=document_id,
            total_chars=len(text),
        )

        raw_chunks = self.chunker.chunk(text)
        logger.info(
            "ingestion.chunked",
            document_id=document_id,
            chunk_count=len(raw_chunks),
            strategy=self.settings.CHUNKING_STRATEGY,
        )

        chunk_pairs: list[tuple[TextChunk, DocumentChunkMetadata]] = []
        for chunk in raw_chunks:
            meta = DocumentChunkMetadata(
                document_id=document_id,
                filename=filename,
                chunk_index=chunk.chunk_index,
                start_char=chunk.start_char,
                end_char=chunk.end_char,
                strategy=chunk.strategy,
            )
            chunk_pairs.append((chunk, meta))

        doc_meta = DocumentMetadata(
            document_id=document_id,
            filename=filename,
            file_type=ext,
            chunk_count=len(raw_chunks),
            total_chars=len(text),
        )
        return doc_meta, chunk_pairs

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _extract_text(self, ext: str, file_bytes: bytes) -> str:
        if ext == ".pdf":
            return self._extract_pdf(file_bytes)
        # Plain text — try UTF-8, fall back to latin-1
        try:
            return file_bytes.decode("utf-8")
        except UnicodeDecodeError:
            return file_bytes.decode("latin-1", errors="replace")

    def _extract_pdf(self, file_bytes: bytes) -> str:
        pages: list[str] = []
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    pages.append(page_text)
        return "\n\n".join(pages)
