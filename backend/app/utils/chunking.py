"""
Text chunking strategies for the RAG ingestion pipeline.

Three strategies are available:
  - fixed    : Split at every N characters (simple, fast).
  - sliding  : Overlapping N-character windows — best for dense context.
  - sentence : Group natural sentences into chunks (most semantically coherent).
"""

import re
from dataclasses import dataclass
from typing import Literal


ChunkingStrategy = Literal["fixed", "sliding", "sentence"]

# Pattern: split after sentence-ending punctuation followed by whitespace + capital
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+(?=[A-Z\"\'])")


@dataclass
class TextChunk:
    content: str
    chunk_index: int
    start_char: int
    end_char: int
    strategy: str


class TextChunker:
    """
    Multi-strategy text chunker.

    Args:
        chunk_size:  Target character count per chunk.
        chunk_overlap: Characters to overlap between consecutive chunks.
        strategy:    One of "fixed", "sliding", "sentence".
    """

    def __init__(
        self,
        chunk_size: int = 512,
        chunk_overlap: int = 64,
        strategy: ChunkingStrategy = "sliding",
    ) -> None:
        if chunk_overlap >= chunk_size:
            raise ValueError("chunk_overlap must be less than chunk_size")
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.strategy = strategy

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def chunk(self, text: str) -> list[TextChunk]:
        """Chunk *text* according to the configured strategy."""
        text = self._normalize(text)
        if not text:
            return []
        dispatch = {
            "fixed": self._fixed_chunks,
            "sliding": self._sliding_window,
            "sentence": self._sentence_chunks,
        }
        return dispatch[self.strategy](text)

    # ------------------------------------------------------------------
    # Strategies
    # ------------------------------------------------------------------

    def _fixed_chunks(self, text: str) -> list[TextChunk]:
        """Non-overlapping fixed-size character splits."""
        chunks, start, idx = [], 0, 0
        while start < len(text):
            end = min(start + self.chunk_size, len(text))
            chunks.append(
                TextChunk(
                    content=text[start:end],
                    chunk_index=idx,
                    start_char=start,
                    end_char=end,
                    strategy="fixed",
                )
            )
            start += self.chunk_size
            idx += 1
        return chunks

    def _sliding_window(self, text: str) -> list[TextChunk]:
        """Overlapping sliding-window splits — default strategy."""
        chunks, idx = [], 0
        step = self.chunk_size - self.chunk_overlap
        start = 0
        while start < len(text):
            end = min(start + self.chunk_size, len(text))
            content = text[start:end]
            # Skip a trailing sliver smaller than the overlap
            if len(content) < self.chunk_overlap and idx > 0:
                break
            chunks.append(
                TextChunk(
                    content=content,
                    chunk_index=idx,
                    start_char=start,
                    end_char=end,
                    strategy="sliding",
                )
            )
            if end == len(text):
                break
            start += step
            idx += 1
        return chunks

    def _sentence_chunks(self, text: str) -> list[TextChunk]:
        """
        Sentence-aware chunking.
        Sentences are grouped into chunks that stay within *chunk_size*;
        overlap is achieved by carrying the last few sentences forward.
        """
        sentences = self._split_sentences(text)
        chunks: list[TextChunk] = []
        current: list[str] = []
        current_len = 0
        chunk_index = 0
        pos = 0  # approximate char position

        for sentence in sentences:
            s_len = len(sentence)
            if current_len + s_len > self.chunk_size and current:
                content = " ".join(current)
                chunks.append(
                    TextChunk(
                        content=content,
                        chunk_index=chunk_index,
                        start_char=pos - len(content),
                        end_char=pos,
                        strategy="sentence",
                    )
                )
                chunk_index += 1

                # Carry the tail of the current window for overlap
                overlap_sents: list[str] = []
                overlap_len = 0
                for s in reversed(current):
                    if overlap_len + len(s) + 1 > self.chunk_overlap:
                        break
                    overlap_sents.insert(0, s)
                    overlap_len += len(s) + 1

                current = overlap_sents
                current_len = overlap_len

            current.append(sentence)
            current_len += s_len + 1  # +1 for joining space
            pos += s_len + 1

        if current:
            content = " ".join(current)
            chunks.append(
                TextChunk(
                    content=content,
                    chunk_index=chunk_index,
                    start_char=max(0, pos - len(content)),
                    end_char=pos,
                    strategy="sentence",
                )
            )
        return chunks

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _normalize(self, text: str) -> str:
        """Normalise whitespace while preserving paragraph structure."""
        text = text.replace("\r\n", "\n").replace("\r", "\n")
        text = re.sub(r"[ \t]+", " ", text)
        text = re.sub(r"\n{3,}", "\n\n", text)
        return text.strip()

    def _split_sentences(self, text: str) -> list[str]:
        raw = _SENTENCE_SPLIT_RE.split(text)
        return [s.strip() for s in raw if s.strip()]
