import { Router } from 'express'

export type DatabaseProbe = () => Promise<unknown>

export const healthRouter = (probe: DatabaseProbe) => {
  const router = Router()
  router.get('/health', async (_request, response) => {
    response.set('Cache-Control', 'no-store')
    try {
      await probe()
      response.json({ status: 'ok' })
    } catch {
      response.status(503).json({ status: 'unavailable' })
    }
  })
  return router
}
