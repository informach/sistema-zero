import { expect, test } from 'bun:test'
import {
  FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES,
  FinancialPurchaseDeliverySchema,
} from './financial-purchase-delivery'
import {
  FINANCIAL_PURCHASE_GRANT_MAX_BYTES,
  type FinancialPurchaseGrant,
  FinancialPurchaseGrantSchema,
} from './financial-purchase-grant'
import { PURCHASE_FULFILLMENT_MAX_BYTES } from './fulfillment-snapshot'

function fixture(recurring = false): FinancialPurchaseGrant {
  const paymentId = crypto.randomUUID(),
    offerId = crypto.randomUUID(),
    sourceId = recurring ? crypto.randomUUID() : paymentId,
    fulfillment = {
      version: 1 as const,
      offerId,
      offerSlug: 'original-offer',
      advertisedAccessDays: null,
      items: [
        {
          productId: crypto.randomUUID(),
          sku: 'studio',
          name: 'Estúdio 🧡',
          kind: 'tool',
          isPrimary: true,
          fulfillment: { accessType: 'course' as const, courseRef: 'studio' },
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

test('accepts the complete original receipt and isolates both delivery graphs', () => {
  for (const recurring of [false, true]) {
    const input = fixture(recurring),
      output = FinancialPurchaseGrantSchema.parse(input)
    input.purchaseFulfillment.items[0]!.name = 'mutated-flat'
    input.financialPurchase.commercial.purchaseFulfillment.items[0]!.name = 'mutated-original'
    expect(output.purchaseFulfillment.items[0]?.name).toBe('Estúdio 🧡')
    expect(output.financialPurchase.commercial.purchaseFulfillment.items[0]?.name).toBe(
      'Estúdio 🧡',
    )
  }
})

test('rejects divergent flat compatibility fields rather than accepting a different delivery', () => {
  const original = fixture()
  for (const patch of [
    { offerRef: 'mutable-offer' },
    { purchaseTermsVersion: 'different-terms' },
    { purchaseFulfillment: { ...original.purchaseFulfillment, advertisedAccessDays: 7 } },
    { accessPolicy: { mode: 'lifetime', durationValue: null, durationUnit: null } },
    { accessPeriodMonths: 12 },
    { stackOnActiveSameOffer: true },
    { paymentId: crypto.randomUUID() },
    { subscription: fixture(true).subscription },
  ])
    expect(FinancialPurchaseGrantSchema.safeParse({ ...original, ...patch }).success).toBe(false)
  expect(
    FinancialPurchaseGrantSchema.safeParse({ ...original, accessPeriodMonths: 6 }).success,
  ).toBe(true)
})

test('recurring grants require the exact source, interval and an actual positive billing period', () => {
  const original = fixture(true)
  for (const subscription of [
    undefined,
    null,
    { ...original.subscription, subscriptionId: crypto.randomUUID() },
    { ...original.subscription, intervalMonths: 12 },
    { ...original.subscription, intervalMonths: null },
    { ...original.subscription, billingPeriod: undefined },
    {
      ...original.subscription,
      billingPeriod: { startsAt: original.paidAt, endsAt: original.paidAt },
    },
  ])
    expect(FinancialPurchaseGrantSchema.safeParse({ ...original, subscription }).success).toBe(
      false,
    )
  // A later cycle does not need to impersonate the original capture.
  expect(
    FinancialPurchaseGrantSchema.safeParse({ ...original, paymentId: crypto.randomUUID() }).success,
  ).toBe(true)
})

test('null, missing fields, future versions, hidden authority and extra nested fields are invalid', () => {
  const original = fixture()
  for (const patch of [
    { financialPurchase: undefined },
    { financialPurchase: null },
    { financialPurchase: { ...original.financialPurchase, version: 2 } },
    { financialPurchase: { ...original.financialPurchase, expectedConsumerId: 'body-authority' } },
    { userId: 'not-an-account' },
    { expectedConsumerId: 'body-authority' },
    { paidAt: '2026-02-30T12:00:00.000Z' },
    { paidAt: '' },
    { paidAt: undefined },
    { purchaseFulfillment: undefined },
    { accessPolicy: { ...original.accessPolicy, surprise: true } },
  ])
    expect(FinancialPurchaseGrantSchema.safeParse({ ...original, ...patch }).success).toBe(false)
})

test('a near-72 KiB UTF-8 receipt fits the full duplicated request budget', () => {
  const grant = fixture()
  const largeFulfillment = structuredClone(grant.purchaseFulfillment)
  largeFulfillment.items = Array.from({ length: 26 }, (_, index) => ({
    ...largeFulfillment.items[0]!,
    productId: crypto.randomUUID(),
    name: '🧡'.repeat(128),
    sku: 'é'.repeat(200),
    kind: 'é'.repeat(80),
    isPrimary: index === 0,
    fulfillment: { accessType: 'course', courseRef: 'é'.repeat(200) },
  }))
  const fulfillmentBytes = new TextEncoder().encode(JSON.stringify(largeFulfillment)).byteLength
  expect(fulfillmentBytes).toBeGreaterThan(PURCHASE_FULFILLMENT_MAX_BYTES - 8192)
  expect(fulfillmentBytes).toBeLessThan(PURCHASE_FULFILLMENT_MAX_BYTES)
  grant.purchaseFulfillment = largeFulfillment
  grant.financialPurchase.commercial.purchaseFulfillment = structuredClone(largeFulfillment)
  const available =
    FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES -
    new TextEncoder().encode(JSON.stringify(grant.financialPurchase)).byteLength
  grant.financialPurchase.commercial.couponCode = '🧡'.repeat(Math.floor((available - 256) / 4))
  const receiptBytes = new TextEncoder().encode(JSON.stringify(grant.financialPurchase)).byteLength,
    fullBytes = new TextEncoder().encode(JSON.stringify(grant)).byteLength
  expect(receiptBytes).toBeGreaterThan(FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES - 8192)
  expect(receiptBytes).toBeLessThan(FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES)
  expect(fullBytes).toBeGreaterThan(FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES)
  expect(fullBytes).toBeLessThan(FINANCIAL_PURCHASE_GRANT_MAX_BYTES)
  expect(FinancialPurchaseGrantSchema.safeParse(grant).success).toBe(true)
  grant.financialPurchase.commercial.couponCode += '🧡'.repeat(256)
  expect(FinancialPurchaseDeliverySchema.safeParse(grant.financialPurchase).success).toBe(false)
  expect(FinancialPurchaseGrantSchema.safeParse(grant).success).toBe(false)
})
