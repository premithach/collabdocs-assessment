import { useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Editor } from '@tiptap/core'
import { useWorkspace } from '../../context/Workspace'
import { getDocument } from '../../services/documents'
import { createDocument } from '../../services/workspace'
import { serialize, validTitle } from '../../utils/editor'
import type { SavedDocument } from '../../types/editor'
import { ApiError } from '../../services/api'

type Props = {
  editor: Editor
  title: string
  id: string
  removed: boolean
  replace: (document: SavedDocument) => void
}

export const Recovery = ({ editor, title, id, removed, replace }: Props) => {
  const { user, dirty } = useWorkspace()
  const navigate = useNavigate()
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const [lost, setLost] = useState(removed)
  const lock = useRef<AbortController | null>(null)
  useLayoutEffect(() => () => lock.current?.abort(), [])

  const recover = async (action: 'copy' | 'reload' | 'create') => {
    if (lock.current) return
    if (action === 'reload' && !window.confirm('Discard your local changes and load the latest saved version?')) return
    const controller = new AbortController()
    lock.current = controller
    setBusy(true)
    setFeedback('')
    const snapshot = editor.state.doc
    const originalTitle = title
    try {
      if (action === 'copy') {
        await navigator.clipboard.writeText(title + '\n\n' + editor.getText({ blockSeparator: '\n' }))
        setFeedback('Draft copied.')
        return
      }
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)])
      if (action === 'create') {
        const copy = await createDocument(user.id, {
          title: validTitle(title) ? title.trim() : 'Recovered document',
          content: serialize(snapshot.toJSON()),
        }, signal)
        if (controller.signal.aborted) return
        if (snapshot !== editor.state.doc || originalTitle !== latestTitle.current) {
          setFeedback('A copy was saved in My documents. Your newer edits are still here.')
          return
        }
        dirty.current = false
        await navigate('/documents/' + copy.id)
      } else {
        const latest = await getDocument(user.id, id, signal)
        if (controller.signal.aborted) return
        if (snapshot !== editor.state.doc || originalTitle !== latestTitle.current) {
          setFeedback('You edited the draft while loading. Reload again to discard these changes.')
          return
        }
        replace(latest)
      }
    } catch (error) {
      if (controller.signal.aborted) return
      if (action === 'reload' && error instanceof ApiError && [403,404].includes(error.status)) setLost(true)
      setFeedback(action === 'copy' ? 'Clipboard unavailable. Select and copy the text manually.' :
        action === 'create' ? 'Copy not confirmed. Check My documents before trying again.' :
          'Could not reload. Your draft is still here.')
    } finally {
      lock.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  const latestTitle = useRef(title)
  useLayoutEffect(() => { latestTitle.current = title }, [title])
  return <section className="conflict">
    <p role="alert">{lost ? 'Access was removed or this document is unavailable. Copy your draft before leaving.' :
      'A newer version exists. Autosave is paused. Keep your draft or reload the latest version.'}</p>
    <div>
      <button disabled={busy} onClick={() => recover('copy')}>Copy my draft</button>
      {!lost && <>
        <button disabled={busy} onClick={() => recover('reload')}>Reload latest version</button>
        <button disabled={busy} onClick={() => recover('create')}>Save as a new document</button>
      </>}
    </div>
    <span role="status">{busy ? 'Working…' : feedback}</span>
  </section>
}
