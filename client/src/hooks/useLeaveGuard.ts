import { useCallback, useEffect, useLayoutEffect } from 'react'
import { useBlocker, useBeforeUnload } from 'react-router-dom'
import { leaveMessage, useWorkspace } from '../context/Workspace'

export const useLeaveGuard = (hasChanges: boolean) => {
  const { dirty } = useWorkspace()
  useLayoutEffect(() => {
    dirty.current = hasChanges
    return () => { dirty.current = false }
  }, [dirty, hasChanges])

  const blocker = useBlocker(useCallback(() => dirty.current, [dirty]))
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(leaveMessage)) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  useBeforeUnload(useCallback(event => {
    if (!dirty.current) return
    event.preventDefault()
    event.returnValue = true
  }, [dirty]))
}
