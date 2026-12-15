import { Link } from 'react-router-dom'
import { Plus, Files, FileText, Users } from 'lucide-react'

export const Empty = ({ shared, create, busy }: { shared: boolean; create: () => void; busy: boolean }) =>
  <section className="empty">
    <div className="paper" aria-hidden="true">
      <FileText size={90} strokeWidth={1} fill="white" />
      <span>{shared ? <Users size={20}/> : <Plus size={22}/>}</span>
    </div>
    <h2>{shared ? 'No shared documents yet' : 'No documents yet'}</h2>
    <p>{shared ? 'Documents others share with you will appear here.' : 'Create your first document to get started.'}</p>
    {shared ? <Link className="outline" to="/"><Files size={16}/>My documents</Link> :
      <button className="primary" disabled={busy} onClick={create}>
        <Plus size={18}/>{busy ? 'Creating…' : 'Create document'}
      </button>}
  </section>
