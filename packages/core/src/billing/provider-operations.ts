import { z } from 'zod'

export const NOTIFICATION_REASONS = [
  'SOURCE_MISSING',
  'CREATION_NOT_STARTED',
  'SOURCE_CHANGED',
  'PROVIDER_MISMATCH',
  'SOURCE_READ_EXPIRED',
  'PROVIDER_EVIDENCE_INVALID',
  'REFERENCE_CONFLICT',
  'SOURCE_NOT_READY',
  'EVENT_BUSY',
  'LOCAL_FAILURE',
  'PROVIDER_UNAVAILABLE',
  'SUBSCRIPTION_HANDLER_UNAVAILABLE',
  'AMOUNT_MISMATCH',
  'REFUND_REQUIRES_REVIEW',
  'TOO_MANY_ENTRIES',
] as const
export type NotificationReason = (typeof NOTIFICATION_REASONS)[number]

function validGeneration(value: string, allowZero = false): boolean {
  return (
    (allowZero ? /^(0|[1-9][0-9]{0,18})$/ : /^[1-9][0-9]{0,18}$/).test(value) &&
    BigInt(value) <= 9223372036854775807n
  )
}
const generation = z.string().refine((value) => validGeneration(value))
const completedGeneration = z.string().refine((value) => validGeneration(value, true))
const instant = z.iso.datetime({ precision: 3 })
const identifier = z.string().min(1).max(256)

export const ProviderOperationsQuerySchema = z.strictObject({
  kind: z.enum(['CREATION', 'NOTIFICATION']),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
})
export type ProviderOperationsQuery = z.infer<typeof ProviderOperationsQuerySchema>

const creation = z.strictObject({
  kind: z.enum(['PAYMENT', 'SUBSCRIPTION']),
  id: z.uuid(),
  consumerId: identifier,
  provider: identifier,
  state: z.enum(['EXECUTING', 'UNKNOWN']),
  executionId: z.uuid(),
  startedAt: instant,
  lastReadAttemptAt: instant.nullable(),
  externalId: identifier.nullable(),
})
const notification = z
  .strictObject({
    kind: z.literal('NOTIFICATION'),
    id: z.uuid(),
    provider: identifier,
    state: z.enum(['PENDING', 'PROCESSING', 'REVIEW']),
    requestedVersion: generation,
    completedVersion: completedGeneration,
    attempts: z.number().int().min(0).max(2147483647),
    lastReason: z.enum(NOTIFICATION_REASONS).nullable(),
    lastReceivedAt: instant,
    lastAttemptAt: instant.nullable(),
    lastFinishedAt: instant.nullable(),
    nextAttemptAt: instant.nullable(),
    leaseUntil: instant.nullable(),
  })
  .refine(
    (value) =>
      validGeneration(value.completedVersion, true) &&
      validGeneration(value.requestedVersion) &&
      BigInt(value.completedVersion) < BigInt(value.requestedVersion),
  )

export const ProviderOperationsItemSchema = z.union([creation, notification])
export type ProviderCreationReviewItem = z.infer<typeof creation>
export type ProviderNotificationReviewItem = z.infer<typeof notification>
export type ProviderOperationsItem = z.infer<typeof ProviderOperationsItemSchema>
export const ProviderOperationsPageSchema = z
  .strictObject({
    items: z.array(ProviderOperationsItemSchema).max(100),
    total: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    limit: z.number().int().min(1).max(100),
    offset: z.number().int().min(0).max(100_000),
  })
  .refine((value) => value.items.length <= value.limit && value.items.length <= value.total)
export type ProviderOperationsPage = z.infer<typeof ProviderOperationsPageSchema>

export const ProviderNotificationRecheckSchema = z.strictObject({
  expectedVersion: generation.refine(
    (value) => validGeneration(value) && BigInt(value) < 9223372036854775807n,
  ),
  requestId: z.uuid(),
})
export type ProviderNotificationRecheck = z.infer<typeof ProviderNotificationRecheckSchema>
export const ProviderNotificationRecheckReceiptSchema = z.strictObject({
  receiptId: z.uuid(),
  requestedVersion: generation,
})
export type ProviderNotificationRecheckReceipt = z.infer<
  typeof ProviderNotificationRecheckReceiptSchema
>
