import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

const connectionString = process.env.DATABASE_URL
if (!connectionString || !URL.canParse(connectionString) || !/^postgres(ql)?:\/\//.test(connectionString)) {
  throw new Error('Set DATABASE_URL to a PostgreSQL connection string')
}

// Keep hostname and certificate checks explicit for Neon across pg upgrades.
const url = new URL(connectionString)
if (url.hostname.endsWith('.neon.tech')) url.searchParams.set('sslmode', 'verify-full')
const adapter = new PrismaPg({
  connectionString: url.href,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 60000,
  statement_timeout: 3000,
})
export const prisma = new PrismaClient({ adapter })
