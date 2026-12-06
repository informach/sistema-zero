import { z } from 'zod'

export const FAMILY_CASH_ALLOCATION_KEY = 'familyCashAllocationV1'
export const PARTIAL_REFUND_UPDATED_EVENT = 'payment.partial_refund_updated'
export const REFERRAL_BONUS_FACTS_PATH = '/payments/internal/referral-bonus-facts'
const id = z.uuid().transform((value) => value.toLowerCase())
const cents = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)
export const FamilyCashAllocationSchema = z
  .strictObject({
    version: z.literal(1),
    familyId: id,
    orderId: id,
    chargeId: id,
    chargeKind: z.literal('one_time'),
    components: z
      .array(
        z.strictObject({
          componentId: id,
          offerId: id,
          role: z.enum(['base', 'extra', 'other']),
          cashCents: cents.refine((value) => value > 0),
        }),
      )
      .min(1)
      .max(20),
  })
  .refine((value) => {
    const ids = value.components.map((item) => item.componentId)
    return (
      new Set(ids).size === ids.length &&
      ids.join() === [...ids].sort().join() &&
      value.components.filter((item) => item.role === 'base').length <= 1 &&
      Number.isSafeInteger(value.components.reduce((sum, item) => sum + item.cashCents, 0))
    )
  })
export type FamilyCashAllocation = z.infer<typeof FamilyCashAllocationSchema>

/** Normalização única, portátil; o SHA256 é calculado pelos adapters de servidor. */
export function familyCashAllocationCanonical(value: unknown): string {
  return JSON.stringify(FamilyCashAllocationSchema.parse(value))
}
export function readFamilyCashAllocation(
  metadata: Readonly<Record<string, unknown>>,
): FamilyCashAllocation | null {
  const raw = metadata[FAMILY_CASH_ALLOCATION_KEY]
  if (raw === undefined) return null
  if (typeof raw !== 'string') throw new Error('Alocação financeira inválida.')
  const allocation = FamilyCashAllocationSchema.parse(JSON.parse(raw))
  if (raw !== JSON.stringify(allocation)) throw new Error('Alocação financeira não canônica.')
  return allocation
}

export const FamilyRefundScopeSchema = z.strictObject({
  kind: z.literal('family_component_v1'),
  familyId: id,
  orderId: id,
  componentId: id,
})
export type FamilyRefundScope = z.infer<typeof FamilyRefundScopeSchema>
export const FamilyRefundAttributionSchema = z.discriminatedUnion('qualification', [
  FamilyRefundScopeSchema.extend({
    qualification: z.literal('qualified'),
    chargeId: id,
    allocationHash: z.string().regex(/^[0-9a-f]{64}$/),
  }),
  FamilyRefundScopeSchema.extend({ qualification: z.literal('legacy_unqualified') }),
])
export type FamilyRefundAttribution = z.infer<typeof FamilyRefundAttributionSchema>

const instant = z.iso.datetime({ offset: true })
const leaseInstant = z.iso.datetime().refine((value) => new Date(value).toISOString() === value)
export const ReferralBonusFactsRequestSchema = z
  .strictObject({
    purpose: z.literal('referral_bonus_adjustment_facts_v1'),
    operationId: id,
    paymentIds: z.array(id).min(1).max(50),
  })
  .refine((value) => new Set(value.paymentIds).size === value.paymentIds.length)
export const ReferralBonusPaymentFactSchema = z
  .strictObject({
    paymentId: id,
    resolution: z.enum(['found', 'absent']),
    consumerId: z.string().min(1).max(200).nullable(),
    version: z.number().int().min(0).nullable(),
    status: z.enum(['PENDING', 'PAID', 'FAILED', 'EXPIRED', 'CANCELED', 'REFUNDED']).nullable(),
    amountCents: z
      .string()
      .regex(/^[1-9]\d*$/)
      .nullable(),
    fullRefundState: z
      .enum(['EXECUTING', 'UNKNOWN', 'PENDING', 'SUCCEEDED', 'REJECTED'])
      .nullable(),
    allocation: FamilyCashAllocationSchema.nullable(),
    bonusBasisState: z.enum(['none', 'qualified', 'unqualified']),
    bonusBasis: z
      .strictObject({
        offerId: id,
        listPriceCents: cents.refine((value) => value > 0),
        eligiblePaidCents: cents,
        cycleMonths: z.union([z.literal(1), z.literal(12)]),
      })
      .refine((value) => value.eligiblePaidCents <= value.listPriceCents)
      .nullable(),
    partialRefunds: z
      .array(
        z.strictObject({
          id,
          amountCents: z.string().regex(/^[1-9]\d*$/),
          state: z.enum(['EXECUTING', 'UNKNOWN', 'PENDING', 'SUCCEEDED', 'REJECTED']),
          completedAt: instant.nullable(),
          attribution: FamilyRefundAttributionSchema.nullable(),
        }),
      )
      .max(20),
  })
  .refine((value) =>
    value.resolution === 'found'
      ? value.consumerId !== null &&
        value.version !== null &&
        value.status !== null &&
        value.amountCents !== null
      : value.consumerId === null &&
        value.version === null &&
        value.status === null &&
        value.amountCents === null &&
        value.fullRefundState === null &&
        value.bonusBasisState === 'none' &&
        value.allocation === null &&
        value.bonusBasis === null &&
        value.partialRefunds.length === 0,
  )
  .refine(
    (value) =>
      (value.bonusBasisState === 'qualified') === (value.bonusBasis !== null) &&
      (value.fullRefundState !== 'SUCCEEDED' || value.status === 'REFUNDED') &&
      new Set(value.partialRefunds.map((item) => item.id)).size === value.partialRefunds.length &&
      value.partialRefunds.every(
        (item) => ['SUCCEEDED', 'REJECTED'].includes(item.state) === (item.completedAt !== null),
      ),
  )
export const ReferralBonusFactsResponseSchema = z
  .strictObject({
    request: ReferralBonusFactsRequestSchema,
    complete: z.literal(true),
    facts: z.array(ReferralBonusPaymentFactSchema).min(1).max(50),
    factsSha256: z.string().regex(/^[0-9a-f]{64}$/),
    checkedAt: leaseInstant,
    validUntil: leaseInstant,
  })
  .refine(
    (value) =>
      value.facts.length === value.request.paymentIds.length &&
      value.facts.every((fact, index) => fact.paymentId === value.request.paymentIds[index]) &&
      Date.parse(value.validUntil) > Date.parse(value.checkedAt) &&
      Date.parse(value.validUntil) - Date.parse(value.checkedAt) <= 2000,
  )
export type ReferralBonusFactsRequest = z.infer<typeof ReferralBonusFactsRequestSchema>
export type ReferralBonusFactsResponse = z.infer<typeof ReferralBonusFactsResponseSchema>
export type ReferralBonusPaymentFact = z.infer<typeof ReferralBonusPaymentFactSchema>
export function referralBonusFactsCanonical(facts: unknown): string {
  return JSON.stringify(z.array(ReferralBonusPaymentFactSchema).min(1).max(50).parse(facts))
}
