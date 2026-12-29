import { createHash } from 'node:crypto'
import {
  familyCashAllocationCanonical,
  type ReferralBonusPaymentFact,
  ReferralBonusPaymentFactSchema,
} from '@sistemazero/core/commerce/family-refund-attribution'
import type { BonusReconciliationView } from '@sistemazero/core/referrals/bonus-reconciliation'
import { z } from 'zod'

export const BonusBasisContextSchema = z.strictObject({
  consumerId: z.string().min(1),
  paymentId: z.string().min(1),
  allocationHash: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .nullable(),
  baseComponentId: z.uuid().nullable(),
  eligibleCashCents: z.string().regex(/^\d+$/).nullable(),
  basisOfferId: z.uuid().nullable(),
})
export type BonusBasisContext = z.infer<typeof BonusBasisContextSchema>
const money = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const baseAction = {
  operationId: z.uuid(),
  actorId: z.uuid(),
  reference: z.string().min(3).max(300),
}
export const BonusLedgerDataSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('source'),
    fact: ReferralBonusPaymentFactSchema,
    hash: z.string().regex(/^[a-f0-9]{64}$/),
    checkedAt: z.iso.datetime(),
  }),
  z.strictObject({
    kind: z.literal('refund'),
    refundId: z.string(),
    hash: z.string(),
    consumerId: z.string(),
  }),
  z.strictObject({
    kind: z.literal('payment'),
    ...baseAction,
    expectedBonusCents: money.positive(),
    expectedLedgerVersion: z.string(),
  }),
  z.strictObject({
    kind: z.literal('settlement'),
    ...baseAction,
    amountCents: money.positive(),
    expectedLedgerVersion: z.string(),
  }),
  z.strictObject({
    kind: z.literal('legacy_review'),
    ...baseAction,
    refundIds: z.array(z.uuid()).min(1).max(20),
    agreedNetBonusCents: money,
    expectedLedgerVersion: z.string(),
  }),
])
export type BonusLedgerData = z.infer<typeof BonusLedgerDataSchema>
export interface BonusLedgerEntry {
  sequence: string
  key: string
  data: BonusLedgerData
  createdAt: Date
}
export class BonusConflictError extends Error {
  constructor() {
    super('O bônus mudou. Releia a conciliação antes de confirmar.')
  }
}
export class BonusUnavailableError extends Error {
  constructor() {
    super('Conferência financeira indisponível. Nenhum pagamento foi confirmado.')
  }
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value !== null && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b, 'en'))
        .map(([key, item]) => [key, canonical(item)]),
    )
  return value
}
export const bonusHash = (value: unknown) =>
  createHash('sha256')
    .update(JSON.stringify(canonical(value)))
    .digest('hex')
export const bonusAllocationHash = (value: unknown) =>
  createHash('sha256').update(familyCashAllocationCanonical(value)).digest('hex')

export function basisContext(fact: ReferralBonusPaymentFact): BonusBasisContext | null {
  if (fact.resolution !== 'found' || !fact.consumerId) return null
  const base = fact.allocation?.components.find((c) => c.role === 'base')
  return {
    consumerId: fact.consumerId,
    paymentId: fact.paymentId,
    allocationHash: fact.allocation ? bonusAllocationHash(fact.allocation) : null,
    baseComponentId: base?.componentId ?? null,
    eligibleCashCents: fact.bonusBasis?.eligiblePaidCents.toString() ?? null,
    basisOfferId: fact.bonusBasis?.offerId ?? null,
  }
}

export function bonusView(input: {
  bonusCents: number
  status: string
  paidBonusCents: number | null
  context: BonusBasisContext | null
  entries: readonly BonusLedgerEntry[]
}): BonusReconciliationView {
  const { entries, bonusCents: b0, context } = input
  const last = entries.findLast((e) => e.data.kind === 'source')
  const source = last?.data.kind === 'source' ? last.data : null
  const paid = input.paidBonusCents ?? (input.status === 'paid' ? b0 : null)
  const settled = entries.reduce(
    (n, e) => n + (e.data.kind === 'settlement' ? e.data.amountCents : 0),
    0,
  )
  let state: BonusReconciliationView['reviewState'] = source ? 'needs_review' : 'unverified'
  let net: number | null = null
  const fact = source?.fact
  if (
    fact?.resolution === 'found' &&
    context &&
    bonusHash(context) === bonusHash(basisContext(fact))
  ) {
    if (fact.status === 'REFUNDED') {
      net = 0
      state = 'ready'
    } else if (fact.status === 'PAID' && fact.bonusBasisState !== 'unqualified') {
      let returned = 0n
      let pending = fact.fullRefundState !== null && fact.fullRefundState !== 'REJECTED'
      const unknown: string[] = []
      let invalid = false
      for (const refund of fact.partialRefunds) {
        if (refund.state === 'REJECTED') continue
        const attr = refund.attribution
        const component =
          attr?.qualification === 'qualified' && fact.allocation
            ? fact.allocation.components.find((c) => c.componentId === attr.componentId)
            : null
        const qualified =
          attr?.qualification === 'qualified' &&
          component &&
          attr.allocationHash === context.allocationHash &&
          attr.orderId === fact.allocation?.orderId &&
          attr.familyId === fact.allocation.familyId &&
          attr.chargeId === fact.allocation.chargeId
        if (qualified && component.role !== 'base') continue
        if (refund.state !== 'SUCCEEDED') {
          pending = true
          continue
        }
        if (!qualified) unknown.push(refund.id)
        else returned += BigInt(refund.amountCents)
      }
      const eligible = context.eligibleCashCents === null ? null : BigInt(context.eligibleCashCents)
      if (returned > 0n && (eligible === null || returned > eligible)) invalid = true
      if (context.baseComponentId) {
        const base = fact.allocation?.components.find(
          (c) => c.componentId === context.baseComponentId,
        )
        if (!base || BigInt(base.cashCents) !== eligible || base.offerId !== context.basisOfferId)
          invalid = true
      }
      if (pending) state = 'pending'
      else if (!invalid) {
        if (unknown.length) {
          const review = entries.findLast(
            (entry) =>
              entry.data.kind === 'legacy_review' &&
              JSON.stringify([...entry.data.refundIds].sort()) ===
                JSON.stringify([...unknown].sort()),
          )
          if (
            review?.data.kind === 'legacy_review' &&
            review.data.agreedNetBonusCents <= b0 &&
            review.data.agreedNetBonusCents <=
              (eligible && eligible > 0n
                ? Number((BigInt(b0) * (eligible - returned)) / eligible)
                : b0)
          ) {
            net = review.data.agreedNetBonusCents
            state = 'ready'
          }
        } else if (returned === 0n) {
          net = b0
          state = 'ready'
        } else if (eligible && eligible > 0n) {
          net = Number((BigInt(b0) * (eligible - returned)) / eligible)
          state = 'ready'
        }
      }
    }
  }
  return {
    originalBonusCents: b0,
    effectiveBonusCents: net,
    paidBonusCents: paid,
    contractualOutstandingCents: net === null ? null : Math.max(0, (paid ?? 0) - net - settled),
    settledCents: settled,
    reviewState: state,
    paidAmountKind:
      paid === null ? 'none' : input.paidBonusCents === null ? 'legacy_marker' : 'recorded',
    ledgerVersion: entries.at(-1)?.sequence ?? '0',
    asOf: source?.checkedAt ?? null,
  }
}
