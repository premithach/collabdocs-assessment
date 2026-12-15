import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useWorkspace } from '../context/Workspace'
import { useDocument } from '../hooks/useDocument'
import { Failure, Loading } from '../components/common/Feedback'
import { DocumentEditor } from '../components/editor/DocumentEditor'
import '../styles/editor.scss'

export const DocumentPage = () => {
  const { id = '' } = useParams()
  const { user } = useWorkspace()
  const { data, error, retry } = useDocument(user.id, id)
  if (!data) return <div className="editor-loading">
    <Link className="back" to="/"><ArrowLeft size={16}/>My documents</Link>
    {error ? <Failure message={'Could not open document. ' + error} retry={retry}/> : <Loading />}
  </div>
  return <DocumentEditor key={data.id} initial={data} />
}
