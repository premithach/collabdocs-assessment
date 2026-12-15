import { useLayoutEffect, useRef, useState } from 'react'
import { CheckCircle2, LockKeyhole, UserPlus, X } from 'lucide-react'
import { useDocumentShares } from '../../hooks/useDocumentShares'
import type { AccessChange } from '../../types/sharing'
import type { User } from '../../types/workspace'
import { Failure, Loading } from '../common/Feedback'
import { AccessList } from './AccessList'
import '../../styles/sharing.scss'

type Props = { id: string; title: string; onDismiss: () => void }

export const ShareDialog = ({ id, title, onDismiss }: Props) => {
  const dialog = useRef<HTMLDialogElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const done = useRef<HTMLButtonElement>(null)
  const [chosen, setChosen] = useState('')
  const [remove, setRemove] = useState<User>()
  const { owner, available, editors, load, busy, notice, failure, submit, clearFeedback } = useDocumentShares(id)
  const recipient = available.find(u => u.id === chosen)
  useLayoutEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  useLayoutEffect(() => { if (remove) cancel.current?.focus() }, [remove])

  const apply = async (change: AccessChange) => {
    if (await submit(change)) {
      setChosen('')
      setRemove(undefined)
      done.current?.focus()
    }
  }
  const cancelRemoval = () => {
    setRemove(undefined)
    clearFeedback()
    done.current?.focus()
  }
  return <dialog className="share-dialog" ref={dialog} aria-labelledby="sharing-title"
    aria-describedby="sharing-document" onCancel={event => {
      event.preventDefault()
      if (remove && !busy) cancelRemoval()
      else onDismiss()
    }}>
    <div className="sharing-heading">
      <span><UserPlus size={21}/></span>
      <div><h2 id="sharing-title">Share document</h2><p id="sharing-document">{title}</p></div>
      <button aria-label="Close sharing" onClick={onDismiss}><X size={20}/></button>
    </div>
    {load.error ? <Failure message={'Could not load access. ' + load.error} retry={load.retry}/> :
      !load.data ? <Loading /> : <>
        {available.length ? <form onSubmit={event => {
          event.preventDefault()
          if (recipient && !remove) void apply({ kind: 'grant', user: recipient })
        }}>
          <label htmlFor="recipient">Add an editor</label>
          <div>
            <select id="recipient" disabled={busy || !!remove} value={chosen}
              onChange={event => { setChosen(event.target.value); clearFeedback() }}>
              <option value="">Select a demo user</option>
              {available.map(u => <option key={u.id} value={u.id}>{u.name} · {u.email}</option>)}
            </select>
            <button className="primary" disabled={!recipient || busy || !!remove}>
              {busy && !remove ? 'Sharing…' : 'Share'}
            </button>
          </div>
        </form> : <p className="everyone">All demo users have access.</p>}
        <AccessList owner={owner} editors={editors} disabled={busy || !!remove}
          onRemove={user => { clearFeedback(); setRemove(user) }}/>
        {remove && <div className="confirm-access" role="group" aria-label="Confirm removal">
          <strong>Remove access for {remove.name}?</strong>
          <p>They will no longer be able to open or save this document.</p>
          <div>
            <button ref={cancel} className="outline" disabled={busy} onClick={cancelRemoval}>Cancel</button>
            <button className="primary" disabled={busy} onClick={() => apply({ kind: 'revoke', user: remove })}>
              {busy ? 'Removing…' : 'Remove access'}
            </button>
          </div>
        </div>}
        {failure && <Failure message={failure.message} retry={() => apply(failure.change)}/>}
        <div role="status" className="share-notice">{notice && <><CheckCircle2 size={17}/>{notice}</>}</div>
      </>}
    <footer>
      <LockKeyhole size={17}/><div><strong>Restricted</strong>
        <p>Only people listed here can open this document.</p></div>
      <button ref={done} className="outline" onClick={onDismiss}>Done</button>
    </footer>
  </dialog>
}
