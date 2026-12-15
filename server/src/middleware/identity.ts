import type { RequestHandler } from 'express'
import { prisma } from '../lib/prisma.js'
import { id } from '../validation/documents.js'
import { ApiError } from '../utils/errors.js'

export const identity: RequestHandler = async (req, res, next) => {
  const parsed = id.safeParse(req.get('X-User-Id'))
  if (!parsed.success || !await prisma.user.findUnique({
    where: { id: parsed.data }, select: { id: true },
  })) {
    throw new ApiError(401, 'INVALID_IDENTITY', 'Select an existing demo user.')
  }
  res.locals.actor = parsed.data
  res.set('Cache-Control', 'private, no-store')
  next()
}
