import { marked, type Token, type Tokens } from 'marked'
import type { JSONContent } from '@tiptap/core'
import { createInput } from '../../../server/src/validation/documents'
import { fileKind, fileTitle, readText } from './fileValidation'
import type { ImportBody } from '../types/import'

const complexity = 'Too many paragraphs, formatting changes or nested lists. Split the file into smaller documents.'
type Mark = 'bold' | 'italic'

const literal = (text: string, marks: Mark[] = []): JSONContent[] => {
  const nodes: JSONContent[] = []
  let start = 0
  while (start <= text.length) {
    const end = text.indexOf('\n', start)
    const value = text.slice(start, end < 0 ? undefined : end)
    if (value) nodes.push({ type: 'text', text: value,
      ...(marks.length ? { marks: marks.map(type => ({ type })) } : {}) })
    if (end < 0) break
    nodes.push({ type: 'hardBreak' })
    if (nodes.length > 30000) throw new Error(complexity)
    start = end + 1
  }
  return nodes
}

const paragraph = (content: JSONContent[]): JSONContent => ({ type: 'paragraph', content })

// Only convert explicitly supported syntax. Never pass Markdown through HTML or the DOM.
const inline = (tokens: Token[], marks: Mark[] = []): JSONContent[] =>
  tokens.flatMap((token): JSONContent[] => {
    if ((token.type === 'strong' || token.type === 'em') && token.tokens) {
      const mark = token.type === 'strong' ? 'bold' : 'italic'
      return inline(token.tokens, marks.includes(mark) ? marks : [...marks, mark])
    }
    if (token.type === 'br') return [{ type: 'hardBreak' }]
    if (token.type === 'text' || token.type === 'escape') return literal(token.text, marks)
    return literal(token.raw, marks)
  })

const blocks = (tokens: Token[], depth = 0): JSONContent[] => {
  const result: JSONContent[] = []
  for (const token of tokens) {
    if (token.type === 'space') continue
    if (token.type === 'paragraph' || token.type === 'text') {
      result.push(paragraph(token.tokens ? inline(token.tokens) : literal(token.text)))
    } else if (token.type === 'heading' && token.tokens && token.depth <= 3) {
      result.push({ type: 'heading', attrs: { level: token.depth }, content: inline(token.tokens) })
    } else if (token.type === 'list' && !(token as Tokens.List).items.some(item => item.task)) {
      if (depth >= 6) throw new Error(complexity)
      const list = token as Tokens.List
      if (list.ordered && list.start === 0) {
        result.push(paragraph(literal(list.raw)))
        continue
      }
      result.push({
        type: list.ordered ? 'orderedList' : 'bulletList',
        ...(list.ordered ? { attrs: { start: list.start || 1 } } : {}),
        content: list.items.map(item => {
          const children = blocks(item.tokens, depth + 1)
          if (children[0]?.type !== 'paragraph') children.unshift(paragraph([]))
          return { type: 'listItem', content: children }
        }),
      })
    } else {
      result.push(paragraph(literal(token.raw)))
    }
    if (result.length > 10000) throw new Error(complexity)
  }
  return result
}

export const validateImport = (body: ImportBody) => {
  if (!createInput.safeParse(body).success) throw new Error(complexity)
  if (new TextEncoder().encode(JSON.stringify(body)).length > 2 * 1024 * 1024) {
    throw new Error('Converted content exceeds 2 MiB. Split this file into smaller documents.')
  }
  return body
}

export const convertFile = async (file: File): Promise<ImportBody> => {
  const text = await readText(file)
  let content: JSONContent[]
  if (fileKind(file.name) === 'txt') {
    const paragraphs = text.split('\n\n', 10001)
    if (paragraphs.length > 10000) throw new Error(complexity)
    content = paragraphs.map(value => paragraph(literal(value)))
  } else {
    try { content = blocks(marked.lexer(text, { gfm: true, breaks: true })) }
    catch { throw new Error(complexity) }
  }
  return validateImport({ title: fileTitle(file.name), content: { type: 'doc', content } })
}
