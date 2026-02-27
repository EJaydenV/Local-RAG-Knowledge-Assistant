# Local RAG Knowledge Assistant

A production-quality, **fully offline** Retrieval-Augmented Generation system.
Upload PDF or TXT documents, ask questions in natural language, and receive answers grounded strictly in your own knowledge base — no API keys, no cloud, no telemetry.

---

## Architecture Overview

### What is RAG?

Retrieval-Augmented Generation (RAG) augments a language model with a dynamic retrieval step. Instead of asking the LLM to recall facts from training data (where hallucination is common), we:

1. **Embed** the user's question into a dense vector.
2. **Search** a vector store for the most semantically similar document chunks.
3. **Assemble** those chunks into a structured context block.
4. **Generate** an answer by prompting the LLM with the context + question.

The LLM is explicitly instructed to answer **only** from the provided context, making responses verifiable and trustworthy.

---

### System Architecture Diagram

```mermaid
flowchart TD
    subgraph UI["React Frontend (port 3000)"]
        Upload["📄 Document Upload\n(PDF · TXT)"]
        Chat["💬 Chat Interface"]
        Chunks["🔍 Retrieved Chunk Viewer\n+ Confidence Scores"]
    end

    subgraph API["FastAPI Backend (port 8000)"]
        direction TB
        Router["API Routers\n/documents · /query · /health"]

        subgraph Ingestion["Ingestion Pipeline"]
            IS["IngestionService\n(parse + extract)"]
            TC["TextChunker\nfixed · sliding · sentence"]
        end

        subgraph Embedding["Embedding Layer"]
            ES["EmbeddingService\nsentence-transformers\nall-MiniLM-L6-v2"]
        end

        subgraph VectorStore["Vector Store"]
            FAISS[("FAISS IndexFlatIP\nCosine similarity\non L2-normalised vectors")]
            META[("Metadata Store\nJSON on disk")]
        end

        subgraph Generation["Generation Layer"]
            RAG["RAGService\n(orchestrator)"]
            GS["GenerationService\n(Ollama HTTP client)"]
        end
    end

    subgraph LLM["Local LLM (Ollama · port 11434)"]
        Ollama["Ollama Server"]
        Model["Mistral / Llama3 / Phi3\n(any pulled model)"]
    end

    %% Ingestion flow
    Upload -->|"file bytes"| Router
    Router --> IS
    IS --> TC
    TC -->|"TextChunk[]"| ES
    ES -->|"float32 vectors (normalised)"| FAISS
    ES -->|"chunk metadata"| META

    %% Query flow
    Chat -->|"POST /api/v1/query"| Router
    Router --> RAG
    RAG -->|"embed query"| ES
    ES -->|"query vector"| FAISS
    FAISS -->|"top-k scores + indices"| RAG
    META -->|"chunk content + metadata"| RAG
    RAG -->|"context + question"| GS
    GS -->|"POST /api/generate"| Ollama
    Ollama --> Model
    Model -->|"generated answer"| GS
    GS --> RAG
    RAG -->|"QueryResponse JSON"| Router
    Router -->|"answer + chunks + timings"| Chat
    Chat --> Chunks
```

---

## Project Structure

```
Local-RAG-Knowledge-Assistant/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI app + lifespan + DI wiring
│   │   ├── config.py                # Pydantic Settings (env-driven)
│   │   ├── models/
│   │   │   ├── document.py          # Upload / list / delete schemas
│   │   │   └── query.py             # QueryRequest / QueryResponse / RetrievedChunk
│   │   ├── services/
│   │   │   ├── ingestion_service.py # PDF + TXT parsing
│   │   │   ├── embedding_service.py # sentence-transformers wrapper
│   │   │   ├── retrieval_service.py # FAISS index CRUD + search
│   │   │   ├── generation_service.py# Ollama HTTP client
│   │   │   └── rag_service.py       # RAG pipeline orchestrator
│   │   ├── routers/
│   │   │   ├── documents.py         # POST /upload, GET /, DELETE /{id}
│   │   │   ├── query.py             # POST /query/
│   │   │   └── health.py            # GET /health
│   │   └── utils/
│   │       ├── chunking.py          # Fixed / sliding / sentence chunkers
│   │       └── logger.py            # structlog configuration
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                  # Root layout + state coordination
│   │   ├── components/
│   │   │   ├── Sidebar.jsx          # Status, model selector, upload, doc list
│   │   │   ├── ChatInterface.jsx    # Message list + input
│   │   │   ├── MessageBubble.jsx    # User / assistant / error bubbles
│   │   │   ├── ChunkViewer.jsx      # Expandable retrieved chunk panel
│   │   │   ├── ConfidenceBar.jsx    # Cosine similarity visualisation
│   │   │   ├── DocumentUpload.jsx   # Drag-and-drop file upload
│   │   │   ├── DocumentList.jsx     # Indexed document list with delete
│   │   │   └── ModelSelector.jsx    # Ollama model dropdown
│   │   ├── hooks/
│   │   │   ├── useChat.js           # Message state + send logic
│   │   │   ├── useDocuments.js      # Upload / list / delete documents
│   │   │   └── useHealth.js         # Polled health check
│   │   └── services/api.js          # Axios HTTP client
│   ├── Dockerfile
│   ├── nginx.conf                   # SPA fallback + /api/ proxy
│   └── package.json
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Chunking Strategies

| Strategy  | Description                                      | Best for                         |
|-----------|--------------------------------------------------|----------------------------------|
| `fixed`   | Hard splits at every N characters                | Simple/uniform text              |
| `sliding` | Overlapping N-char windows (default)             | Most document types              |
| `sentence`| Group natural sentences to fill the chunk budget | Prose-heavy documents            |

Configure via `CHUNKING_STRATEGY`, `CHUNK_SIZE`, and `CHUNK_OVERLAP` environment variables.

---

## Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) & Docker Compose
- [Ollama](https://ollama.com/) (runs as a container via compose)

### 1. Clone and configure

```bash
git clone https://github.com/EJaydenV/Local-RAG-Knowledge-Assistant.git
cd Local-RAG-Knowledge-Assistant
cp .env.example .env   # adjust if needed
```

### 2. Pull an LLM

```bash
# Start Ollama first
docker compose up ollama -d

# Pull your preferred model (runs inside the container)
docker exec rag_ollama ollama pull mistral

# Alternatives: llama3, phi3, gemma2, qwen2
```

### 3. Start all services

```bash
docker compose up --build
```

| Service  | URL                        |
|----------|----------------------------|
| Frontend | http://localhost:3000      |
| Backend  | http://localhost:8000      |
| API Docs | http://localhost:8000/docs |
| Ollama   | http://localhost:11434     |

### 4. Use it

1. Open **http://localhost:3000**
2. Upload a PDF or TXT file in the left sidebar
3. Select your Ollama model
4. Ask a question in the chat

---

## Local Development (without Docker)

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # set OLLAMA_BASE_URL=http://localhost:11434
uvicorn app.main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev                    # http://localhost:3000
```

---

## API Reference

### `POST /api/v1/documents/upload`
Upload a document for ingestion.
Body: `multipart/form-data`, field `file`.

### `GET /api/v1/documents/`
List all indexed documents with chunk counts.

### `DELETE /api/v1/documents/{document_id}`
Remove a document and all its vectors from the index.

### `POST /api/v1/query/`
```json
{
  "question": "What are the key findings?",
  "top_k": 5,
  "model": "mistral",
  "similarity_threshold": 0.25
}
```
All fields except `question` are optional and fall back to environment defaults.

### `GET /api/v1/health`
Returns Ollama connectivity, available models, and vector store statistics.

---

## Configuration Reference

| Variable              | Default                  | Description                              |
|-----------------------|--------------------------|------------------------------------------|
| `OLLAMA_MODEL`        | `mistral`                | Ollama model to use for generation       |
| `OLLAMA_BASE_URL`     | `http://ollama:11434`    | Ollama server URL                        |
| `EMBEDDING_MODEL`     | `all-MiniLM-L6-v2`       | sentence-transformers model name         |
| `CHUNK_SIZE`          | `512`                    | Target characters per chunk              |
| `CHUNK_OVERLAP`       | `64`                     | Overlap between consecutive chunks       |
| `CHUNKING_STRATEGY`   | `sliding`                | `fixed` \| `sliding` \| `sentence`       |
| `TOP_K`               | `5`                      | Chunks retrieved per query               |
| `SIMILARITY_THRESHOLD`| `0.25`                   | Minimum cosine similarity to include     |
| `LOG_LEVEL`           | `INFO`                   | `DEBUG` \| `INFO` \| `WARNING` \| `ERROR` |

---

## Technology Stack

| Layer       | Technology                          | Role                              |
|-------------|-------------------------------------|-----------------------------------|
| Frontend    | React 18 + Vite + Tailwind CSS      | Chat UI                           |
| Backend     | Python 3.12 + FastAPI               | REST API + orchestration          |
| Embeddings  | sentence-transformers (HuggingFace) | Dense vector generation           |
| Vector DB   | FAISS (IndexFlatIP)                 | Cosine similarity search          |
| PDF parsing | pdfplumber                          | Text extraction                   |
| LLM         | Ollama (Mistral / Llama3 / Phi3)    | Answer generation                 |
| Container   | Docker + Docker Compose             | Reproducible deployment           |
| Proxy       | Nginx                               | SPA serving + API proxy           |

---

## Design Decisions

**Why FAISS over Chroma?**
FAISS provides raw, high-performance approximate nearest-neighbour search with predictable behaviour. Using `IndexFlatIP` on L2-normalised vectors gives exact cosine similarity without approximation overhead — appropriate for knowledge bases up to ~1M chunks. Metadata is stored in a co-located JSON file for transparency and portability.

**Why L2-normalised inner product?**
Cosine similarity = inner product of L2-normalised vectors. Storing pre-normalised vectors means query time needs no extra normalisation step, and FAISS's `IndexFlatIP` returns scores directly in [0, 1] cosine space.

**Why sliding window chunking by default?**
Sliding windows ensure that information straddling a chunk boundary is captured in at least one chunk, preventing retrieval gaps. The overlap is configurable to trade index size against recall.

**Why temperature 0.1?**
RAG answers should be factual and deterministic. Near-zero temperature minimises creative deviation from the provided context.
