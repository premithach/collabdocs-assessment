import { api, ApiError } from './api'
import type { Changes, SavedDocument } from '../types/editor'

const path = (id: string) => '/documents/' + encodeURIComponent(id)

const unavailable = (error: unknown, saving: boolean): never => {
  if (error instanceof ApiError && [403, 404].includes(error.status)) {
    throw new ApiError('Access was removed or this document is no longer available.' +
      (saving ? ' Your draft is still here. Copy it before leaving or ask the owner to restore access.' : ''),
      error.status, error.code)
  }
  throw error
}

export const getDocument = (actor: string, id: string, signal: AbortSignal) =>
  api<SavedDocument>(path(id), { actor, signal }).catch(error => unavailable(error, false))

export const saveDocument = (actor: string, id: string, body: Changes, signal?: AbortSignal) =>
  api<SavedDocument>(path(id), { actor, method: 'PATCH', body, signal }).catch(error => unavailable(error, true))
