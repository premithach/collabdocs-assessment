import { useEffect, useState } from 'react'
import { explain } from '../services/api'

type Result<T> = { data?: T; error?: string }

export const useLoad = <T,>(load: (signal: AbortSignal) => Promise<T>) => {
  const [result, setResult] = useState<Result<T>>({})
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    load(signal).then(data => {
      if (!signal.aborted) setResult({ data })
    }).catch(error => {
      if (!signal.aborted) setResult({ error: explain(error) })
    })
    return () => controller.abort()
  }, [load, attempt])
  return { ...result, retry: () => { setResult({}); setAttempt(n => n + 1) } }
}
