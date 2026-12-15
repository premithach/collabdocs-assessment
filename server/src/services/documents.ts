import { prisma } from '../lib/prisma.js'
import { ApiError, forbidden, missing } from '../utils/errors.js'
import type { CreateInput, SaveInput } from '../validation/documents.js'

const profile = { id: true, name: true, email: true } as const
export const users = () => prisma.user.findMany({ select: profile, orderBy: { name: 'asc' } })

const shared = (userId: string) => ({ shares: { some: { userId } } })
const accessible = (actor: string) => ({ OR: [{ ownerId: actor }, shared(actor)] })

export const list = (actor: string, scope: 'owned' | 'shared') =>
  prisma.document.findMany({
    where: scope === 'owned' ? { ownerId: actor } : shared(actor),
    select: {
      id: true, title: true, ownerId: true, owner: { select: profile },
      version: true, createdAt: true, updatedAt: true,
    },
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
  })

export const create = (actor: string, input: CreateInput) =>
  prisma.document.create({ data: { ...input, ownerId: actor } })

export const read = async (actor: string, id: string) => {
  const document = await prisma.document.findFirst({ where: { id, ...accessible(actor) } })
  if (!document) throw missing()
  return document
}

const requireOwner = async (actor: string, id: string) => {
  const document = await prisma.document.findFirst({
    where: { id, ...accessible(actor) }, select: { ownerId: true },
  })
  if (!document) throw missing()
  if (document.ownerId !== actor) throw forbidden()
}

export const save = async (actor: string, id: string, input: SaveInput) => {
  const { version, ...changes } = input
  const permission = changes.title === undefined ? accessible(actor) : { ownerId: actor }
  // Check access and revision in the write itself, including mixed title/content updates.
  const [saved] = await prisma.document.updateManyAndReturn({
    where: { id, version, ...permission },
    data: { ...changes, version: { increment: 1 } },
  })
  if (saved) return saved
  if (changes.title !== undefined) await requireOwner(actor, id)
  else await read(actor, id)
  throw new ApiError(409, 'STALE_VERSION', 'A newer revision exists. Copy your changes before reloading.')
}

export const shares = async (actor: string, documentId: string) => {
  await requireOwner(actor, documentId)
  return prisma.documentShare.findMany({
    where: { documentId }, select: { userId: true, user: { select: profile }, createdAt: true },
    orderBy: { createdAt: 'asc' },
  })
}

export const grant = async (actor: string, documentId: string, userId: string) => {
  await requireOwner(actor, documentId)
  if (actor === userId) throw new ApiError(400, 'SELF_SHARE', 'Select a different user.')
  if (!await prisma.user.findUnique({ where: { id: userId } })) throw missing()
  const result = await prisma.documentShare.createMany({
    data: [{ documentId, userId }], skipDuplicates: true,
  })
  if (!result.count) throw new ApiError(409, 'ALREADY_SHARED', 'This user already has access.')
  return { documentId, userId }
}

export const revoke = async (actor: string, documentId: string, userId: string) => {
  await requireOwner(actor, documentId)
  const result = await prisma.documentShare.deleteMany({ where: { documentId, userId } })
  if (!result.count) throw missing()
}
