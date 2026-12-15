import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import type { SavedDocument } from '../types/editor'
import { ApiError, explain } from '../services/api'
import { saveDocument } from '../services/documents'
import { changed, changes, serialize, validTitle, type Revision } from '../utils/editor'
import { saveStatus, scheduleSave } from '../utils/autosave'
import { useLeaveGuard } from './useLeaveGuard'

type Issue = { kind: 'failure' | 'conflict' | 'removed'; message: string }

export const useDocumentSave = (editor: Editor, initial: SavedDocument, actor: string) => {
  const owner = initial.ownerId === actor
  const [title, setTitle] = useState(initial.title)
  const [saved, setSaved] = useState<Revision>(() => ({
    title: initial.title, doc: editor.state.doc, version: initial.version,
  }))
  const doc = useEditorState({ editor, selector: ({ editor }) => editor.state.doc,
    equalityFn: (a, b) => a === b })
  const [saving, setSaving] = useState(false)
  const [issue, setIssue] = useState<Issue>()
  const lock = useRef<AbortController | null>(null)
  const cancel = useRef<() => void>(() => {})
  const dirty = changed(saved, title, doc, owner)
  const invalid = owner && !validTitle(title)
  const blocked = issue?.kind === 'removed' || issue?.kind === 'conflict'
  const disabled = (!dirty && !issue) || saving || invalid || blocked
  useLeaveGuard(dirty || saving || !!issue)
  useLayoutEffect(() => () => lock.current?.abort(), [])

  const save = useCallback(async () => {
    if (disabled || lock.current || editor.isDestroyed) return
    cancel.current()
    const snapshot = editor.state.doc
    const controller = new AbortController()
    lock.current = controller
    setSaving(true)
    setIssue(undefined)
    try {
      const body = changes(saved, title, snapshot, owner)
      // A lost response can hide a committed write, even if the user has since undone it.
      // Reassert the current draft on explicit retry, always against the old version.
      if (issue) {
        body.content = serialize(snapshot.toJSON())
        if (owner) body.title = title.trim()
      }
      if (!body.title && !body.content) {
        setTitle(saved.title)
        return
      }
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)])
      const result = await saveDocument(actor, initial.id, body, signal)
      if (controller.signal.aborted) return
      setSaved({ version: result.version, title: result.title, doc: snapshot })
      setTitle(current => current === title ? result.title : current)
    } catch (err) {
      if (controller.signal.aborted) return
      if (err instanceof ApiError && err.status === 409) setIssue({ kind: 'conflict', message: err.message })
      else if (err instanceof ApiError && [403,404].includes(err.status)) setIssue({ kind: 'removed', message: err.message })
      else setIssue({ kind: 'failure', message: err instanceof RangeError ? err.message :
        err instanceof ApiError ? explain(err) : 'Save unconfirmed. Check your connection and retry. Your draft is still here.' })
    } finally {
      lock.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }, [actor, disabled, editor, initial.id, issue, owner, saved, title])

  useLayoutEffect(() => {
    cancel.current = scheduleSave(save, !disabled && !issue)
    return cancel.current
  }, [save, doc, disabled, issue])

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (!document.querySelector('dialog[open]')) void save()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [save])

  return { owner, title, setTitle, save, disabled, invalid, issue, blocked,
    status: saveStatus(dirty, saving, issue?.kind) }
}
