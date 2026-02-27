import { useState, useEffect, useCallback } from 'react'
import { getHealth } from '../services/api'

export function useHealth(pollIntervalMs = 15_000) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    try {
      const result = await getHealth()
      setData(result)
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
    const id = setInterval(fetch, pollIntervalMs)
    return () => clearInterval(id)
  }, [fetch, pollIntervalMs])

  return { data, loading, refetch: fetch }
}
