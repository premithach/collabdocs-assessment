import type { JSONContent } from '@tiptap/core'
import type { DocumentInfo } from './workspace'

export type SavedDocument = DocumentInfo & { content: JSONContent }
export type Changes = { version: number; title?: string; content?: JSONContent }
