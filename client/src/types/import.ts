import type { JSONContent } from '@tiptap/core'

export type ImportBody = { title: string; content: JSONContent }
export type Conversion = { body: ImportBody } | { error: string }
export type FileKind = 'txt' | 'md'
