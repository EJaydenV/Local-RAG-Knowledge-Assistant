from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Application
    APP_NAME: str = "Local RAG Knowledge Assistant"
    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"

    # Embedding model (sentence-transformers)
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIMENSION: int = 384  # Must match the chosen model

    # Text chunking
    CHUNK_SIZE: int = 512
    CHUNK_OVERLAP: int = 64
    CHUNKING_STRATEGY: Literal["fixed", "sliding", "sentence"] = "sliding"

    # Retrieval
    TOP_K: int = 5
    SIMILARITY_THRESHOLD: float = 0.25  # Cosine similarity (0–1)

    # Ollama inference server
    OLLAMA_BASE_URL: str = "http://ollama:11434"
    OLLAMA_MODEL: str = "mistral"
    OLLAMA_TIMEOUT: int = 120  # seconds

    # Persistent storage
    VECTOR_STORE_PATH: str = "./data/vector_store"
    UPLOAD_DIR: str = "./data/uploads"
    MAX_UPLOAD_SIZE_MB: int = 50


@lru_cache
def get_settings() -> Settings:
    """Cached settings instance — call once, reuse everywhere."""
    return Settings()
