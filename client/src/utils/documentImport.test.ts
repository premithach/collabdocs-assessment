import { expect, it } from 'vitest'
import { getSchema } from '@tiptap/core'
import { extensions } from '../components/editor/extensions'
import { convertFile } from './documentImport'
import { fileTitle, maxFileBytes, validateFiles } from './fileValidation'

const file = (source: string, name = 'Notes.txt') => new File([source], name)
const schema = getSchema(extensions)
const parse = async (source: string, name = 'Notes.txt') => {
  const body = await convertFile(file(source, name))
  const doc = schema.nodeFromJSON(body.content)
  doc.check()
  return doc
}

it('preserves Unicode, CRLF paragraphs, line breaks and literal Markdown in TXT', async () => {
  const doc = await parse('नमस्ते 🌱\r\n**hello**\r\n\r\nこんにちは')
  expect(doc.childCount).toBe(2)
  expect(doc.child(0).child(1).type.name).toBe('hardBreak')
  expect(doc.textContent).toBe('नमस्ते 🌱**hello**こんにちは')
})

it('converts headings, nested marks, breaks, bullet and ordered lists with no MIME type', async () => {
  const doc = await parse('# A\n## B\n### C\n\n**bold _both_**\nnext\n\n- item\n\n3. third','NOTES.MD')
  expect([0,1,2].map(i => doc.child(i).attrs.level)).toEqual([1,2,3])
  expect(doc.child(3).child(1).marks.map(m => m.type.name)).toEqual(['bold','italic'])
  expect(doc.child(3).child(2).type.name).toBe('hardBreak')
  expect(doc.child(4).type.name).toBe('bulletList')
  expect(doc.child(5).type.name).toBe('orderedList')
  expect(doc.child(5).attrs.start).toBe(3)
})

it('keeps embedded HTML and unsafe links as inert text', async () => {
  const doc = await parse('<script>alert(1)</script>\n\n[example](javascript:alert(1))','x.md')
  expect(doc.textContent).toContain('<script>alert(1)</script>')
  expect(doc.textContent).toContain('javascript:')
  doc.descendants(node => { expect(['paragraph','text','hardBreak']).toContain(node.type.name) })
})

it('keeps unsupported code, quotes, images and tables readable', async () => {
  const doc = await parse('> quotation\n\n`code`\n\n![photo](image.png)\n\n| Top |\n| --- |\n| Data |','x.md')
  for (const text of ['quotation','code','photo','image.png','Top','Data']) expect(doc.textContent).toContain(text)
})

it('uses safe title boundaries without splitting a surrogate pair', () => {
  expect(fileTitle('  Project.v2  .md')).toBe('Project.v2')
  expect(fileTitle('   .txt')).toBe('Imported document')
  expect(fileTitle('a'.repeat(149) + '🌱.md')).toHaveLength(149)
  expect(fileTitle('x'.repeat(200) + '.md')).toHaveLength(150)
})

it.each(['', ' \t\r\n'])('rejects empty text %j', async source => {
  await expect(convertFile(file(source))).rejects.toThrow(/empty|whitespace/)
})
it('rejects wrong extensions and multiple files', () => {
  expect(() => validateFiles([file('a','test.txt.exe')])).toThrow(/Choose a TXT/)
  expect(() => validateFiles([file('x'),file('y')])).toThrow(/one file/)
})
it('accepts exactly 1 MiB and rejects the next byte', async () => {
  const exact = 'a'.repeat(maxFileBytes)
  expect((await parse(exact)).textContent.length).toBe(maxFileBytes)
  await expect(convertFile(file(exact+'a'))).rejects.toThrow(/too large/)
})
it('rejects invalid UTF-8 and binary data', async () => {
  await expect(convertFile(new File([new Uint8Array([0xc3,0x28])],'fake.txt'))).rejects.toThrow(/UTF-8/)
  await expect(convertFile(file('a\0b'))).rejects.toThrow(/binary/)
})
it('reports read errors', async () => {
  const broken = file('a')
  broken.arrayBuffer = async () => { throw new Error('read failed') }
  await expect(convertFile(broken)).rejects.toThrow(/Could not read/)
})
it('enforces the backend complexity cap', async () => {
  await expect(convertFile(file('hello\n\n'.repeat(5500)))).rejects.toThrow(/Split/)
})
it('checks actual JSON bytes including escaping overhead', async () => {
  await expect(convertFile(file('"'.repeat(maxFileBytes)))).rejects.toThrow(/2 MiB/)
})
