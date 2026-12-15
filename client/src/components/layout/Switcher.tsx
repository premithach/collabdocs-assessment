import { useEffect, useRef, useState } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'
import { useWorkspace } from '../../context/Workspace'
import { Avatar } from '../common/Avatar'

export const Switcher = () => {
  const { user, users, select } = useWorkspace()
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  const close = () => { setOpen(false); trigger.current?.focus() }
  return <div className="switcher" ref={wrapper}
    onKeyDown={e => { if (e.key === 'Escape') close() }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <button ref={trigger} aria-expanded={open} aria-controls={open ? 'users' : undefined}
      aria-label={'Switch demo user, current user ' + user.name} onClick={() => setOpen(!open)}>
      <Avatar user={user} /><span className="identity">{user.name}<small>{user.email}</small></span>
      <ChevronsUpDown size={16} />
    </button>
    {open && <div className="menu" id="users" role="group" aria-label="Demo users">
      <div className="label">Switch demo user</div>
      {users.map(u => <button key={u.id} aria-pressed={user.id === u.id}
        onClick={() => { select(u.id); close() }}>
        <Avatar user={u} /><span>{u.name}<small>{u.email}</small></span>
        {u.id === user.id && <Check size={17} />}
      </button>)}
    </div>}
  </div>
}
