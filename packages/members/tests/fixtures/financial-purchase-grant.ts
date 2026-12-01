import {
  type FinancialPurchaseGrant,
  FinancialPurchaseGrantSchema,
} from '@sistemazero/core/commerce'

export function financialPurchaseGrantFixture(recurring = false): FinancialPurchaseGrant {
  const paymentId = crypto.randomUUID(),
    offerId = crypto.randomUUID(),
    sourceId = recurring ? crypto.randomUUID() : paymentId,
    fulfillment = {
      version: 1,
      offerId,
      offerSlug: 'original-studio',
      advertisedAccessDays: null,
      items: [
        {
          productId: crypto.randomUUID(),
          sku: 'studio',
          name: 'Estúdio 🧡',
          kind: 'tool',
          isPrimary: true,
          fulfillment: {
            accessType: 'course',
            courseRef: 'studio',
            studioHosting: { version: 1, singlePlayer: true, multiplayer: true },
          },
        },
      ],
    }
  return FinancialPurchaseGrantSchema.parse({
    userId: crypto.randomUUID(),
    offerRef: fulfillment.offerSlug,
    paymentId,
    paidAt: '2026-12-01T12:00:00.000Z',
    purchaseFulfillment: fulfillment,
    purchaseTermsVersion: 'original-terms',
    accessPolicy: recurring
      ? { mode: 'billing_cycle', durationValue: null, durationUnit: null }
      : { mode: 'fixed', durationValue: 6, durationUnit: 'months' },
    ...(recurring
      ? {
          subscription: {
            subscriptionId: sourceId,
            intervalMonths: 1,
            billingPeriod: {
              startsAt: '2026-12-01T12:00:00.000Z',
              endsAt: '2027-01-01T12:00:00.000Z',
            },
          },
        }
      : {}),
    financialPurchase: {
      version: 1,
      contractId: crypto.randomUUID(),
      initialPaymentId: paymentId,
      reference: {
        version: 1,
        eventId: crypto.randomUUID(),
        source: { kind: recurring ? 'subscription' : 'payment', id: sourceId },
        consumerId: 'actual-money-owner',
        sourceVersion: 1,
        snapshotHash: 'a'.repeat(64),
      },
      commercial: {
        version: 2,
        offerId,
        offerSlug: fulfillment.offerSlug,
        pricingMode: recurring ? 'subscription' : 'one_time',
        billingIntervalMonths: recurring ? 1 : null,
        accessMode: recurring ? 'billing_cycle' : 'fixed',
        accessDurationValue: recurring ? null : 6,
        accessDurationUnit: recurring ? null : 'months',
        listPriceCents: 9700,
        couponCode: null,
        discountCents: 0,
        chargedPriceCents: 9700,
        currency: 'BRL',
        guaranteeDays: 7,
        termsVersion: 'original-terms',
        purchaseFulfillment: fulfillment,
      },
    },
  })
}
