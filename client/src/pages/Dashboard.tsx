import { ImportDialog } from '../components/import/ImportDialog'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Upload } from 'lucide-react'
import { useWorkspace } from '../context/Workspace'
import { useLoad } from '../hooks/useLoad'
import { createDocument, getDocuments } from '../services/workspace'
import { ApiError, explain } from '../services/api'
import { Failure, Loading } from '../components/common/Feedback'
import { DocumentList } from '../components/documents/DocumentList'
import { Empty } from '../components/documents/Empty'
import type { Scope } from '../types/workspace'

export const Dashboard = ({ scope }: { scope: Scope }) => {
  const { user } = useWorkspace()
  const [importing, setImporting] = useState(false)
  const shared = scope === 'shared'
  const navigate = useNavigate()
  const load = useCallback((signal: AbortSignal) => getDocuments(user.id, scope, signal), [user.id, scope])
  const { data, error, retry } = useLoad(load)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const pending = useRef(false)
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])
  const create = async () => {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setFailure('')
    try {
      const doc = await createDocument(user.id)
      if (active.current) navigate('/documents/' + doc.id)
    } catch (err) {
      if (!active.current) return
      pending.current = false
      setBusy(false)
      setFailure(err instanceof ApiError ? 'Could not create document. ' + explain(err)
        : 'Creation unconfirmed. Check My documents before retrying to avoid a duplicate.')
    }
  }
  return <>
    <div className="page-heading">
      <h1>{shared ? 'Shared with me' : 'My documents'}</h1>
      <div className="actions">
        <button className="outline" aria-haspopup="dialog" disabled={busy} onClick={() => setImporting(true)}>
          <Upload size={16}/>Import file
        </button>
        <button className="primary" onClick={create} disabled={busy}>
          <Plus size={18}/>{busy ? 'Creating…' : 'New document'}
        </button>
      </div>
    </div>
    {importing && <ImportDialog onDismiss={() => setImporting(false)} />}
    {failure && <Failure message={failure} retry={create} />}
    {error ? <Failure message={'Could not load documents. ' + error} retry={retry} />
      : !data ? <Loading /> : data.length ? <DocumentList rows={data} />
      : <Empty shared={shared} create={create} busy={busy} />}
  </>
}
