import type { RequestHandler } from 'express'
import * as service from '../services/documents.js'
import * as schema from '../validation/documents.js'

type Handler = RequestHandler<Record<string, string>, unknown, unknown, import('express').Request['query'], { actor: string }>

export const users: RequestHandler = async (_req, res) => {
  res.json(await service.users())
}

export const list: Handler = async (req, res) => {
  const { scope } = schema.listing.parse(req.query)
  res.json(await service.list(res.locals.actor, scope))
}

export const create: Handler = async (req, res) => {
  res.status(201).json(await service.create(res.locals.actor, schema.createInput.parse(req.body)))
}

export const read: Handler = async (req, res) => {
  res.json(await service.read(res.locals.actor, schema.id.parse(req.params.id)))
}

export const save: Handler = async (req, res) => {
  const id = schema.id.parse(req.params.id)
  res.json(await service.save(res.locals.actor, id, schema.saveInput.parse(req.body)))
}

export const shares: Handler = async (req, res) => {
  res.json(await service.shares(res.locals.actor, schema.id.parse(req.params.id)))
}

export const grant: Handler = async (req, res) => {
  const id = schema.id.parse(req.params.id)
  const { userId } = schema.recipient.parse(req.body)
  res.status(201).json(await service.grant(res.locals.actor, id, userId))
}

export const revoke: Handler = async (req, res) => {
  await service.revoke(res.locals.actor, schema.id.parse(req.params.id), schema.id.parse(req.params.userId))
  res.sendStatus(204)
}
