import { describe, expect, it } from 'vitest'
import { getSchema } from '@tiptap/core'
import { extensions } from '../components/editor/extensions'
import { changes, changed, validTitle } from './editor'

const schema = getSchema(extensions)
const doc = (text: string) => schema.node('doc', null, [
  schema.node('paragraph', null, [schema.text(text)]),
])
const saved = { title: 'Notes', doc: doc('A'), version: 2 }

describe('manual saves', () => {
  it('treats equal content after hydration or undo as clean', () => {
    expect(changed(saved, 'Notes', doc('A'), true)).toBe(false)
  })
  it('omits the title for an editor and includes the last confirmed version', () => {
    expect(changes(saved, 'forged', doc('B'), false)).toEqual({ version: 2, content: doc('B').toJSON() })
  })
  it('sends only a trimmed title for an owner rename', () => {
    expect(changes(saved, ' New ', doc('A'), true)).toEqual({ version: 2, title: 'New' })
  })
  it('compares newer edits against the submitted snapshot', () => {
    const confirmed = { ...saved, doc: doc('B'), version: 3 }
    expect(changed(confirmed, 'Notes', doc('C'), true)).toBe(true)
    expect(changed(confirmed, 'Revised', doc('B'), true)).toBe(true)
    expect(changes(confirmed, 'Notes', doc('C'), true).version).toBe(3)
  })
  it('enforces title boundaries', () => {
    expect(validTitle('   ')).toBe(false)
    expect(validTitle('a'.repeat(150))).toBe(true)
    expect(validTitle('a'.repeat(151))).toBe(false)
  })
  it('removes marks from hard breaks for the storage schema', () => {
    const rich = schema.node('doc', null, [schema.node('paragraph', null,
      [schema.node('hardBreak', null, [], [schema.mark('bold')])])])
    expect(changes(saved, 'Notes', rich, true).content?.content?.[0]?.content)
      .toEqual([{ type: 'hardBreak' }])
  })
})
