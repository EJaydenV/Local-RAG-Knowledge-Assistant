from datetime import datetime, timezone

from pydantic import BaseModel, Field


class DocumentMetadata(BaseModel):
    document_id: str
    filename: str
    file_type: str
    chunk_count: int
    total_chars: int
    upload_time: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )


class DocumentChunkMetadata(BaseModel):
    document_id: str
    filename: str
    chunk_index: int
    start_char: int
    end_char: int
    strategy: str


class UploadResponse(BaseModel):
    document_id: str
    filename: str
    chunks_created: int
    message: str


class DocumentListResponse(BaseModel):
    documents: list[DocumentMetadata]
    total: int


class DeleteResponse(BaseModel):
    document_id: str
    message: str


class TextIngestionRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Raw text to ingest into the knowledge base")
    doc_name: str | None = Field(default=None, description="Optional label for this text")
