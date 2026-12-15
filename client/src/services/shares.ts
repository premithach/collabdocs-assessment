import { api } from './api'
import type { AccessChange, Share } from '../types/sharing'

const path = (id: string) => '/documents/' + encodeURIComponent(id) + '/shares'

export const getShares = async (actor: string, id: string, signal: AbortSignal) => {
  const shares = await api<Share[]>(path(id), { actor, signal })
  return shares.map(share => share.user)
}

export const changeAccess = (actor: string, id: string, change: AccessChange, signal: AbortSignal) => {
  const userId = change.user.id
  return change.kind === 'grant'
    ? api<{ documentId: string; userId: string }>(path(id), { actor, signal, body: { userId } })
    : api<void>(path(id) + '/' + encodeURIComponent(userId), { actor, signal, method: 'DELETE' })
}
