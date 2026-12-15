import { z } from 'zod'

export const id = z.uuid().toLowerCase()
export const listing = z.strictObject({ scope: z.enum(['owned', 'shared']) })
export const recipient = z.strictObject({ userId: id })

const title = z.string().trim().min(1).max(150).regex(/^[^\u0000-\u001f]+$/)
const mark = z.strictObject({ type: z.enum(['bold', 'italic', 'underline']) })
const text = z.strictObject({
  type: z.literal('text'),
  text: z.string().min(1).refine(value => !value.includes('\0') && !/\p{Surrogate}/u.test(value)),
  marks: z.array(mark).max(3).refine(m => new Set(m.map(x => x.type)).size === m.length).optional(),
})
const inline = z.array(z.union([text, z.strictObject({ type: z.literal('hardBreak') })])).optional()
const paragraph = z.strictObject({ type: z.literal('paragraph'), content: inline })
const heading = z.strictObject({
  type: z.literal('heading'),
  attrs: z.strictObject({ level: z.int().min(1).max(6) }),
  content: inline,
})

// Bound nested lists before descending into child blocks.
const list = (depth: number): z.ZodType<import('@prisma/client').Prisma.InputJsonObject> => {
  const child = depth > 1 ? z.union([paragraph, heading, list(depth - 1)]) : z.union([paragraph, heading])
  const items = z.array(z.strictObject({
    type: z.literal('listItem'),
    content: z.tuple([paragraph], child),
  })).min(1)
  return z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('bulletList'), content: items }),
    z.strictObject({
      type: z.literal('orderedList'), content: items,
      attrs: z.strictObject({
        start: z.int().positive().optional(),
        type: z.enum(['1', 'a', 'A', 'i', 'I']).nullable().optional(),
      }).optional(),
    }),
  ])
}

// Bound validation work even when a small JSON body contains many invalid nodes.
const withinBudget = (value: unknown) => {
  let remaining = 30000
  const visit = (node: unknown, depth: number): boolean => {
    if (--remaining < 0 || depth > 40) return false
    if (Array.isArray(node)) return node.every(item => visit(item, depth + 1))
    if (node && typeof node === 'object') {
      return Object.values(node).every(item => visit(item, depth + 1))
    }
    return true
  }
  return visit(value, 0)
}
const content = z.unknown().refine(withinBudget).pipe(z.strictObject({
  type: z.literal('doc'),
  content: z.array(z.union([paragraph, heading, list(6)])).min(1),
}))
const fields = { title: title.refine(s => !/\p{Surrogate}/u.test(s)).optional(), content: content.optional() }
export const createInput = z.strictObject(fields)
export const saveInput = z.strictObject({
  ...fields, version: z.int().positive().max(2147483646),
}).refine(value => value.title !== undefined || value.content !== undefined)

export type CreateInput = z.infer<typeof createInput>
export type SaveInput = z.infer<typeof saveInput>
