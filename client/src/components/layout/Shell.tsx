import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Files, Users, FileText, ContactRound } from 'lucide-react'
import { useWorkspace } from '../../context/Workspace'
import { Switcher } from './Switcher'

export const Shell = ({ children }: { children: ReactNode }) => {
  const { user } = useWorkspace()
  const { pathname } = useLocation()
  if (pathname.startsWith('/documents/')) return <main className="editor-page" key={user.id + pathname}>{children}</main>
  return <>
    <header>
      <Link to="/" className="brand"><span><FileText size={22} /></span>CollabDocs</Link>
      <span className="badge">Demo workspace</span>
      <Switcher />
    </header>
    <div className="workspace">
      <aside>
        <nav aria-label="Workspace">
          <div className="label">Workspace</div>
          <NavLink to="/" end><Files size={18} />My documents</NavLink>
          <NavLink to="/shared"><Users size={18} />Shared with me</NavLink>
        </nav>
        <div className="hint"><ContactRound size={19} /><strong>Demo users</strong>
          <p>Switch users in the top right to see what each person can access.</p>
        </div>
      </aside>
      <main key={user.id + pathname}>{children}</main>
    </div>
  </>
}
