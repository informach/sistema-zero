import { FinancialSourceReferenceSchema } from '@sistemazero/core/commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { FINANCIAL_NOTIFICATION_REASONS } from '../ports/financial-source-notification-queue.port'

// Recovery + pre-Auth qualification + post-Auth observation: 3 * 12s; Auth: 5s;
// original financial proof/commit: <=15s. Leave scheduling/acknowledgement margin.
export const FINANCIAL_NOTIFICATION_LEASE_MS = 75_000
export const FINANCIAL_NOTIFICATION_WORK_TIMEOUT_MS = 65_000
export const FINANCIAL_NOTIFICATION_BATCH_LIMIT = 4
export const FINANCIAL_NOTIFICATION_ATTEMPT_LIMIT = 2147483647

const reference = FinancialSourceReferenceSchema.refine((value) =>
  /^[\x21-\x7e]{1,1024}$/.test(value.consumerId),
)
export const FinancialNotificationReferenceSchema = reference
export const FinancialNotificationWorkSchema = z
  .strictObject({
    expectedConsumerId: z
      .string()
      .min(1)
      .max(1024)
      .regex(/^[\x21-\x7e]+$/),
    reference,
    token: IdentityUuidSchema,
    attempt: z.number().int().positive().max(FINANCIAL_NOTIFICATION_ATTEMPT_LIMIT),
    leaseUntil: z.iso
      .datetime({ offset: true })
      .transform((value) => new Date(value).toISOString()),
  })
  .refine((work) => work.expectedConsumerId === work.reference.consumerId)
export const FinancialNotificationFinishSchema = z.discriminatedUnion('status', [
  z.strictObject({
    status: z.literal('completed'),
    outcome: z.enum(['applied', 'refreshed', 'obsolete', 'account-deleted']),
    observedSourceVersion: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  }),
  z.strictObject({
    status: z.enum(['retry', 'review']),
    reason: z.enum(FINANCIAL_NOTIFICATION_REASONS),
  }),
])
export const FinancialNotificationClaimLimitSchema = z
  .number()
  .int()
  .positive()
  .max(FINANCIAL_NOTIFICATION_BATCH_LIMIT)

export function financialNotificationRetryMs(attempt: number): number {
  const value = z.number().int().positive().max(FINANCIAL_NOTIFICATION_ATTEMPT_LIMIT).parse(attempt)
  return Math.min(15 * 60_000, 1000 * 2 ** Math.min(value - 1, 10))
}
