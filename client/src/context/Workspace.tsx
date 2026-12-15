import { createContext, useContext, useEffect, useState, useRef, type ReactNode, type RefObject } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUsers } from '../services/workspace'
import { remember, remembered } from '../utils/identity'
import { useLoad } from '../hooks/useLoad'
import { Failure, Loading } from '../components/common/Feedback'
import type { User } from '../types/workspace'

export const leaveMessage = 'Leave this document? Unsaved changes will be lost. A save already sent may still complete.'

type Workspace = { dirty: RefObject<boolean>; users: User[]; user: User; select: (id: string) => void }
const Context = createContext<Workspace | null>(null)

export const useWorkspace = () => {
  const workspace = useContext(Context)
  if (!workspace) throw new Error('Workspace provider missing')
  return workspace
}

export const WorkspaceProvider = ({ children }: { children: ReactNode }) => {
  const { data: users, error, retry } = useLoad(getUsers)
  const [selected, setSelected] = useState(remembered)
  const user = users?.find(u => u.id === selected) ?? users?.[0]
  const dirty = useRef(false)
  const navigate = useNavigate()
  useEffect(() => { if (user) remember(user.id) }, [user])
  if (error) return <Failure message={'Could not load demo users. ' + error} retry={retry} />
  if (!users || !user) return <Loading />
  const select = (id: string) => {
    if (user.id === id) return
    if (dirty.current && !window.confirm(leaveMessage)) return
    dirty.current = false
    setSelected(id)
    navigate('/')
  }
  return <Context.Provider value={{ users, user, select, dirty }}>{children}</Context.Provider>
}
