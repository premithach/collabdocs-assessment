import express, { Router } from 'express'
import { errors } from './middleware/errors.js'
import { fileURLToPath } from 'node:url'
import { healthRouter, type DatabaseProbe } from './routes/health.js'

export const createApp = (probe: DatabaseProbe, api = Router()) => {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', healthRouter(probe), api)

  app.use('/api', (_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'Unknown endpoint.' })
  })
  const client = fileURLToPath(new URL('../../client/dist/', import.meta.url))
  app.use(express.static(client))
  app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: client }))
  app.use(errors)
  return app
}
