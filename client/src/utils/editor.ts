import type { JSONContent } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import type { Changes } from '../types/editor'

export type Revision = { title: string; doc: Node; version: number }
export const validTitle = (title: string) =>
  title.trim().length > 0 && title.length <= 150 && !/[\u0000-\u001f\p{Surrogate}]/u.test(title)

// A marked selection can include a hard break. The API stores marks on text only.
export const serialize = (node: JSONContent, depth = 0): JSONContent => {
  if (node.type === 'hardBreak') return { type: 'hardBreak' }
  const list = node.type === 'orderedList' || node.type === 'bulletList'
  if (list && depth >= 6) throw new RangeError('Outdent lists to six levels or fewer before saving.')
  if (node.type === 'orderedList' && node.attrs) {
    const { start, type } = node.attrs
    node.attrs = { start: Number.isSafeInteger(start) && start > 0 ? start : 1,
      type: ['1', 'a', 'A', 'i', 'I'].includes(type) ? type : null }
  }
  if (node.content) node.content = node.content.map(child => serialize(child, depth + Number(list)))
  return node
}

export const changed = (saved: Revision, title: string, doc: Node, owner: boolean) =>
  (owner && saved.title !== title) || !doc.eq(saved.doc)

export const changes = (saved: Revision, title: string, doc: Node, owner: boolean) => {
  const body: Changes = { version: saved.version }
  if (owner && title.trim() !== saved.title) body.title = title.trim()
  if (!doc.eq(saved.doc)) body.content = serialize(doc.toJSON())
  return body
}
