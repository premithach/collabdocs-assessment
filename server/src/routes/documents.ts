import { Router, json } from 'express'
import * as controller from '../controllers/documents.js'
import { identity } from '../middleware/identity.js'

export const api = Router()
api.get('/users', controller.users)
const documents = Router()
documents.use(identity, json({ limit: '2mb' }))
documents.get('/', controller.list)
documents.post('/', controller.create)
documents.get('/:id', controller.read)
documents.patch('/:id', controller.save)
documents.get('/:id/shares', controller.shares)
documents.post('/:id/shares', controller.grant)
documents.delete('/:id/shares/:userId', controller.revoke)
api.use('/documents', documents)
