import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import {
  type PurchasedOfferSnapshotV2,
  parsePurchasedOfferSnapshot,
} from './purchased-offer-snapshot'

export class AcceptedPurchaseConflictError extends Error {
  readonly code = 'ACCEPTED_PURCHASE_CONFLICT'
  constructor() {
    super(
      'As condições desta tentativa já foram registradas. Confira a compra antes de tentar de novo.',
    )
  }
}
export interface AcceptedPurchaseContext {
  offerRef: string
  /** Frozen only by the authenticated mini checkout server, never inferred from a current lead. */
  buyerAccountId?: string
  nome?: string | null
  email?: string | null
  telefone?: string | null
  document?: string | null
  accessPeriodMonths?: number | null
  offerSnapshot: PurchasedOfferSnapshotV2
}
export interface AcceptedPurchaseReservation {
  leadId: string
  idempotencyKey: string
  kind: 'pix' | 'card' | 'boleto' | 'subscription'
  requestHash: string
  context: AcceptedPurchaseContext
}
export interface StoredAcceptedPurchase extends AcceptedPurchaseReservation {
  id: string
  contextHash: string
  capturedAt: Date
  paymentId: string | null
  subscriptionId: string | null
  buyer: { accountId: string; created: boolean; registeredAt: Date } | null
  membersGrantedAt: Date | null
}
const financialReference = z
  .string()
  .min(1)
  .max(100)
  .transform((value) => {
    const uuid = IdentityUuidSchema.safeParse(value)
    return uuid.success ? uuid.data : value
  })
const sourceSchema = z.strictObject({
  id: IdentityUuidSchema,
  leadId: IdentityUuidSchema,
  paymentId: financialReference.optional(),
  subscriptionId: financialReference.optional(),
})
export function checkAcceptedPurchaseSource(input: unknown, stored: StoredAcceptedPurchase) {
  const checked = sourceSchema.safeParse(input)
  if (!checked.success) throw new AcceptedPurchaseConflictError()
  const source = checked.data
  if (
    source.id !== stored.id ||
    source.leadId !== stored.leadId ||
    (stored.kind === 'subscription'
      ? !source.subscriptionId
      : !source.paymentId || source.subscriptionId !== undefined) ||
    (stored.paymentId !== null &&
      source.paymentId !== undefined &&
      stored.paymentId !== source.paymentId) ||
    (stored.subscriptionId !== null &&
      source.subscriptionId !== undefined &&
      stored.subscriptionId !== source.subscriptionId)
  )
    throw new AcceptedPurchaseConflictError()
  return source
}
export interface AcceptedPurchasesPort {
  bindAcceptedPurchaseBuyer(input: {
    id: string
    accountId: string
    created: boolean
  }): Promise<StoredAcceptedPurchase>
  markAcceptedPurchaseGranted(input: { id: string; accountId: string }): Promise<void>
  reserveAcceptedPurchase(input: AcceptedPurchaseReservation): Promise<StoredAcceptedPurchase>
  acceptedPurchase(id: string): Promise<StoredAcceptedPurchase | null>
  /** Exact durable invoice ownership; never inferred from a lead's current checkout pointer. */
  acceptedPurchaseForPayment(paymentId: string): Promise<StoredAcceptedPurchase | null>
  acceptedPurchaseForSubscription(subscriptionId: string): Promise<StoredAcceptedPurchase | null>
  recordAcceptedPurchaseSource(input: {
    id: string
    leadId: string
    paymentId?: string
    subscriptionId?: string
  }): Promise<StoredAcceptedPurchase>
  /** Only after the caller verifies a financial notice for this exact subscription. */
  recordAcceptedCyclePayment(input: {
    id: string
    leadId: string
    paymentId: string
    subscriptionId: string
  }): Promise<void>
}

const reservationSchema = z.strictObject({
  leadId: IdentityUuidSchema,
  idempotencyKey: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[\x21-\x7e]+$/),
  kind: z.enum(['pix', 'card', 'boleto', 'subscription']),
  requestHash: z.string().regex(/^[a-f0-9]{64}$/),
  context: z.strictObject({
    offerRef: z.string().min(1).max(200),
    buyerAccountId: IdentityUuidSchema.optional(),
    nome: z.string().max(200).nullable().optional(),
    email: z.string().max(320).nullable().optional(),
    telefone: z.string().max(60).nullable().optional(),
    document: z.string().max(40).nullable().optional(),
    accessPeriodMonths: z.number().int().positive().max(1200).nullable().optional(),
    offerSnapshot: z.unknown(),
  }),
})

/** A stable identifier is part of the payment payload even when its response is lost. */
export async function acceptedPurchaseId(idempotencyKey: string): Promise<string> {
  const key = reservationSchema.shape.idempotencyKey.safeParse(idempotencyKey)
  if (!key.success) throw new AcceptedPurchaseConflictError()
  const hash = await sha256Hex(canonicalJson(['funnel-purchase-contract', 1, key.data]))
  // UUID v8: the algorithm is explicitly SHA-256, not the SHA-1 defined for UUID v5.
  const variant = ((Number.parseInt(hash[16]!, 16) & 3) | 8).toString(16)
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-${variant}${hash.slice(17, 20)}-${hash.slice(20, 32)}`
}

export async function captureAcceptedPurchase(input: AcceptedPurchaseReservation) {
  const checked = reservationSchema.safeParse(input)
  if (!checked.success) throw new AcceptedPurchaseConflictError()
  const snapshot = parsePurchasedOfferSnapshot(checked.data.context.offerSnapshot)
  if (
    snapshot?.version !== 2 ||
    snapshot.offerSlug !== checked.data.context.offerRef ||
    (checked.data.kind === 'subscription') !== (snapshot.pricingMode === 'subscription')
  )
    throw new AcceptedPurchaseConflictError()
  const months = checked.data.context.accessPeriodMonths
  if (
    months != null &&
    (snapshot.accessMode !== 'fixed' ||
      snapshot.accessDurationUnit !== 'months' ||
      snapshot.accessDurationValue !== months)
  )
    throw new AcceptedPurchaseConflictError()
  const proposal: AcceptedPurchaseReservation = {
    ...checked.data,
    context: { ...checked.data.context, offerSnapshot: snapshot },
  }
  const contextJson = canonicalJson(proposal.context)
  if (new TextEncoder().encode(contextJson).byteLength > 64 * 1024)
    throw new AcceptedPurchaseConflictError()
  return {
    proposal,
    id: await acceptedPurchaseId(proposal.idempotencyKey),
    contextHash: await sha256Hex(contextJson),
  }
}
