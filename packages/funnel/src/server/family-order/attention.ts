import { z } from 'zod'

/** A posição conserva a precisão SQL, inclusive quando o pedido anterior saiu da fila. */
export const AttentionCursorSchema = z.strictObject({
  createdAt: z.iso.datetime().regex(/^(?!0000-)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/),
  orderId: z.uuid(),
})
export type AttentionCursor = z.infer<typeof AttentionCursorSchema>
export const AttentionInputSchema = z.strictObject({
  limit: z.number().int().min(1).max(100).default(100),
  after: AttentionCursorSchema.optional(),
})
export type AttentionInput = z.infer<typeof AttentionInputSchema>
export type AttentionPage<T> = Readonly<{ orders: T[]; nextCursor: AttentionCursor | null }>
