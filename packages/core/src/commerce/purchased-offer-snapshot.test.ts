import { expect, test } from 'bun:test'
import { canonicalJson } from '../creations/content-fingerprint'
import {
  InvalidPurchasedOfferSnapshotError,
  type PurchasedOfferSnapshotV2,
  parsePurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from './purchased-offer-snapshot'

function commercial(): PurchasedOfferSnapshotV2 {
  return {
    version: 2,
    offerId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    offerSlug: 'original-offer',
    pricingMode: 'one_time',
    billingIntervalMonths: null,
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    listPriceCents: 6700,
    couponCode: null,
    discountCents: 0,
    chargedPriceCents: 6700,
    currency: 'BRL',
    guaranteeDays: 7,
    termsVersion: 'original-terms-v1',
    purchaseFulfillment: {
      version: 1,
      offerId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      offerSlug: 'original-offer',
      advertisedAccessDays: null,
      items: [
        {
          productId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          sku: 'studio',
          name: 'Estúdio',
          kind: 'tool',
          isPrimary: true,
          fulfillment: {
            accessType: 'course',
            courseRef: 'studio',
            studioHosting: { version: 1, singlePlayer: true, multiplayer: true },
          },
        },
      ],
    },
  }
}

test('commercial V2 retains its exact historical canonical hash and optional-key absence', async () => {
  const input = commercial(),
    parsed = parsePurchasedOfferSnapshot(input)
  expect(parsed).toEqual(input)
  expect(parsed).not.toHaveProperty('planChangeCreditCents')
  expect(parsed).not.toHaveProperty('stackOnActiveSameOffer')
  // Independent SHA-256 of this fixed UTF-8 canonical receipt, including accented product name.
  expect(await purchasedOfferFingerprint(input)).toBe(
    '5e25f8aef98c6429223753a8993636986afd7b2658c5d233750220931d23c6b9',
  )
  const reordered = Object.fromEntries(Object.entries(input).reverse())
  expect(canonicalJson(parsePurchasedOfferSnapshot(reordered))).toBe(canonicalJson(input))
})

test('legacy V1 keeps its original fields and cannot downgrade a fulfillment graph', async () => {
  const { purchaseFulfillment: _delivery, ...base } = commercial()
  const legacy = { ...base, version: 1 as const, historicalField: 'retained' }
  expect(parsePurchasedOfferSnapshot(legacy)).toEqual(legacy)
  expect(
    parsePurchasedOfferSnapshot({
      ...legacy,
      purchaseFulfillment: commercial().purchaseFulfillment,
    }),
  ).toBeNull()
  await expect(
    purchasedOfferFingerprint(legacy as unknown as PurchasedOfferSnapshotV2),
  ).rejects.toBeInstanceOf(InvalidPurchasedOfferSnapshotError)
})

test('commercial parser refuses unknown V2 authority and inconsistent money, version or delivery', () => {
  const source = commercial()
  for (const value of [
    null,
    [],
    {},
    { ...source, version: 3 },
    { ...source, email: 'untrusted@example.invalid' },
    { ...source, chargedPriceCents: 6699 },
    { ...source, chargedPriceCents: 0.5 },
    { ...source, discountCents: 1, couponCode: null, chargedPriceCents: 6699 },
    {
      ...source,
      purchaseFulfillment: { ...source.purchaseFulfillment, offerSlug: 'another-offer' },
    },
    { ...source, stackOnActiveSameOffer: true },
    { ...source, planChangeCreditCents: 1, chargedPriceCents: 6699 },
    { ...source, purchaseFulfillment: { ...source.purchaseFulfillment, extraAuthority: true } },
  ])
    expect(parsePurchasedOfferSnapshot(value)).toBeNull()
})

test('a parsed delivery graph is isolated and every actual benefit and term remains hashed', async () => {
  const input = commercial(),
    hash = await purchasedOfferFingerprint(input),
    parsed = parsePurchasedOfferSnapshot(input)
  if (parsed?.version !== 2) throw new Error('Expected commercial V2')
  parsed.purchaseFulfillment.items[0]!.fulfillment.studioHosting!.multiplayer = false
  expect(input.purchaseFulfillment.items[0]!.fulfillment.studioHosting!.multiplayer).toBe(true)
  expect(await purchasedOfferFingerprint(parsed)).not.toBe(hash)
  expect(await purchasedOfferFingerprint({ ...input, termsVersion: 'later-terms' })).not.toBe(hash)
  expect(await purchasedOfferFingerprint(input)).toBe(hash)
})

test('credit and early-renewal fields keep their existing exact commercial meanings', () => {
  const base = commercial()
  const credit: PurchasedOfferSnapshotV2 = {
    ...base,
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    accessMode: 'billing_cycle',
    accessDurationValue: null,
    accessDurationUnit: null,
    planChangeCreditCents: 3000,
    chargedPriceCents: 3700,
  }
  expect(parsePurchasedOfferSnapshot(credit)).toEqual(credit)
  const stacked: PurchasedOfferSnapshotV2 = {
    ...base,
    stackOnActiveSameOffer: true,
    purchaseFulfillment: { ...base.purchaseFulfillment, stackOnActiveSameOffer: true },
  }
  expect(parsePurchasedOfferSnapshot(stacked)).toEqual(stacked)
})
