import { z } from 'zod'
import { readBillingPeriod } from '../billing'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import { IdentityUuidSchema } from '../identity'
import { MULTIPLAYER_LIMITS_V1 } from '../multiplayer/limits'
import { ProviderFinancialReviewSchema } from './provider-financial-review'
import { PurchaseContractReferenceSchema } from './purchase-contract-reference'

export const FINANCIAL_SOURCE_CAPTURE_LIMIT = 4096
export const FINANCIAL_SOURCE_MAX_BYTES = 2 * 1024 * 1024
export const FINANCIAL_SOURCE_CHANGED_EVENT = 'entitlement_source.changed'
export const FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES = 8192
export const FINANCIAL_SOURCE_NOTIFICATION_TIMEOUT_MS = 5000
export const FINANCIAL_SOURCE_UNAVAILABLE_REASONS = [
  'PROVIDER_REVIEW_HISTORY_LIMIT',
  'CAPTURE_LIMIT',
  'SOURCE_BYTES_LIMIT',
] as const
export type FinancialSourceUnavailableReason = (typeof FINANCIAL_SOURCE_UNAVAILABLE_REASONS)[number]
/** Attested only by the verified Payments/Gateway boundary; never a caller-selected identity. */
export const PAYMENTS_SOURCE_CONSUMER_HEADER = 'x-payments-source-consumer-id'
const version = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
const instant = z.iso
  .datetime({ offset: true })
  .refine((value) => {
    const date = new Date(value)
    return (
      Number.isFinite(date.getTime()) &&
      date.getUTCFullYear() >= 100 &&
      date.getUTCFullYear() <= 9999
    )
  })
  .transform((value) => new Date(value).toISOString())
const source = z.strictObject({ kind: z.enum(['payment', 'subscription']), id: IdentityUuidSchema })
const billingPeriod = z.unknown().transform((value, ctx) => {
  if (value === null) return null
  try {
    return readBillingPeriod(value)
  } catch {
    ctx.addIssue({ code: 'custom', message: 'Período financeiro inválido.' })
    return z.NEVER
  }
})

/** Recorded money/ledger facts. This internal boundary deliberately does not invent an Auth owner. */
export const FinancialSourceFactsSchema = z
  .strictObject({
    source,
    consumerId: z.string().min(1).max(1024),
    status: z.enum(['PENDING', 'ACTIVE', 'PAID', 'FAILED', 'CANCELED', 'EXPIRED', 'REFUNDED']),
    billingIntervalMonths: z.number().int().positive().max(2147483647).nullable(),
    renewalStoppedAt: instant.nullable(),
    purchaseContract: PurchaseContractReferenceSchema.nullable(),
    /** Exact owned initial local child from native creation. Absence preserves historical hashes. */
    initialPaymentId: IdentityUuidSchema.optional(),
    /** An unavailable set is not an authoritative empty set. No default preserves historical hashes. */
    unavailable: z.enum(FINANCIAL_SOURCE_UNAVAILABLE_REASONS).optional(),
    captures: z
      .array(
        z.strictObject({
          paymentId: IdentityUuidSchema,
          providerPaymentId: z.string().min(1).max(200).nullable(),
          state: z.enum(['PAID', 'REFUNDED']),
          amountInCents: z.string().regex(/^[1-9][0-9]{0,19}$/),
          currency: z.literal('BRL'),
          paidAt: instant.nullable(),
          refundedAt: instant.nullable(),
          billingPeriod,
          ledgerConfirmed: z.boolean(),
          /** Native allocation, not permission to spend the origin again. Absent on old snapshots. */
          financing: z
            .discriminatedUnion('status', [
              z.strictObject({ status: z.literal('unqualified') }),
              z.strictObject({
                status: z.literal('allocated'),
                sourcePaymentId: IdentityUuidSchema,
                amountInCents: z.string().regex(/^[1-9][0-9]{0,19}$/),
                allocatedAt: instant,
              }),
            ])
            .optional(),
          // No default: historical financial snapshots must retain their exact canonical body/hash.
          providerReview: ProviderFinancialReviewSchema.optional(),
        }),
      )
      .max(FINANCIAL_SOURCE_CAPTURE_LIMIT),
  })
  .superRefine((facts, ctx) => {
    if (facts.unavailable && facts.captures.length !== 0)
      ctx.addIssue({
        code: 'custom',
        path: ['captures'],
        message: 'Fonte indisponível não aceita um conjunto parcial de capturas.',
      })
    const ids = new Set<string>()
    const providerIds = new Set<string>()
    for (const [index, capture] of facts.captures.entries()) {
      if (
        capture.financing &&
        (facts.source.kind !== 'subscription' ||
          (capture.financing.status === 'allocated' &&
            (capture.paymentId !== facts.initialPaymentId ||
              capture.financing.sourcePaymentId === capture.paymentId)))
      )
        ctx.addIssue({
          code: 'custom',
          path: ['captures', index, 'financing'],
          message: 'O financiamento não pertence à captura inicial.',
        })
      const review = capture.providerReview
      if (
        review &&
        (review.paymentId !== capture.paymentId ||
          review.consumerId !== facts.consumerId ||
          review.providerPaymentId !== capture.providerPaymentId ||
          review.amountInCents !== capture.amountInCents ||
          review.currency !== capture.currency ||
          review.occurrences.some(
            (item) =>
              item.resolution &&
              (item.resolution.kind === 'ACTUAL_PAYMENT'
                ? item.resolution.paidAt !== capture.paidAt
                : capture.state !== 'REFUNDED' ||
                  item.resolution.refundedAt !== capture.refundedAt),
          ))
      )
        ctx.addIssue({
          code: 'custom',
          path: ['captures', index, 'providerReview'],
          message: 'Revisão financeira não corresponde à captura.',
        })
      if (ids.has(capture.paymentId))
        ctx.addIssue({
          code: 'custom',
          path: ['captures', index],
          message: 'Captura financeira repetida.',
        })
      ids.add(capture.paymentId)
      if (facts.source.kind === 'subscription' && capture.providerPaymentId !== null) {
        if (providerIds.has(capture.providerPaymentId))
          ctx.addIssue({
            code: 'custom',
            path: ['captures', index],
            message: 'Cobrança recorrente contabilizada mais de uma vez.',
          })
        providerIds.add(capture.providerPaymentId)
      }
      if (
        facts.source.kind === 'subscription' &&
        capture.ledgerConfirmed &&
        capture.providerPaymentId === null
      )
        ctx.addIssue({
          code: 'custom',
          path: ['captures', index],
          message: 'Confirmação de ciclo sem identidade financeira.',
        })
      if (capture.state === 'PAID' && capture.refundedAt !== null)
        ctx.addIssue({
          code: 'custom',
          path: ['captures', index],
          message: 'Captura paga não pode declarar estorno confirmado.',
        })
    }
    if (facts.source.kind === 'payment') {
      if (
        facts.initialPaymentId !== undefined ||
        facts.status === 'ACTIVE' ||
        facts.billingIntervalMonths !== null ||
        facts.renewalStoppedAt !== null ||
        facts.captures.length > 1 ||
        facts.captures.some(
          (capture) =>
            capture.paymentId !== facts.source.id ||
            capture.billingPeriod !== null ||
            !capture.ledgerConfirmed,
        )
      )
        ctx.addIssue({ code: 'custom', message: 'Fonte avulsa não corresponde às suas capturas.' })
      if (
        !facts.unavailable &&
        (facts.status === 'PAID' || facts.status === 'REFUNDED') &&
        (facts.captures.length !== 1 || facts.captures[0]?.state !== facts.status)
      )
        ctx.addIssue({ code: 'custom', message: 'A situação da compra não corresponde à captura.' })
      if (!['PAID', 'REFUNDED'].includes(facts.status) && facts.captures.length !== 0)
        ctx.addIssue({ code: 'custom', message: 'Compra não liquidada não contém captura paga.' })
    } else if (
      !['PENDING', 'ACTIVE', 'CANCELED', 'EXPIRED'].includes(facts.status) ||
      facts.billingIntervalMonths === null
    ) {
      ctx.addIssue({ code: 'custom', message: 'Fonte de assinatura inválida.' })
    }
  })
  .transform((facts) => ({
    ...facts,
    captures: facts.captures.sort((a, b) =>
      a.paymentId < b.paymentId ? -1 : a.paymentId > b.paymentId ? 1 : 0,
    ),
  }))
export type FinancialSourceFacts = z.infer<typeof FinancialSourceFactsSchema>

export const FinancialSourceSnapshotSchema = z
  .strictObject({
    version: z.literal(1),
    sourceVersion: version,
    capturedAt: instant,
    facts: FinancialSourceFactsSchema,
  })
  .superRefine((snapshot, ctx) => {
    if (
      snapshot.facts.captures.some(
        (capture) =>
          capture.financing?.status === 'allocated' &&
          Date.parse(capture.financing.allocatedAt) > Date.parse(snapshot.capturedAt),
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Financiamento posterior à observação financeira.' })
    if (new TextEncoder().encode(JSON.stringify(snapshot)).byteLength > FINANCIAL_SOURCE_MAX_BYTES)
      ctx.addIssue({ code: 'custom', message: 'Snapshot financeiro excede o limite.' })
  })
export type FinancialSourceSnapshot = z.infer<typeof FinancialSourceSnapshotSchema>

/** Small outbox pointer; the full immutable snapshot is read only over its owner-checked S2S API. */
export const FinancialSourceReferenceSchema = z.strictObject({
  version: z.literal(1),
  eventId: IdentityUuidSchema,
  source,
  consumerId: z.string().min(1).max(1024),
  sourceVersion: version,
  snapshotHash: z.string().regex(/^[a-f0-9]{64}$/),
})
export type FinancialSourceReference = z.infer<typeof FinancialSourceReferenceSchema>

/** Authenticated owner lookup before the caller has received a historical notification. */
export const FinancialSourceLookupRequestSchema = z.strictObject({ source })
export type FinancialSourceLookupRequest = z.infer<typeof FinancialSourceLookupRequestSchema>

/** Internal refresh request, not proof of account ownership or an authenticated consumer. */
export const FinancialSourceRefreshRequestSchema = z.strictObject({
  accountId: IdentityUuidSchema,
  contractId: IdentityUuidSchema,
  reference: FinancialSourceReferenceSchema,
})
export type FinancialSourceRefreshRequest = z.infer<typeof FinancialSourceRefreshRequestSchema>

export const FinancialSourceObservationSchema = z
  .strictObject({
    version: z.literal(1),
    reference: FinancialSourceReferenceSchema,
    snapshot: FinancialSourceSnapshotSchema,
    observedAt: instant,
  })
  .superRefine((value, ctx) => {
    const { reference, snapshot } = value
    if (
      reference.sourceVersion !== snapshot.sourceVersion ||
      reference.consumerId !== snapshot.facts.consumerId ||
      reference.source.kind !== snapshot.facts.source.kind ||
      reference.source.id !== snapshot.facts.source.id ||
      Date.parse(snapshot.capturedAt) > Date.parse(value.observedAt)
    )
      ctx.addIssue({ code: 'custom', message: 'Observação não corresponde à cabeça financeira.' })
  })
export type FinancialSourceObservation = z.infer<typeof FinancialSourceObservationSchema>

/** Call again with a trusted server clock after identity RPCs and lock waits. */
export async function verifyFinancialSourceObservation(
  value: unknown,
  input: {
    requested: FinancialSourceReference
    expectedConsumerId: string
    clock: () => Date
  },
): Promise<FinancialSourceObservation> {
  const requested = FinancialSourceReferenceSchema.parse(input.requested)
  const observation = FinancialSourceObservationSchema.parse(value),
    current = observation.reference
  if (
    !input.expectedConsumerId ||
    current.consumerId !== input.expectedConsumerId ||
    requested.consumerId !== input.expectedConsumerId ||
    current.source.kind !== requested.source.kind ||
    current.source.id !== requested.source.id ||
    current.sourceVersion < requested.sourceVersion ||
    (current.sourceVersion === requested.sourceVersion &&
      (current.eventId !== requested.eventId || current.snapshotHash !== requested.snapshotHash)) ||
    (await sha256Hex(canonicalJson(observation.snapshot))) !== current.snapshotHash
  )
    throw new Error('Prova financeira não corresponde à fonte solicitada.')
  const age = input.clock().getTime() - Date.parse(observation.observedAt)
  if (!Number.isFinite(age) || age < 0 || age >= MULTIPLAYER_LIMITS_V1.rightsLeaseMs)
    throw new Error('Observação financeira vencida ou com relógio divergente.')
  return observation
}

/** The requested source and expected owner come from trusted caller context, never the response. */
export async function verifyCurrentFinancialSourceObservation(
  value: unknown,
  input: {
    source: FinancialSourceReference['source']
    expectedConsumerId: string
    clock: () => Date
  },
): Promise<FinancialSourceObservation> {
  const requested = FinancialSourceLookupRequestSchema.parse({ source: input.source })
  const expectedConsumerId = input.expectedConsumerId
  const observation = FinancialSourceObservationSchema.parse(value)
  if (
    observation.reference.source.kind !== requested.source.kind ||
    observation.reference.source.id !== requested.source.id
  )
    throw new Error('Prova financeira não corresponde à fonte solicitada.')
  // No event/version is invented. The owning authority supplies its current immutable
  // reference; the normal verifier still checks owner, body hash and the original lease.
  return verifyFinancialSourceObservation(observation, {
    requested: observation.reference,
    expectedConsumerId,
    clock: input.clock,
  })
}

export async function captureFinancialSourceSnapshot(
  facts: unknown,
  input: { sourceVersion: number; capturedAt: string },
) {
  const snapshot = FinancialSourceSnapshotSchema.parse({ version: 1, ...input, facts })
  return {
    snapshot,
    contentHash: await sha256Hex(canonicalJson(snapshot.facts)),
    snapshotHash: await sha256Hex(canonicalJson(snapshot)),
  }
}
