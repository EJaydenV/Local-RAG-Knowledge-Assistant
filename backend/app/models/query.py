from pydantic import BaseModel, Field


class QueryRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000, description="The user's question")
    top_k: int | None = Field(default=None, ge=1, le=20, description="Override default top-k retrieval count")
    model: str | None = Field(default=None, description="Override default Ollama model")
    similarity_threshold: float | None = Field(
        default=None, ge=0.0, le=1.0, description="Override minimum cosine similarity threshold"
    )


class RetrievedChunk(BaseModel):
    content: str
    document_id: str
    filename: str
    chunk_index: int
    similarity_score: float
    start_char: int
    end_char: int


class QueryResponse(BaseModel):
    question: str
    answer: str
    retrieved_chunks: list[RetrievedChunk]
    model_used: str
    retrieval_time_ms: float
    generation_time_ms: float
    total_time_ms: float
