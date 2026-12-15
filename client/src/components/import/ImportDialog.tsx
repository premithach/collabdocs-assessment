import { useLayoutEffect, useRef } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import { useDocumentImport } from '../../hooks/useDocumentImport'
import { FileDropzone } from './FileDropzone'
import '../../styles/import.scss'

export const ImportDialog = ({ onDismiss }: { onDismiss: () => void }) => {
  const dialog = useRef<HTMLDialogElement>(null)
  const { file, body, error, reading, pending, created, choose, submit } = useDocumentImport()
  useLayoutEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  return <dialog ref={dialog} className="import-dialog" aria-labelledby="import-title" aria-describedby="file-rules"
    onCancel={event => { event.preventDefault(); if (!pending) onDismiss() }}
    onDragOver={event => event.preventDefault()} onDrop={event => event.preventDefault()}>
    <div className="import-heading">
      <h2 id="import-title">Import file</h2>
      <button aria-label="Close import" disabled={pending} onClick={onDismiss}><X size={20}/></button>
    </div>
    <p>Create an editable document in My documents.</p>
    <FileDropzone file={file} choose={choose} disabled={pending}/>
    <p id="file-rules">TXT or Markdown (.md) · UTF-8 · Up to 1 MB</p>
    {error && <div role="alert"><AlertCircle size={17}/>{error}</div>}
    <div role="status">{created ? <><CheckCircle2 size={17}/>Imported. Opening document…</>
      : pending ? 'Importing document…' : reading ? 'Reading and checking file…'
      : body && !error ? <><CheckCircle2 size={17}/>Ready to import</> : null}</div>
    <footer>
      <button className="outline" disabled={pending} onClick={onDismiss}>Cancel</button>
      <button className="primary" disabled={!body || pending || reading} onClick={submit}>
        {created ? 'Imported' : pending ? 'Importing…' : error && body ? 'Retry import' : 'Import document'}
      </button>
    </footer>
  </dialog>
}
