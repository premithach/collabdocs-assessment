import type { User } from './workspace'

export type Share = { userId: string; user: User; createdAt: string }
export type AccessChange = { kind: 'grant' | 'revoke'; user: User }
