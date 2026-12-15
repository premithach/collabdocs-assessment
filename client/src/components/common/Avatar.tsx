import { initials } from '../../utils/identity'
import type { User } from '../../types/workspace'

export const Avatar = ({ user }: { user: User }) =>
  <span className={'avatar tone' + (user.name.charCodeAt(0) % 4)} aria-hidden="true">{initials(user.name)}</span>
