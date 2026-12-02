import { randomUUID } from 'node:crypto'
import {
  captureFinancialSourceSnapshot,
  type FinancialSourceObservation,
} from '@sistemazero/core/commerce'
import type { FunnelRepo } from '../../src/db/repo'
import {
  createPurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from '../../src/server/purchased-offer-snapshot'
import { fakePurchaseFulfillment } from './purchase-fulfillment'

/** Actual commercial contracts with controlled Payments evidence, never a provider homologation. */
export async function financialRecoveryFixture(
  repo: Pick<
    FunnelRepo,
    | 'createLead'
    | 'reserveAcceptedPurchase'
    | 'recordAcceptedPurchaseSource'
    | 'bindAcceptedPurchaseBuyer'
  >,
  options: { subscription?: boolean; bindSource?: boolean; bindBuyer?: boolean } = {},
) {
  const lead = await repo.createLead(),
    fulfillment = fakePurchaseFulfillment(`recovery-${randomUUID()}`),
    subscription = options.subscription === true,
    commercial = createPurchasedOfferSnapshot(
      {
        purchaseFulfillment: fulfillment,
        offerId: fulfillment.offerId,
        offerSlug: fulfillment.offerSlug,
        amountInCents: 9700,
        listPriceCents: 9700,
        discountCents: 0,
        couponCode: null,
        currency: 'BRL',
        guaranteeDays: 7,
        pricingMode: subscription ? 'subscription' : 'one_time',
        billingIntervalMonths: subscription ? 1 : null,
        accessMode: subscription ? 'billing_cycle' : 'fixed',
        accessDurationValue: subscription ? null : 6,
        accessDurationUnit: subscription ? null : 'months',
      },
      { termsVersion: 'original-recovery-terms' },
    ),
    original = await repo.reserveAcceptedPurchase({
      leadId: lead.id,
      idempotencyKey: `recovery-${randomUUID()}`,
      requestHash: 'a'.repeat(64),
      kind: subscription ? 'subscription' : 'pix',
      context: {
        offerRef: commercial.offerSlug,
        offerSnapshot: commercial,
        nome: 'Synthetic buyer',
        email: 'recovery@example.invalid',
      },
    }),
    paymentId = randomUUID(),
    subscriptionId = subscription ? randomUUID() : null,
    accountId = randomUUID()
  if (options.bindSource !== false) {
    await repo.recordAcceptedPurchaseSource({
      id: original.id,
      leadId: original.leadId,
      paymentId,
      ...(subscriptionId ? { subscriptionId } : {}),
    })
    if (options.bindBuyer !== false)
      await repo.bindAcceptedPurchaseBuyer({ id: original.id, accountId, created: false })
  }
  const now = new Date('2026-12-01T18:00:00.000Z')
  const facts = {
    source: { kind: subscription ? 'subscription' : 'payment', id: subscriptionId ?? paymentId },
    consumerId: 'controlled-financial-owner',
    status: 'PENDING',
    billingIntervalMonths: subscription ? 1 : null,
    renewalStoppedAt: null,
    purchaseContract: {
      version: 1,
      id: original.id,
      hash: await purchasedOfferFingerprint(commercial),
    },
    ...(subscription ? { initialPaymentId: paymentId } : {}),
    captures: [],
  }
  async function observation(
    overrides: Record<string, unknown> = {},
    sourceVersion = 1,
  ): Promise<FinancialSourceObservation> {
    const captured = await captureFinancialSourceSnapshot(
      { ...facts, ...overrides },
      { sourceVersion, capturedAt: now.toISOString() },
    )
    return {
      version: 1,
      reference: {
        version: 1,
        eventId: randomUUID(),
        source: captured.snapshot.facts.source,
        consumerId: facts.consumerId,
        sourceVersion,
        snapshotHash: captured.snapshotHash,
      },
      snapshot: captured.snapshot,
      observedAt: now.toISOString(),
    }
  }
  return { original, commercial, paymentId, subscriptionId, accountId, now, facts, observation }
}
