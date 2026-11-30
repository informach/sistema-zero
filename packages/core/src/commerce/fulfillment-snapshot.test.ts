import { expect, test } from 'bun:test'
import { PurchaseFulfillmentSnapshotSchema } from './fulfillment-snapshot'

const snapshot = {
  version: 1,
  offerId: '11111111-1111-4111-a111-111111111111',
  offerSlug: 'a-real-offer',
  advertisedAccessDays: null,
  items: [
    {
      productId: '22222222-2222-4222-a222-222222222222',
      sku: 'sku',
      name: 'Produto',
      kind: 'course',
      isPrimary: true,
      fulfillment: {
        accessType: 'course',
        courseRef: 'course',
        studioHosting: { version: 1, singlePlayer: true, multiplayer: false },
      },
    },
  ],
}
test('captura destacada conserva exatamente o benefício contratado, inclusive false', () => {
  const input = structuredClone(snapshot),
    contract = PurchaseFulfillmentSnapshotSchema.parse(input)
  input.items[0]!.fulfillment.studioHosting.multiplayer = true
  expect(contract.items[0]?.fulfillment?.studioHosting?.multiplayer).toBe(false)
  expect(contract.offerId).toBe(snapshot.offerId)
})
test('contrato não aceita produto duplicado, mais de um principal ou benefício futuro', () => {
  for (const input of [
    { ...snapshot, version: 2 },
    { ...snapshot, items: [...snapshot.items, ...snapshot.items] },
    {
      ...snapshot,
      items: [
        snapshot.items[0],
        { ...snapshot.items[0], productId: '33333333-3333-4333-a333-333333333333' },
      ],
    },
    {
      ...snapshot,
      items: [
        {
          ...snapshot.items[0],
          fulfillment: {
            ...snapshot.items[0]!.fulfillment,
            studioHosting: { version: 2, singlePlayer: true, multiplayer: true },
          },
        },
      ],
    },
  ])
    expect(PurchaseFulfillmentSnapshotSchema.safeParse(input).success).toBe(false)
})
test('teto de tamanho é aplicado ao UTF-8 inteiro antes de cobrar', () => {
  const items = Array.from({ length: 128 }, (_, index) => ({
    ...snapshot.items[0],
    productId: `00000000-0000-4000-a000-${String(index).padStart(12, '0')}`,
    isPrimary: index === 0,
    name: 'Á'.repeat(256),
    fulfillment: { ...snapshot.items[0]!.fulfillment, courseRef: 'r'.repeat(200) },
  }))
  expect(PurchaseFulfillmentSnapshotSchema.safeParse({ ...snapshot, items }).success).toBe(false)
})
