import { Avatar } from '../common/Avatar'
import type { User } from '../../types/workspace'

type Props = {
  owner: User
  editors: User[]
  disabled: boolean
  onRemove: (user: User) => void
}

export const AccessList = ({ owner, editors, disabled, onRemove }: Props) =>
  <section aria-labelledby="access-title">
    <h3 id="access-title">People with access</h3>
    <ul className="access-list">
      {[owner, ...editors].map(user => {
        const isOwner = user.id === owner.id
        return <li key={user.id}>
          <Avatar user={user} />
          <div><strong>{user.name}{isOwner && ' (you)'}</strong><small>{user.email}</small></div>
          <div className="access-role">
            {isOwner ? 'Owner' : 'Editor'}
            {!isOwner && <button disabled={disabled} aria-label={'Remove access for ' + user.name}
              onClick={() => onRemove(user)}>Remove access</button>}
          </div>
        </li>
      })}
    </ul>
    {!editors.length && <p className="private-note">Only you have access.</p>}
  </section>
