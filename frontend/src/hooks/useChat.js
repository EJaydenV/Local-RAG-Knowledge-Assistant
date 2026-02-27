import { useState, useCallback } from 'react'
import { queryKnowledgeBase } from '../services/api'

let _idCounter = 0
const uid = () => ++_idCounter

function makeMessage(role, content, extra = {}) {
  return { id: uid(), role, content, timestamp: new Date(), ...extra }
}

export function useChat(model) {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const sendMessage = useCallback(async (question) => {
    if (!question.trim() || loading) return

    setError(null)
    setMessages((prev) => [...prev, makeMessage('user', question)])
    setLoading(true)

    try {
      const response = await queryKnowledgeBase({
        question,
        model: model || undefined,
      })
      setMessages((prev) => [
        ...prev,
        makeMessage('assistant', response.answer, {
          chunks: response.retrieved_chunks,
          timings: {
            retrieval: response.retrieval_time_ms,
            generation: response.generation_time_ms,
            total: response.total_time_ms,
          },
          modelUsed: response.model_used,
        }),
      ])
    } catch (err) {
      const msg =
        err.response?.data?.detail ??
        'Query failed. Ensure the backend and Ollama are running.'
      setError(msg)
      setMessages((prev) => [...prev, makeMessage('error', msg)])
    } finally {
      setLoading(false)
    }
  }, [model, loading])

  const clearChat = useCallback(() => {
    setMessages([])
    setError(null)
  }, [])

  return { messages, loading, error, sendMessage, clearChat }
}
