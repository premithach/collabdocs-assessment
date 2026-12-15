import { Recovery } from './Recovery'
import { useState } from 'react'
import { ShareDialog } from '../sharing/ShareDialog'
import { Link } from 'react-router-dom'
import { EditorContent, useEditor } from '@tiptap/react'
import { ArrowLeft, FileText, Save, UserPlus, CloudCheck, CircleAlert, Cloud, Loader } from 'lucide-react'
import { useDocumentSave } from '../../hooks/useDocumentSave'
import { useWorkspace } from '../../context/Workspace'
import { Switcher } from '../layout/Switcher'
import { Failure } from '../common/Feedback'
import { Toolbar } from './Toolbar'
import { extensions } from './extensions'
import type { SavedDocument } from '../../types/editor'

export const DocumentEditor = ({ initial }: { initial: SavedDocument }) => {
  const [revision, replace] = useState(initial)
  return <EditingSession key={revision.version} initial={revision} replace={replace} />
}

const EditingSession = ({ initial, replace }: { initial: SavedDocument; replace: (doc: SavedDocument) => void }) => {
  const { user, users } = useWorkspace()
  const [sharing, setSharing] = useState(false)
  const editor = useEditor({
    extensions, content: initial.content, immediatelyRender: true,
    editorProps: { attributes: { role: 'textbox', 'aria-label': 'Document content', 'aria-multiline': 'true' } },
  })
  const state = useDocumentSave(editor, initial, user.id)
  const owner = users.find(u => u.id === initial.ownerId)
  const StatusIcon = state.status === 'All changes saved' ? CloudCheck : state.issue
    ? CircleAlert : state.status === 'Saving' ? Loader : Cloud

  return <>
    <div className="editor-top">
      <header>
        <Link className="editor-back" to={state.owner ? '/' : '/shared'} aria-label="Back to documents" title="Back to documents">
          <ArrowLeft size={20}/>
        </Link>
        <FileText className="document-icon" size={30}/>
        <div className="document-title">
          <input aria-label="Document title" value={state.title} readOnly={!state.owner}
            aria-invalid={state.invalid} aria-describedby={state.invalid ? 'title-error' : undefined}
            maxLength={150} onChange={event => state.setTitle(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter') editor.commands.focus() }}/>
          <small>Owned by {owner?.name ?? 'another user'} · {state.owner ? 'You' : 'Shared editor'}</small>
        </div>
        <span className="save-status" role="status" data-status={state.status}><StatusIcon size={17}/>{state.status}</span>
        {state.owner && <button className="outline share" aria-haspopup="dialog" onClick={() => setSharing(true)}>
          <UserPlus size={16}/>Share
        </button>}
        <button className="primary save-button" disabled={state.disabled} onClick={state.save} aria-keyshortcuts="Control+s Meta+s">
          <Save size={16}/>Save
        </button>
        <Switcher />
      </header>
      <Toolbar editor={editor} />
      {state.invalid && <div role="alert" id="title-error">Enter a title of 1–150 characters. Spaces alone are not a title.</div>}
      {state.blocked && <Recovery editor={editor} title={state.title} id={initial.id}
        removed={state.issue?.kind === 'removed'} replace={replace} />}
      {state.issue?.kind === 'failure' && <Failure message={state.issue.message} retry={state.save}/>}
    </div>
    {sharing && state.owner && <ShareDialog id={initial.id} title={state.title.trim() || initial.title}
      onDismiss={() => setSharing(false)} />}
    <EditorContent className="canvas" editor={editor} />
  </>
}
