import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { dispose, prepare } from './database.js'

let app: ReturnType<typeof createApp>
let owner: string, editor: string, stranger: string
const path = '/api/documents'
const header = 'X-User-Id'
const content = { type: 'doc', content: [
  { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Notes' }] },
  { type: 'bulletList', content: [{ type: 'listItem', content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'One', marks: [{ type: 'bold' }] }] },
  ] }] },
] }

beforeAll(async () => {
  const db = await prepare()
  const { api } = await import('../src/routes/documents.js')
  app = createApp(() => db.$queryRaw`SELECT 1`, api)
  const { body } = await request(app).get('/api/users').expect(200)
  expect(body).toHaveLength(3)
  owner = body[0].id
  editor = body[1].id
  stranger = body[2].id
}, 90000)
afterAll(dispose, 15000)

const create = async () => {
  const { body } = await request(app).post(path).set(header, owner).send({}).expect(201)
  expect(body).toMatchObject({ ownerId: owner, version: 1, title: 'Untitled document' })
  return path + '/' + body.id
}
const grant = (url: string, userId = editor, actor = owner) =>
  request(app).post(url + '/shares').set(header, actor).send({ userId })
const save = (url: string, actor: string, input: object) =>
  request(app).patch(url).set(header, actor).send(input)
const read = (url: string, actor = owner) => request(app).get(url).set(header, actor)

it('assigns the identity as owner and rejects forged ownership', async () => {
  await create()
  await request(app).post(path).set(header, owner).send({ ownerId: stranger }).expect(400)
})

it('persists a manual rich-text save and rename', async () => {
  const url = await create()
  await save(url, owner, { version: 1, content, title: '  Plan  ' }).expect(200)
  expect((await read(url)).body).toMatchObject({ title: 'Plan', version: 2, content, ownerId: owner })
})

it('separates shared and owned metadata and omits content', async () => {
  const url = await create()
  await grant(url).expect(201)
  const id = url.split('/').pop()
  for (const [actor, scope, visible] of [[owner,'owned',true],[editor,'owned',false],
    [editor,'shared',true],[owner,'shared',false],[stranger,'shared',false]] as const) {
    const { body } = await read(path + '?scope=' + scope, actor).expect(200)
    const entry = body.find((row: { id: string }) => row.id === id)
    expect(Boolean(entry)).toBe(visible)
    if (visible) expect(entry).not.toHaveProperty('content')
  }
})

it('conceals private documents from unrelated users', async () => {
  const url = await create()
  await read(url, stranger).expect(404)
  await save(url, stranger, { version: 1, content }).expect(404)
  await grant(url, editor, stranger).expect(404)
})

it('allows editor saves while protecting rename and all share operations', async () => {
  const url = await create()
  await grant(url).expect(201)
  await save(url, editor, { version: 1, title: 'New', content }).expect(403)
  await save(url, editor, { version: 1, content }).expect(200)
  expect((await read(url)).body).toMatchObject({ version: 2, content, ownerId: owner })
  await read(url + '/shares', editor).expect(403)
  await grant(url, stranger, editor).expect(403)
  await request(app).delete(url + '/shares/' + editor).set(header, editor).expect(403)
})

it('rejects self, missing and duplicate recipients', async () => {
  const url = await create()
  await grant(url, owner).expect(400)
  await grant(url, randomUUID()).expect(404)
  await grant(url, 'invalid').expect(400)
  await grant(url).expect(201)
  await grant(url).expect(409)
  expect((await read(url + '/shares')).body).toMatchObject([{ userId: editor }])
})

it('revokes both read and write access', async () => {
  const url = await create()
  await grant(url).expect(201)
  await read(url, editor).expect(200)
  await request(app).delete(url + '/shares/' + editor).set(header, owner).expect(204)
  await read(url, editor).expect(404)
  await save(url, editor, { version: 1, content }).expect(404)
  expect((await read(url + '/shares')).body).toEqual([])
})

it('requires a real demo identity and valid IDs and scope', async () => {
  await request(app).get(path).expect(401)
  await read(path, 'invalid').expect(401)
  await read(path, randomUUID()).expect(401)
  await read(path + '/invalid').expect(400)
  await read(path + '/%ZZ').expect(400)
  await read(path + '?scope=all').expect(400)
})

it('rejects invalid fields, content, payload size and malformed JSON', async () => {
  const url = await create()
  for (const input of [{}, { title: ' ' }, { title: 'a'.repeat(151) }, { ownerId: editor },
    { shares: [] }, { content: { type: 'doc', content: [] } },
    { content: { type: 'doc', content: [{ type: 'script' }] } }]) {
    await save(url, owner, { version: 1, ...input }).expect(400)
  }
  await save(url, owner, { content }).expect(400)
  await save(url, owner, { title: 'a'.repeat(2097152) }).expect(413)
  const bad = await request(app).post(path).set(header, owner).type('json').send('{').expect(400)
  expect(bad.body).toEqual({ code: 'INVALID_REQUEST', message: 'Check the URL and JSON syntax.' })
  await save(url, owner, { version: 1, title: 'a'.repeat(150) }).expect(200)
})

it('accepts exactly one competing save and rejects stale retries', async () => {
  const url = await create()
  await grant(url).expect(201)
  const results = await Promise.all([save(url, owner, { version: 1, title: 'A' }),
    save(url, editor, { version: 1, content })])
  expect(results.map(r => r.status).sort()).toEqual([200,409])
  await save(url, owner, { version: 1, title: 'stale' }).expect(409)
  expect((await read(url)).body).toEqual(results.find(r => r.status === 200)?.body)
})


it('accepts initial content but rejects excessive complexity and unsupported marks', async () => {
  const post = (value: unknown) => request(app).post(path).set(header, owner).send({ content: value })
  const result = await post(content).expect(201)
  expect(result.body.content).toEqual(content)
  await post({ type: 'doc', content: Array(31000).fill(null) }).expect(400)
  await post({ type: 'doc', content: [{ type: 'paragraph', content: [
    { type: 'text', text: 'bad', marks: [{ type: 'link' }] },
  ] }] }).expect(400)
})
