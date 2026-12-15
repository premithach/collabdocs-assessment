import { Link } from 'react-router-dom'
import { ArrowDown, FileText } from 'lucide-react'
import type { DocumentRow } from '../../types/workspace'
import { Avatar } from '../common/Avatar'

const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

export const DocumentList = ({ rows }: { rows: DocumentRow[] }) =>
  <div className="list">
    <div className="columns"><span>Document name</span><span>Owner</span>
      <span>Last modified <ArrowDown size={14} aria-label="Newest first" /></span></div>
    {rows.map(doc => <Link className="row" key={doc.id} to={'/documents/' + doc.id}>
      <span className="filename"><FileText size={22} /><span>{doc.title}</span></span>
      <span className="owner"><Avatar user={doc.owner} />{doc.owner.name}</span>
      <time dateTime={doc.updatedAt} title={new Date(doc.updatedAt).toLocaleString()}>
        {date.format(new Date(doc.updatedAt))}
      </time>
    </Link>)}
  </div>
