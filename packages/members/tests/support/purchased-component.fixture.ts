import { randomUUID } from 'node:crypto'
import { PurchasedOfferComponentSchema } from '@sistemazero/core/family-commerce'
import type { z } from 'zod'

export type PurchasedComponentInput = z.input<typeof PurchasedOfferComponentSchema>
const agreement = randomUUID()

export function purchasedComponentFixture(patch: Partial<PurchasedComponentInput> = {}) {
  return PurchasedOfferComponentSchema.parse({
    id: randomUUID(),
    description: 'Família completa mensal',
    grossCents: 9700,
    discountCents: 0,
    netCents: 9700,
    sourceOffer: {
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 3,
      termsVersion: 'termos-familia-v2',
      termsSha256: 'c'.repeat(64),
      acceptanceRecordRef: randomUUID(),
      acceptedAt: '2026-12-01T12:01:00.000Z',
    },
    delivery: {
      kind: 'resource_access',
      resources: [
        { kind: 'journey', audience: 'kids' },
        { kind: 'arquipelago', worldRef: 'vagalume' },
      ],
      actions: ['start', 'continue', 'execute', 'read'],
      profileCapacity: 2,
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: { kind: 'billing_cycle', intervalMonths: 1 },
    occurrencePriceAllocations: [],
    billingAgreementRef: agreement,
    autoRenew: true,
    guaranteeDays: 7,
    refundPolicyVersion: 'refund-v1',
    profileAllocationPolicyVersion: 'allocation-v1',
    fulfillmentPolicyVersion: 'fulfillment-v1',
    ...patch,
  })
}
