import { describe, expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { runCatalogSeed } from '../../scripts/catalog-seed-plan'
import { CreateOfferService } from '../../src/application/create-offer/create-offer.service'
import { CreateProductService } from '../../src/application/create-product/create-product.service'
import { ResolveOfferEntitlementsService } from '../../src/application/resolve-offer-entitlements/resolve-offer-entitlements.service'
import { OfferAggregate } from '../../src/domain/offer/offer.aggregate'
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
  test('plan/status/apply listam as quatro ofertas gerais da fonte e nunca as criam', async () => {
    const source = familyCatalogSourceView(() => crypto.randomUUID(), new Date())
    for (const mode of ['plan', 'status', 'apply'] as const) {
      const ports = fixture()
      const report = await runCatalogSeed(mode, ports)
      expect(report.family).toMatchObject({
        sourceSha256: source.sourceSha256,
        apply: 'not_supported',
        preparation: '/admin/catalogo/familias',
      })
      expect(report.family.entries).toHaveLength(4)
      expect(report.family.entries.every((entry) => entry.state === 'missing')).toBe(true)
      expect(report.created.some((item) => item.key.startsWith('family-v2'))).toBe(false)
      expect(await ports.findOfferByCode('familia-completa-12-meses-v2')).toBeNull()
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
      'familia-completa-12-meses-v2',
      'familia-completa-mensal-v2',
    ])
    expect(blocked.every((entry) => entry.reason === 'identity-conflict')).toBe(true)
  })

  test('oferta familiar ligada a outro produto ou a outra chave fica bloqueada, como na preparação', async () => {
    const ports = fixture()
    const product = (key: string, sku: string) =>
      ProductAggregate.create({
        id: crypto.randomUUID(),
        audience: 'kids',
        sku: Sku.create(sku),
        slug: Slug.create(sku),
        name: `Produto ${key}`,
        kind: 'service',
        status: 'draft',
        metadata: { commerceModel: 'family_v2', familyCatalogKey: key },
      })
    const own = product('familia-completa', 'family-v2-familia-completa')
    const other = product('perfil-extra', 'family-v2-perfil-extra')
    await ports.products.create(own)
    await ports.products.create(other)
    const offer = (code: string, productId: string, key: string) =>
      OfferAggregate.create({
        id: crypto.randomUUID(),
        productId,
        code: Sku.create(code),
        slug: Slug.create(`family-v2-${code}`),
        name: code,
        priceCents: 29700,
        status: 'draft',
        content: { commerceModel: 'family_v2' },
        metadata: { familyCatalogKey: key },
      })
    // Aponta para o produto do perfil extra, embora o código seja do plano.
    await ports.offers.create(offer('familia-completa-mensal-v2', other.id, 'familia-completa'))
    // Produto certo, chave errada.
    await ports.offers.create(offer('familia-completa-12-meses-v2', own.id, 'perfil-extra'))
    const report = await runCatalogSeed('status', ports)
    for (const code of ['familia-completa-mensal-v2', 'familia-completa-12-meses-v2'])
      expect(report.family.entries.find((entry) => entry.code === code)).toMatchObject({
        state: 'blocked',
        reason: 'identity-conflict',
        priceMatchesSource: null,
      })
  })
})
