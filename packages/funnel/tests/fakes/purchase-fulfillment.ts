import { createHash } from 'node:crypto'
import type { PurchaseFulfillmentSnapshot } from '@sistemazero/core/commerce'

/** Valid catalog identities for local fixtures, never provider IDs or production records. */
export function fakeCatalogId(reference: string): string {
  const hex = createHash('sha256').update(`catalog-test:${reference}`).digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}
export function fakePurchaseFulfillment(slug: string): PurchaseFulfillmentSnapshot {
  return {
    version: 1,
    offerId: fakeCatalogId(slug),
    offerSlug: slug,
    advertisedAccessDays: null,
    items: [
      {
        productId: fakeCatalogId(`product:${slug}`),
        sku: 'studio-test',
        name: 'Estúdio de teste',
        kind: 'tool',
        isPrimary: true,
        fulfillment: {
          accessType: 'course',
          courseRef: 'studio-test',
          studioHosting: { version: 1, singlePlayer: true, multiplayer: false },
        },
      },
    ],
  }
}
