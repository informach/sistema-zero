import { z } from 'zod'

export const FAMILY_PAUSE_RETURN_PATH = '/funnel/internal/family-orders/paid-base-presence'
export const FAMILY_PAUSE_FUNDING_PATH = '/payments/internal/family-funding-facts'
export const FAMILY_PAUSE_WINDOW_MS = 2_000
export const FAMILY_PAUSE_BODY_LIMIT = 65_536
export const FAMILY_ORDER_FAMILY_ID_KEY = 'familyId'

const id = z.uuid().transform((value) => value.toLowerCase())
const instant = z.iso.datetime({ offset: true })
const financialConsumer = z
  .string()
  .min(1)
  .max(200)
  .refine((value) => value.trim() === value)
const leaseInstant = z.iso.datetime().refine((value) => new Date(value).toISOString() === value)
const period = z
  .strictObject({ startsAt: instant, endsAt: instant })
  .refine((value) => Date.parse(value.startsAt) < Date.parse(value.endsAt))
const paymentTarget = z.strictObject({
  kind: z.literal('payment'),
  paymentId: id,
  orderId: id,
  chargeId: id,
  subscriptionId: id.nullable(),
})
const creditTarget = z.strictObject({
  kind: z.literal('credit'),
  sourcePaymentId: id,
  claimId: id,
  orderId: id,
  amountCents: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
})
const subscriptionTarget = z.strictObject({
  kind: z.literal('subscription'),
  subscriptionId: id,
  orderId: id,
  chargeId: id,
})
export const FamilyPauseFundingTargetSchema = z.discriminatedUnion('kind', [
  paymentTarget,
  creditTarget,
  subscriptionTarget,
])
export const FamilyPauseFundingRequestSchema = z
  .strictObject({
    purpose: z.literal('family_pause_funding_v1'),
    operationId: id,
    consumerId: financialConsumer,
    familyId: id,
    targets: z.array(FamilyPauseFundingTargetSchema).min(1).max(50),
  })
  .refine(
    (request) =>
      new Set(request.targets.map((target) => JSON.stringify(target))).size ===
      request.targets.length,
  )

export const FamilyPauseFundingFactSchema = z
  .strictObject({
    target: FamilyPauseFundingTargetSchema,
    resolution: z.enum(['found', 'absent', 'unqualified']),
    paymentStatus: z
      .enum(['PENDING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELED', 'REFUNDED'])
      .nullable(),
    paymentAmountCents: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).nullable(),
    refundState: z.enum(['EXECUTING', 'UNKNOWN', 'PENDING', 'SUCCEEDED', 'REJECTED']).nullable(),
    paidAt: instant.nullable(),
    period: period.nullable(),
    creditState: z.enum(['RESERVED', 'EXECUTING', 'APPLIED', 'RELEASED']).nullable(),
    creditAppliedAt: instant.nullable(),
    subscriptionStatus: z.enum(['PENDING', 'ACTIVE', 'CANCELED', 'EXPIRED']).nullable(),
  })
  .refine((fact) => {
    if (fact.resolution !== 'found')
      return (
        fact.paymentStatus === null &&
        fact.paymentAmountCents === null &&
        fact.refundState === null &&
        fact.paidAt === null &&
        fact.period === null &&
        fact.creditState === null &&
        fact.creditAppliedAt === null &&
        fact.subscriptionStatus === null
      )
    if (fact.target.kind === 'subscription')
      return (
        fact.subscriptionStatus !== null &&
        fact.paymentStatus === null &&
        fact.paymentAmountCents === null &&
        fact.refundState === null &&
        fact.paidAt === null &&
        fact.period === null &&
        fact.creditState === null &&
        fact.creditAppliedAt === null
      )
    return (
      fact.paymentStatus !== null &&
      fact.paymentAmountCents !== null &&
      fact.subscriptionStatus === null &&
      (fact.target.kind === 'credit' ? fact.creditState !== null : fact.creditState === null) &&
      (fact.creditState === 'APPLIED'
        ? fact.creditAppliedAt !== null
        : fact.creditAppliedAt === null) &&
      (fact.refundState !== 'SUCCEEDED' || fact.paymentStatus === 'REFUNDED')
    )
  })
export const FamilyPauseFundingResponseSchema = z
  .strictObject({
    request: FamilyPauseFundingRequestSchema,
    facts: z.array(FamilyPauseFundingFactSchema).min(1).max(50),
    checkedAt: leaseInstant,
    validUntil: leaseInstant,
  })
  .refine(
    (response) =>
      response.facts.length === response.request.targets.length &&
      response.facts.every(
        (fact, index) =>
          JSON.stringify(fact.target) === JSON.stringify(response.request.targets[index]),
      ) &&
      Date.parse(response.checkedAt) < Date.parse(response.validUntil) &&
      Date.parse(response.validUntil) - Date.parse(response.checkedAt) <= FAMILY_PAUSE_WINDOW_MS,
  )

export const FamilyPauseReturnRequestSchema = z.strictObject({
  purpose: z.literal('family_pause_return_v1'),
  operationId: id,
  consumerId: financialConsumer,
  familyId: id,
  sourceOrderId: id,
  sourceSubscriptionId: id,
})
export const FamilyPauseReturnResponseSchema = z
  .strictObject({
    request: FamilyPauseReturnRequestSchema,
    complete: z.literal(true),
    hasFundedBase: z.boolean(),
    checkedAt: leaseInstant,
    validUntil: leaseInstant,
  })
  .refine(
    (response) =>
      Date.parse(response.checkedAt) < Date.parse(response.validUntil) &&
      Date.parse(response.validUntil) - Date.parse(response.checkedAt) <= FAMILY_PAUSE_WINDOW_MS,
  )

export type FamilyPauseFundingTarget = z.infer<typeof FamilyPauseFundingTargetSchema>
export type FamilyPauseFundingRequest = z.infer<typeof FamilyPauseFundingRequestSchema>
export type FamilyPauseFundingFact = z.infer<typeof FamilyPauseFundingFactSchema>
export type FamilyPauseFundingResponse = z.infer<typeof FamilyPauseFundingResponseSchema>
export type FamilyPauseReturnRequest = z.infer<typeof FamilyPauseReturnRequestSchema>
export type FamilyPauseReturnResponse = z.infer<typeof FamilyPauseReturnResponseSchema>
