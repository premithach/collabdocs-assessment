import { Router } from 'express'
import request from 'supertest'
import { expect, it } from 'vitest'
import { createApp } from '../src/app.js'

it('reports a successful probe without caching', async () => {
  const app = createApp(async () => 1)
  await request(app).get('/api/health').expect('Cache-Control', 'no-store').expect(200, { status: 'ok' })
})

it('reports a failed probe without exposing database details', async () => {
  const app = createApp(async () => { throw new Error('private database details') })
  await request(app).get('/api/health').expect(503, { status: 'unavailable' })
})

it('keeps unknown API routes out of the React fallback', async () => {
  const response = await request(createApp(async () => 1)).get('/api/missing').expect(404)
  expect(response.body.code).toBe('NOT_FOUND')
})

it('hides unexpected service exceptions', async () => {
  const api = Router()
  api.get('/failure', async () => { throw new Error('sensitive internal details') })
  const app = createApp(async () => 1, api)
  await request(app).get('/api/failure').expect(500, {
    code: 'INTERNAL_ERROR', message: 'Request failed. Please try again.',
  })
})

it('sanitizes malformed document URLs before the React fallback', async () => {
  const app = createApp(async () => 1)
  const result = await request(app).get('/documents/%ZZ').expect(400)
  expect(result.body).toEqual({ code: 'INVALID_REQUEST', message: 'Check the URL and JSON syntax.' })
})
