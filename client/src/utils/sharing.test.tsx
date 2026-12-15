import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { AccessList } from '../components/sharing/AccessList'
import { getDocument, saveDocument } from '../services/documents'
import { recipients, updateEditors } from './sharing'

const user = (id: string) => ({ id, name: id, email: id + '@example.test' })
const owner = user('Alex')
const editor = user('Priya')
const other = user('Sam')
const users = [owner, editor, other]
afterEach(() => { vi.unstubAllGlobals() })

it('excludes the owner and existing editors by ID', () => {
  expect(recipients(users, owner.id, [{ ...editor }])).toEqual([other])
  expect(recipients(users, owner.id, [editor, other])).toEqual([])
})

it('prevents duplicate entries and restores revoked recipients', () => {
  const added = updateEditors([editor], { kind: 'grant', user: editor })
  expect(added).toEqual([editor])
  const removed = updateEditors(added, { kind: 'revoke', user: editor })
  expect(recipients(users, owner.id, removed)).toEqual([editor, other])
})

it('offers removal only for shared editors', () => {
  const html = renderToStaticMarkup(<AccessList owner={owner} editors={[editor]} disabled={false} onRemove={() => {}} />)
  expect(html).toContain('Remove access for Priya')
  expect(html).not.toContain('Remove access for Alex')
  expect(html).toContain('Owner')
})

it.each([403, 404])('explains access loss on read and protects drafts on save (%i)', async status => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ message: 'Unavailable' }, { status })))
  await expect(getDocument(editor.id, 'doc', new AbortController().signal)).rejects.toThrow('Access was removed')
  await expect(saveDocument(editor.id, 'doc', { version: 1 })).rejects.toThrow('Copy it before leaving')
})
