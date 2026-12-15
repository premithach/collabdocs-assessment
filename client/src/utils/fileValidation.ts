import type { FileKind } from '../types/import'

export const maxFileBytes = 1_048_576
export const fileKind = (name: string): FileKind => {
  const extension = name.slice(name.lastIndexOf('.')).toLowerCase()
  if (extension === '.txt') return 'txt'
  if (extension === '.md') return 'md'
  throw new Error('Choose a TXT (.txt) or Markdown (.md) file.')
}

export const fileTitle = (name: string) => {
  const stem = name.slice(0, name.lastIndexOf('.')).replace(/[\p{Cc}\p{Cs}]/gu, ' ').trim()
  return stem.slice(0, 150).replace(/[\uD800-\uDBFF]$/, '').trim() || 'Imported document'
}

export const validateFiles = (files: File[]) => {
  const file = files[0]
  if (!file || files.length !== 1) throw new Error('Choose one file at a time.')
  fileKind(file.name)
  if (file.size > maxFileBytes) throw new Error('This file is too large. Choose a file of 1 MB or less.')
  if (!file.size) throw new Error('This file is empty. Choose a file containing text.')
  return file
}

export const readText = async (file: File) => {
  validateFiles([file])
  let bytes: ArrayBuffer
  try { bytes = await file.arrayBuffer() }
  catch { throw new Error('Could not read this file. Check that it is accessible and try again.') }
  let text: string
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes) }
  catch { throw new Error('Invalid UTF-8. Save the file as UTF-8 text and try again.') }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(text)) {
    throw new Error('This file contains binary data or unsupported controls. Choose a plain text file.')
  }
  if (!text.trim()) throw new Error('This file contains only whitespace. Add some text first.')
  return text.replace(/\r\n?/g, '\n')
}

export const formatBytes = (size: number) =>
  size < 1024 ? size + (size === 1 ? ' byte' : ' bytes') : (size / 1024).toFixed(1) + ' KB'
