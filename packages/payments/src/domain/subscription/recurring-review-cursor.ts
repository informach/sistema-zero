import { z } from 'zod'
import { ValidationError } from '../shared/errors'

const shape = z.strictObject({
  version: z.literal(1),
  createdAt: z.iso.datetime({ precision: 6 }),
  id: z.uuid(),
})
export type RecurringReviewCursor = z.infer<typeof shape>
export function encodeRecurringReviewCursor(input: RecurringReviewCursor): string {
  return Buffer.from(JSON.stringify(shape.parse(input))).toString('base64url')
}
export function decodeRecurringReviewCursor(raw: string | undefined): RecurringReviewCursor | null {
  if (raw === undefined) return null
  try {
    if (raw.length > 256 || Buffer.from(raw, 'base64url').toString('base64url') !== raw)
      throw new Error('Non canonical cursor')
    return shape.parse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')))
  } catch {
    throw new ValidationError('Cursor de revisão inválido.')
  }
}
