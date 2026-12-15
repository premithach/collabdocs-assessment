export type User = { id: string; name: string; email: string }
export type Scope = 'owned' | 'shared'
export type DocumentInfo = {
  id: string
  title: string
  ownerId: string
  updatedAt: string
  version: number
}
export type DocumentRow = DocumentInfo & { owner: User }
