import 'dotenv/config'
import { prisma } from '../src/lib/prisma.js'

const users = [
  { name: 'Alex Morgan', email: 'alex@example.test' },
  { name: 'Priya Shah', email: 'priya@example.test' },
  { name: 'Sam Rivera', email: 'sam@example.test' },
]

const seed = async () => {
  await prisma.$transaction(users.map(user => prisma.user.upsert({
    where: { email: user.email },
    update: { name: user.name },
    create: user,
  })))
  console.log('Seeded three demo identities.')
}

seed().catch(() => {
  console.error('Seed failed. Check DATABASE_URL and database migrations.')
  process.exitCode = 1
}).finally(() => prisma.$disconnect())
