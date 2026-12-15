import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { ApiError } from '../utils/errors.js'

export const errors: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.status).json({ code: error.code, message: error.message })
    return
  }
  if (error instanceof ZodError) {
    const field = error.issues[0]?.path[0]
    res.status(400).json({ code: 'INVALID_REQUEST', message: field
      ? 'Check the ' + String(field) + ' field.'
      : 'Check required fields and remove unsupported properties.' })
    return
  }
  const type = error && typeof error === 'object' && 'type' in error ? error.type : null
  if (type === 'entity.too.large') {
    res.status(413).json({ code: 'TOO_LARGE', message: 'Reduce the request to 2 MiB or less.' })
  } else if (type === 'entity.parse.failed' || error instanceof URIError) {
    res.status(400).json({ code: 'INVALID_REQUEST', message: 'Check the URL and JSON syntax.' })
  } else if (type === 'encoding.unsupported' || type === 'charset.unsupported') {
    res.status(415).json({ code: 'UNSUPPORTED_MEDIA', message: 'Use UTF-8 JSON.' })
  } else {
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Request failed. Please try again.' })
  }
}
