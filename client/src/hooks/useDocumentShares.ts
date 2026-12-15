import { useCallback, useEffect, useRef, useState } from 'react'
import { useWorkspace } from '../context/Workspace'
import { ApiError, explain } from '../services/api'
import { changeAccess, getShares } from '../services/shares'
import type { AccessChange } from '../types/sharing'
import type { User } from '../types/workspace'
import { recipients, updateEditors } from '../utils/sharing'
import { useLoad } from './useLoad'

export const useDocumentShares = (id: string) => {
  const { user: owner, users } = useWorkspace()
  const load = useLoad(useCallback((signal: AbortSignal) => getShares(owner.id, id, signal), [owner.id, id]))
  const [updated, setUpdated] = useState<User[]>()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [failure, setFailure] = useState<{ message: string; change: AccessChange }>()
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])

  const editors = updated ?? load.data ?? []
  const available = recipients(users, owner.id, editors)
  const submit = async (change: AccessChange) => {
    if (pending.current || !load.data) return false
    const candidates = change.kind === 'grant' ? available : editors
    if (!candidates.some(u => u.id === change.user.id)) return false
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setFailure(undefined)
    setNotice('')
    try {
      await changeAccess(owner.id, id, change, controller.signal)
      if (controller.signal.aborted) return false
      setUpdated(updateEditors(editors, change))
      setNotice(change.user.name + (change.kind === 'grant' ? ' can now edit this document.' : ' no longer has access.'))
      return true
    } catch (error) {
      if (controller.signal.aborted) return false
      if (error instanceof ApiError && (error.status === 409 || error.status === 404)) {
        // The server may have applied a prior request whose response was lost.
        setUpdated(undefined)
        setNotice('Access changed. The list has been refreshed.')
        load.retry()
        return true
      }
      setFailure({ message: explain(error), change })
      return false
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  return { owner, editors, available, load, busy, notice, failure, submit,
    clearFeedback: () => { setFailure(undefined); setNotice('') } }
}
