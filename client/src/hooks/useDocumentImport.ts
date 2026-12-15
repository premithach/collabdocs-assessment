import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWorkspace } from '../context/Workspace'
import { createDocument } from '../services/workspace'
import { ApiError, explain } from '../services/api'
import { validateFiles } from '../utils/fileValidation'
import type { Conversion, ImportBody } from '../types/import'

export const useDocumentImport = () => {
  const { user } = useWorkspace()
  const navigate = useNavigate()
  const [file, setFile] = useState<File>()
  const [body, setBody] = useState<ImportBody>()
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const [pending, setPending] = useState(false)
  const [created, setCreated] = useState('')
  const request = useRef<AbortController | null>(null)

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (!created) return
    const timer = window.setTimeout(() => navigate('/documents/' + created), 650)
    return () => clearTimeout(timer)
  }, [created, navigate])

  useEffect(() => {
    if (!file) return
    const worker = new Worker(new URL('../utils/import.worker.ts', import.meta.url), { type: 'module' })
    const finish = (result: Conversion) => {
      clearTimeout(timer)
      worker.terminate()
      setReading(false)
      if ('error' in result) setError(result.error)
      else setBody(result.body)
    }
    const timer = window.setTimeout(() => finish({ error: 'Conversion took too long. Split the file and try again.' }), 12000)
    worker.onmessage = (event: MessageEvent<Conversion>) => finish(event.data)
    worker.onerror = () => finish({ error: 'Could not start conversion. Reload the page and try again.' })
    worker.postMessage(file)
    return () => { clearTimeout(timer); worker.terminate() }
  }, [file])

  const choose = (files: File[]) => {
    if (request.current) return
    setFile(undefined)
    setBody(undefined)
    setError('')
    setReading(false)
    if (!files.length) return
    try {
      const selected = validateFiles(files)
      setFile(selected)
      setReading(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Choose a valid file.')
    }
  }

  const submit = async () => {
    if (!body || request.current) return
    const controller = new AbortController()
    request.current = controller
    // Bound the wait without treating an unconfirmed write as a safe automatic retry.
    const timeout = window.setTimeout(() => controller.abort('timeout'), 30000)
    setPending(true)
    setError('')
    try {
      const saved = await createDocument(user.id, body, controller.signal)
      if (!controller.signal.aborted) setCreated(saved.id)
    } catch (err) {
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') return
      request.current = null
      setPending(false)
      setError(err instanceof ApiError ? explain(err)
        : 'Could not confirm the import. Check My documents before retrying to avoid a duplicate.')
    } finally {
      clearTimeout(timeout)
    }
  }
  return { file, body, error, reading, pending, created, choose, submit }
}
