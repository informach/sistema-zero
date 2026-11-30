import { z } from 'zod'

export const PurchasedAccessPolicySchema = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('lifetime'), durationValue: z.null(), durationUnit: z.null() }),
  z.strictObject({
    mode: z.literal('fixed'),
    durationValue: z.number().int().positive().max(2000000000),
    durationUnit: z.enum(['days', 'months']),
  }),
  z.strictObject({
    mode: z.literal('billing_cycle'),
    durationValue: z.null(),
    durationUnit: z.null(),
  }),
])
export type PurchasedAccessPolicy = z.infer<typeof PurchasedAccessPolicySchema>
