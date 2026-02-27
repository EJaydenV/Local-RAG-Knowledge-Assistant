import { useState, useEffect, useCallback } from 'react'
import { listDocuments, uploadDocument, deleteDocument } from '../services/api'

export function useDocuments() {
  const [documents, setDocuments] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState(null)

  const fetchAll = useCallback(async () => {
    try {
      const { documents } = await listDocuments()
      setDocuments(documents)
    } catch {
      // Silently fail — health indicator will reflect backend status
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const upload = useCallback(async (file) => {
    setUploading(true)
    setUploadProgress(0)
    setError(null)
    try {
      const result = await uploadDocument(file, setUploadProgress)
      await fetchAll()
      return result
    } catch (err) {
      const msg = err.response?.data?.detail ?? 'Upload failed. Check the file type and size.'
      setError(msg)
      throw new Error(msg)
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }, [fetchAll])

  const remove = useCallback(async (documentId) => {
    setError(null)
    try {
      await deleteDocument(documentId)
      setDocuments((prev) => prev.filter((d) => d.document_id !== documentId))
    } catch (err) {
      setError(err.response?.data?.detail ?? 'Delete failed.')
    }
  }, [])

  return {
    documents,
    uploading,
    uploadProgress,
    error,
    upload,
    remove,
    refetch: fetchAll,
  }
}
