import axios from 'axios'

const http = axios.create({
  baseURL: '/api/v1',
  timeout: 180_000, // 3 min — LLM generation can be slow on CPU
})

// ── Documents ────────────────────────────────────────────────────────

export async function uploadDocument(file, onProgress) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await http.post('/documents/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (evt) => {
      if (evt.total && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100))
      }
    },
  })
  return data
}

export async function listDocuments() {
  const { data } = await http.get('/documents/')
  return data
}

export async function deleteDocument(documentId) {
  const { data } = await http.delete(`/documents/${documentId}`)
  return data
}

// ── Query ────────────────────────────────────────────────────────────

export async function queryKnowledgeBase(payload) {
  const { data } = await http.post('/query/', payload)
  return data
}

// ── Text ingestion ───────────────────────────────────────────────────

export async function ingestText(text, docName) {
  const { data } = await http.post('/text/ingest', { text, doc_name: docName })
  return data
}

// ── Health ───────────────────────────────────────────────────────────

export async function getHealth() {
  const { data } = await http.get('/health')
  return data
}
