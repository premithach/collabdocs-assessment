import type { User } from '../types/workspace'
import type { AccessChange } from '../types/sharing'

export const recipients = (users: User[], ownerId: string, editors: User[]) =>
  users.filter(user => user.id !== ownerId && !editors.some(editor => editor.id === user.id))

export const updateEditors = (editors: User[], change: AccessChange) => {
  if (change.kind === 'revoke') return editors.filter(editor => editor.id !== change.user.id)
  return editors.some(editor => editor.id === change.user.id) ? editors : [...editors, change.user]
}
