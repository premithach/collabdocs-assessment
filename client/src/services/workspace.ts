import type { ImportBody } from '../types/import'
import { api, ApiError } from './api'
import type { DocumentInfo, DocumentRow, Scope, User } from '../types/workspace'

export const getUsers = async (signal: AbortSignal) => {
  const users = await api<User[]>('/users', { signal })
  if (!users.length) throw new ApiError('No demo users are configured.', 503, 'NO_USERS')
  return users
}
export const getDocuments = (actor: string, scope: Scope, signal: AbortSignal) =>
  api<DocumentRow[]>('/documents?scope=' + scope, { actor, signal })
export const createDocument = (actor: string, body?: ImportBody, signal?: AbortSignal) =>
  api<DocumentInfo>('/documents', { actor, body: body ?? {}, signal })
