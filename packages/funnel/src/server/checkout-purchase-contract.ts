import { sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { FunnelRepo, PaymentSnapshot } from '../db/repo'
import { AcceptedPurchaseConflictError, acceptedPurchaseId } from './accepted-purchase'
import {
  InvalidPurchasedOfferSnapshotError,
  parsePurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from './purchased-offer-snapshot'

/** Must finish before the first financial RPC. Old durable V1 dispatch plans remain replayable. */
export async function reserveCheckoutPurchaseContract(
  repo: Pick<FunnelRepo, 'reserveAcceptedPurchase'>,
  input: {
    leadId: string
    idempotencyKey: string
    kind: 'pix' | 'card' | 'boleto' | 'subscription'
    bodyJson: string
    paymentContext: PaymentSnapshot
    buyerAccountId?: string
  },
) {
  input = { ...input, paymentContext: { ...input.paymentContext } }
  const buyerAccountId = input.buyerAccountId
  if (buyerAccountId !== undefined && !IdentityUuidSchema.safeParse(buyerAccountId).success)
    throw new AcceptedPurchaseConflictError()
  const raw = input.paymentContext.offerSnapshot,
    snapshot = parsePurchasedOfferSnapshot(raw)
  if (raw != null && !snapshot) throw new InvalidPurchasedOfferSnapshotError()
  const body = JSON.parse(input.bodyJson),
    metadata = body?.metadata
  if (snapshot?.version !== 2) {
    if (metadata?.purchaseContractId !== undefined) throw new AcceptedPurchaseConflictError()
    return null
  }
  const id = await acceptedPurchaseId(input.idempotencyKey)
  if (
    metadata?.purchaseContractId !== id ||
    metadata?.purchaseContractHash !== (await purchasedOfferFingerprint(snapshot)) ||
    input.paymentContext.offerRef !== snapshot.offerSlug
  )
    throw new AcceptedPurchaseConflictError()
  return repo.reserveAcceptedPurchase({
    leadId: input.leadId,
    idempotencyKey: input.idempotencyKey,
    kind: input.kind,
    requestHash: await sha256Hex(input.bodyJson),
    context: {
      ...input.paymentContext,
      offerRef: snapshot.offerSlug,
      offerSnapshot: snapshot,
      ...(buyerAccountId === undefined ? {} : { buyerAccountId }),
    },
  })
}
