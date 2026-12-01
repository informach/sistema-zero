import { describe, expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { runCatalogSeed } from '../../scripts/catalog-seed-plan'
import { CreateOfferService } from '../../src/application/create-offer/create-offer.service'
import { CreateProductService } from '../../src/application/create-product/create-product.service'
import { ResolveOfferEntitlementsService } from '../../src/application/resolve-offer-entitlements/resolve-offer-entitlements.service'
import { familyCatalogSourceView } from '../../src/domain/pricing/family-catalog'
import { ProductAggregate } from '../../src/domain/product/product.aggregate'
import { Sku } from '../../src/domain/value-objects/sku'
import { Slug } from '../../src/domain/value-objects/slug'
import { InMemoryOfferRepository, InMemoryProductRepository } from '../fakes/in-memory'

function fixture() {
  const products = new InMemoryProductRepository()
  const offers = new InMemoryOfferRepository()
  const logger = createLogger({ level: 'error' })
  return {
    products,
    offers,
    createProduct: new CreateProductService(products, logger),
    createOffer: new CreateOfferService(
      offers,
      products,
      new ResolveOfferEntitlementsService(products),
      logger,
    ),
    findOfferByCode: async (code: string) =>
      (await offers.list({ limit: 1000, offset: 0 })).items.find((offer) => offer.code === code) ??
      null,
  }
}

describe('seed: ofertas familiares só são inspecionadas', () => {
  test('plan/status/apply listam as treze ofertas da fonte e nunca as criam', async () => {
    const source = familyCatalogSourceView(() => crypto.randomUUID(), new Date())
    for (const mode of ['plan', 'status', 'apply'] as const) {
      const ports = fixture()
      const report = await runCatalogSeed(mode, ports)
      expect(report.family).toMatchObject({
        sourceSha256: source.sourceSha256,
        apply: 'not_supported',
        preparation: '/admin/catalogo/familias',
      })
      expect(report.family.entries).toHaveLength(13)
      expect(report.family.entries.every((entry) => entry.state === 'missing')).toBe(true)
      expect(report.created.some((item) => item.key.startsWith('family-v2'))).toBe(false)
      expect(await ports.findOfferByCode('familia-completa-12-meses-v1')).toBeNull()
    }
  })

  test('produto com o SKU familiar sem o marcador fica bloqueado, sem ser reaproveitado', async () => {
    const ports = fixture()
    await ports.products.create(
      ProductAggregate.create({
        id: crypto.randomUUID(),
        audience: 'kids',
        sku: Sku.create('family-v2-familia-completa'),
        slug: Slug.create('family-v2-familia-completa'),
        name: 'Produto antigo',
        kind: 'service',
        status: 'draft',
      }),
    )
    const report = await runCatalogSeed('status', ports)
    const blocked = report.family.entries.filter((entry) => entry.state === 'blocked')
    expect(blocked.map((entry) => entry.code).sort()).toEqual([
      'familia-completa-12-meses-v1',
      'familia-completa-mensal-v1',
    ])
    expect(blocked.every((entry) => entry.reason === 'identity-conflict')).toBe(true)
  })
})
