import 'dotenv/config'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { vi } from 'vitest'

const name = 'collabdocs_test_' + randomUUID().replaceAll('-', '')
let admin: PrismaClient | undefined
let created = false
let database: PrismaClient | undefined

export const prepare = async () => {
  const url = new URL(process.env.TEST_ADMIN_URL ?? 'file:///missing')
  if (url.protocol !== 'postgresql:' || !['localhost', '127.0.0.1'].includes(url.hostname)
    || url.pathname !== '/postgres' || url.search || url.hash) {
    throw new Error('Set TEST_ADMIN_URL to a local PostgreSQL maintenance database ending in /postgres.')
  }
  admin = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.href }) })
  // Only the generated identifier enters SQL. Never reuse a pre-existing database.
  await admin.$executeRawUnsafe('CREATE DATABASE ' + name)
  created = true
  url.pathname = '/' + name
  vi.stubEnv('DATABASE_URL', url.href)
  vi.stubEnv('DATABASE_URL_UNPOOLED', url.href)
  const cli = (...args: string[]) => execFileSync(process.execPath,
    ['node_modules/prisma/build/index.js', ...args], { env: { ...process.env, DATABASE_URL: url.href, DATABASE_URL_UNPOOLED: url.href } })
  cli('migrate', 'deploy')
  cli('db', 'seed')
  database = (await import('../src/lib/prisma.js')).prisma
  const [row] = await database.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`
  if (row?.name !== name) throw new Error('Unexpected integration database')
  return database
}

export const dispose = async () => {
  try {
    await database?.$disconnect()
    if (created) await admin?.$executeRawUnsafe('DROP DATABASE ' + name)
  } finally {
    await admin?.$disconnect()
    vi.unstubAllEnvs()
  }
}
