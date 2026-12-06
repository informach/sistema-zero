import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type PurchasedOfferComponent,
  PurchasedOfferComponentSchema,
  riderCycleComponent,
} from '../src/family-commerce'

const licenseId = randomUUID()

function coTermed(): PurchasedOfferComponent {
  return PurchasedOfferComponentSchema.parse({
    id: randomUUID(),
    description: 'Criança extra mensal',
    grossCents: 4990,
    discountCents: 2738,
    netCents: 2252,
    sourceOffer: {
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 1,
      termsVersion: 'component-v1',
      termsSha256: 'a'.repeat(64),
      acceptanceRecordRef: randomUUID(),
      acceptedAt: '2026-12-15T12:00:00.000Z',
    },
    delivery: {
      kind: 'family_profile_extension',
      parent: { kind: 'existing_family_license', licenseId, expectedLicenseVersion: 1 },
      additionalProfiles: 1,
      allocation: { kind: 'pending_selection' },
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: {
      kind: 'co_termed',
      parentComponentId: licenseId,
      parentContractVersion: 1,
      endsAt: '2027-01-01T12:05:00.000Z',
    },
    occurrencePriceAllocations: [],
    billingAgreementRef: null,
    autoRenew: false,
    guaranteeDays: 7,
    refundPolicyVersion: 'refund-v1',
    profileAllocationPolicyVersion: 'allocation-v1',
    fulfillmentPolicyVersion: 'fulfillment-v1',
  })
}

describe('criança extra que acompanha a mensalidade da base', () => {
  test('período novo da base, versão depois da renovação e o preço cheio aceito', () => {
    const original = coTermed()
    const next = riderCycleComponent(original, {
      licenseVersion: 2,
      periodEndsAt: '2027-02-01T12:05:00.000Z',
    })
    expect(next).toMatchObject({
      id: original.id,
      grossCents: 4990,
      discountCents: 0,
      netCents: 4990,
      sourceOffer: original.sourceOffer,
      delivery: {
        parent: { kind: 'existing_family_license', licenseId, expectedLicenseVersion: 2 },
        additionalProfiles: 1,
      },
      duration: {
        kind: 'co_termed',
        parentComponentId: licenseId,
        parentContractVersion: 2,
        endsAt: '2027-02-01T12:05:00.000Z',
      },
      autoRenew: false,
      billingAgreementRef: null,
    })
    // O componente do pedido não muda.
    expect(original.netCents).toBe(2252)
  })

  test('componente que não é extra coterminal de base vigente é recusado', () => {
    const original = coTermed()
    const inCart = {
      ...original,
      delivery: {
        ...original.delivery,
        parent: { kind: 'purchase_component', componentId: randomUUID() },
      },
    } as PurchasedOfferComponent
    expect(() =>
      riderCycleComponent(inCart, { licenseVersion: 2, periodEndsAt: '2027-02-01T12:05:00.000Z' }),
    ).toThrow('Só a criança extra de uma base vigente acompanha a mensalidade.')
  })
})
