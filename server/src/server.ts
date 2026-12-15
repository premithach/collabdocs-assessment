import 'dotenv/config'
import { api } from './routes/documents.js'
import { createApp } from './app.js'
import { prisma } from './lib/prisma.js'

const port = Number(process.env.PORT ?? 3000)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT')


const app = createApp(() => prisma.$queryRaw`SELECT 1`, api)
const server = app.listen(port, '0.0.0.0', () => console.log('CollabDocs listening on port', port))

const shutdown = () => server.close(() => void prisma.$disconnect())
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
