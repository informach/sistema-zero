import { beforeEach, describe, expect, it } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { z } from 'zod'
import { CampaignCouponService } from '../../src/application/campaign-coupon/campaign-coupon.service'
import { CreateCouponService } from '../../src/application/create-coupon/create-coupon.service'
import { CreateOfferService } from '../../src/application/create-offer/create-offer.service'
import { CreateProductService } from '../../src/application/create-product/create-product.service'
import { FamilyPricingService } from '../../src/application/family-pricing/family-pricing.service'
import { GetOfferService } from '../../src/application/get-offer/get-offer.service'
import { GetProductService } from '../../src/application/get-product/get-product.service'
import { ListCouponsService } from '../../src/application/list-coupons/list-coupons.service'
import { ListOffersService } from '../../src/application/list-offers/list-offers.service'
import { ListProductsService } from '../../src/application/list-products/list-products.service'
import { QuoteOfferService } from '../../src/application/quote-offer/quote-offer.service'
import { RedeemCouponService } from '../../src/application/redeem-coupon/redeem-coupon.service'
import { ResolveOfferEntitlementsService } from '../../src/application/resolve-offer-entitlements/resolve-offer-entitlements.service'
import { UpdateCouponService } from '../../src/application/update-coupon/update-coupon.service'
import { UpdateOfferService } from '../../src/application/update-offer/update-offer.service'
import { UpdateProductService } from '../../src/application/update-product/update-product.service'
import type { FamilyPricingRepository } from '../../src/domain/ports/family-pricing-repository.port'
import { loadEnv } from '../../src/infrastructure/config/env'
import { createServer } from '../../src/interfaces/http/server'
import {
  InMemoryCouponRepository,
  InMemoryOfferRepository,
  InMemoryProductRepository,
} from '../fakes/in-memory'

const logger = createLogger({ level: 'error', pretty: false })
const env = loadEnv({
  DATABASE_URL: 'postgres://localhost:5433/test',
  NODE_ENV: 'test',
  REQUIRE_ADMIN: 'true',
})

function build(opts: { env?: typeof env; readinessOk?: boolean } = {}) {
  const activeEnv = opts.env ?? env
  const sqlOnlyOperation = async (): Promise<never> => {
    throw new Error('Use tests/db/family-pricing.test.ts para o catálogo familiar persistido.')
  }
  const familyPricing: FamilyPricingRepository = {
    searchLibraries: sqlOnlyOperation,
    librarySource: sqlOnlyOperation,
    prepareCatalog: sqlOnlyOperation,
    createDraft: sqlOnlyOperation,
    state: sqlOnlyOperation,
    registerApproval: sqlOnlyOperation,
    revokeApproval: sqlOnlyOperation,
    publish: sqlOnlyOperation,
    withdraw: sqlOnlyOperation,
    quote: sqlOnlyOperation,
    claim: sqlOnlyOperation,
    scope: sqlOnlyOperation,
  }
  const readinessOk = opts.readinessOk ?? true
  const products = new InMemoryProductRepository()
  const offers = new InMemoryOfferRepository()
  const coupons = new InMemoryCouponRepository()
  const resolver = new ResolveOfferEntitlementsService(products)
  const createProduct = new CreateProductService(products, logger)
  const updateProduct = new UpdateProductService(products, logger, offers)
  const createOffer = new CreateOfferService(offers, products, resolver, logger)
  const updateOffer = new UpdateOfferService(offers, products, resolver, logger)
  const getOffer = new GetOfferService(offers, products, resolver, logger)
  const getProduct = new GetProductService(products, offers)
  const listProducts = new ListProductsService(products)
  const listOffers = new ListOffersService(offers, products)
  const listCoupons = new ListCouponsService(coupons)
  const quoteOffer = new QuoteOfferService(offers, coupons, products, resolver)
  const redeemCoupon = new RedeemCouponService(coupons, logger)
  const createCoupon = new CreateCouponService(coupons, offers, products, logger)
  const updateCoupon = new UpdateCouponService(coupons, offers, products, logger)
  const app = createServer({
    familyPricing: new FamilyPricingService(familyPricing, () => new Date(), false),
    env: activeEnv,
    logger,
    readiness: async () => ({
      ready: readinessOk,
      checks: { db: readinessOk ? 'ok' : 'error' },
    }),
    getOffer,
    getProduct,
    listProducts,
    listOffers,
    listCoupons,
    quoteOffer,
    redeemCoupon,
    createProduct,
    updateProduct,
    createOffer,
    updateOffer,
    createCoupon,
    updateCoupon,
    campaignCoupon: new CampaignCouponService(coupons, offers, products),
  })
  return { app, createProduct, createOffer, createCoupon }
}

function req(
  method: string,
  path: string,
  opts?: { body?: unknown; headers?: Record<string, string> },
) {
  const headers: Record<string, string> = { ...(opts?.headers ?? {}) }
  let body: string | undefined
  if (opts?.body !== undefined) {
    body = JSON.stringify(opts.body)
    headers['content-type'] = 'application/json'
  }
  return new Request(`http://localhost${path}`, { method, headers, body })
}

const ADMIN = { 'x-auth-user-role': 'admin', 'x-auth-user-status': 'active' }

describe('catalog HTTP', () => {
  it('DTOs do Admin preservam hospedagem do produto e a negativa explícita da oferta', async () => {
    const token = 'catalog-purchase-quote-test-token',
      headers = { ...ADMIN, 'x-internal-token': token }
    const built = build({
      env: loadEnv({
        DATABASE_URL: 'postgres://localhost:5433/test',
        NODE_ENV: 'test',
        REQUIRE_ADMIN: 'true',
        INTERNAL_API_TOKEN: token,
      }),
    })
    const included = { version: 1, singlePlayer: true, multiplayer: true },
      excluded = { version: 1, singlePlayer: false, multiplayer: false }
    const productResponse = await built.app.handle(
      req('POST', '/catalog/products', {
        headers,
        body: {
          audience: 'kids',
          sku: 'studio-hosting',
          slug: 'studio-hosting',
          name: 'Estúdio',
          kind: 'tool',
          status: 'active',
          fulfillment: { accessType: 'community', courseRef: 'studio', studioHosting: included },
        },
      }),
    )
    expect(productResponse.status).toBe(201)
    const productBody = await productResponse.json()
    const product = z.object({ id: z.string().uuid() }).parse(productBody)
    expect(productBody).toMatchObject({ fulfillment: { studioHosting: included } })
    const offerResponse = await built.app.handle(
      req('POST', '/catalog/offers', {
        headers,
        body: {
          productId: product.id,
          code: 'studio-offer',
          slug: 'studio-offer',
          name: 'Oferta',
          priceCents: 9700,
          status: 'active',
          accessMode: 'fixed',
          accessDurationValue: 6,
          accessDurationUnit: 'months',
          content: { studioHosting: excluded },
        },
      }),
    )
    expect(offerResponse.status).toBe(201)
    expect(await offerResponse.json()).toMatchObject({ content: { studioHosting: excluded } })
    const quote = await built.app.handle(
      req('POST', '/catalog/internal/offers/studio-offer/purchase-quote', { headers, body: {} }),
    )
    expect(quote.status).toBe(200)
    expect(await quote.json()).toMatchObject({
      purchaseFulfillment: { items: [{ fulfillment: { studioHosting: excluded } }] },
    })
    const bad = await built.app.handle(
      req('PATCH', `/catalog/products/${product.id}`, {
        headers,
        body: {
          fulfillment: {
            accessType: 'community',
            courseRef: 'studio',
            studioHosting: { ...included, version: 2 },
          },
        },
      }),
    )
    expect(bad.status).toBe(400)
  })

  it('oferta principal da página: só oferta do produto; a leitura pública traz o slug (pelo SKU)', async () => {
    const { app, createProduct, createOffer } = build()
    const base = {
      audience: 'kids' as const,
      kind: 'ebook' as const,
      status: 'active' as const,
    }
    const cade = await createProduct.execute({
      ...base,
      sku: 'cade-todo-mundo',
      slug: 'cade-pagina',
      name: 'Cadê',
      fulfillment: { accessType: 'course', courseRef: 'cade-todo-mundo' },
    })
    const outro = await createProduct.execute({
      ...base,
      sku: 'outro',
      slug: 'outro',
      name: 'Outro',
      fulfillment: { accessType: 'course', courseRef: 'outro' },
    })
    const anual = await createOffer.execute({
      productId: cade.id,
      code: 'cade-1-ano',
      slug: 'cade-1-ano',
      name: 'Cadê 1 ano',
      priceCents: 3700,
      status: 'active',
    })
    const alheia = await createOffer.execute({
      productId: outro.id,
      code: 'outro-oferta',
      slug: 'outro-oferta',
      name: 'Outro',
      priceCents: 2700,
      status: 'active',
    })
    const patch = (primaryOfferId: string | null) =>
      app.handle(
        req('PATCH', `/catalog/products/${cade.id}`, { headers: ADMIN, body: { primaryOfferId } }),
      )
    expect((await patch(alheia.id)).status).toBe(400)
    const ok = await patch(anual.id)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toMatchObject({ primaryOfferId: anual.id })
    // O funil lê pelo SKU, em rota própria: slug e SKU são espaços de nome separados.
    const pub = await app.handle(req('GET', '/catalog/products/by-sku/cade-todo-mundo'))
    expect(pub.status).toBe(200)
    expect(await pub.json()).toMatchObject({ primaryOfferSlug: 'cade-1-ano' })
    expect((await app.handle(req('GET', '/catalog/products/cade-todo-mundo'))).status).toBe(404)
    expect((await app.handle(req('GET', '/catalog/products/cade-pagina'))).status).toBe(200)

    // A principal arquivada sai da leitura pública e não trava a edição do resto do produto.
    const archived = await app.handle(
      req('PATCH', `/catalog/offers/${anual.id}`, { headers: ADMIN, body: { status: 'archived' } }),
    )
    expect(archived.status).toBe(200)
    const after = await app.handle(req('GET', '/catalog/products/by-sku/cade-todo-mundo'))
    expect(await after.json()).toMatchObject({ primaryOfferSlug: null })
    const rename = await app.handle(
      req('PATCH', `/catalog/products/${cade.id}`, {
        headers: ADMIN,
        body: { name: 'Cadê Todo Mundo', primaryOfferId: anual.id },
      }),
    )
    expect(rename.status).toBe(200)
    expect((await patch(null)).status).toBe(200)
  })

  it('oferta aceita a marca "pode ser vendida na página do produto"', async () => {
    const { app, createProduct, createOffer } = build()
    const product = await createProduct.execute({
      audience: 'kids',
      kind: 'ebook',
      status: 'active',
      sku: 'marca-pagina',
      slug: 'marca-pagina',
      name: 'Curso',
      fulfillment: { accessType: 'course', courseRef: 'marca-pagina' },
    })
    const offer = await createOffer.execute({
      productId: product.id,
      code: 'marca-pagina-6m',
      slug: 'marca-pagina-6m',
      name: 'Curso 6 meses',
      priceCents: 2700,
      status: 'active',
    })
    const res = await app.handle(
      req('PATCH', `/catalog/offers/${offer.id}`, {
        headers: ADMIN,
        body: { content: { pageSellable: true } },
      }),
    )
    expect(res.status).toBe(200)
    const pub = await app.handle(req('GET', '/catalog/offers/marca-pagina-6m'))
    expect(await pub.json()).toMatchObject({ content: { pageSellable: true } })
  })

  // Lote 13 (Famílias e Escolas): meio de pagamento limitado e o perfil extra que SOMA ao teto.
  describe('lote 13: meios de pagamento e perfil extra na oferta', () => {
    async function productWith(built: ReturnType<typeof build>) {
      return built.createProduct.execute({
        audience: 'kids',
        kind: 'ebook',
        status: 'active',
        sku: 'meios-pagamento',
        slug: 'meios-pagamento',
        name: 'Plano',
        fulfillment: { accessType: 'all_kids_courses' },
      })
    }
    const offerBody = (productId: string, over: Record<string, unknown> = {}) => ({
      productId,
      code: 'meios-6m',
      slug: 'meios-6m',
      name: 'Plano 6 meses',
      priceCents: 39900,
      pricingMode: 'one_time',
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
      status: 'active',
      ...over,
    })

    it('o campo sobrevive ao DTO e volta na leitura pública; meio desconhecido é 400', async () => {
      const built = build()
      const product = await productWith(built)
      const created = await built.app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: offerBody(product.id, { content: { paymentMethods: ['pix'], maxProfiles: 2 } }),
        }),
      )
      expect(created.status).toBe(201)
      const pub = await built.app.handle(req('GET', '/catalog/offers/meios-6m'))
      expect(await pub.json()).toMatchObject({
        content: { paymentMethods: ['pix'], maxProfiles: 2 },
      })
      for (const paymentMethods of [['dinheiro'], [], ['pix', 'pix']]) {
        const bad = await built.app.handle(
          req('POST', '/catalog/offers', {
            headers: ADMIN,
            body: offerBody(product.id, {
              code: 'meios-x',
              slug: 'meios-x',
              content: { paymentMethods },
            }),
          }),
        )
        expect(bad.status).toBe(400)
      }
    })

    it('assinatura mensal sem o cartão na lista é recusada (ninguém conseguiria pagar)', async () => {
      const built = build()
      const product = await productWith(built)
      const res = await built.app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: {
            productId: product.id,
            code: 'meios-mensal',
            slug: 'meios-mensal',
            name: 'Mensal',
            priceCents: 6990,
            pricingMode: 'subscription',
            billingIntervalMonths: 1,
            status: 'active',
            content: { paymentMethods: ['pix'] },
          },
        }),
      )
      expect(res.status).toBe(400)
    })

    it('extraProfiles vai ao fulfillment do primário; junto do maxProfiles é recusado', async () => {
      const built = build()
      const product = await productWith(built)
      const ok = await built.app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: offerBody(product.id, { content: { extraProfiles: 1 } }),
        }),
      )
      expect(ok.status).toBe(201)
      const ent = await built.app.handle(req('GET', '/catalog/offers/meios-6m/entitlements'))
      const { items } = (await ent.json()) as {
        items: {
          isPrimary: boolean
          fulfillment: { extraProfiles?: number; maxProfiles?: number }
        }[]
      }
      const primary = items.find((i) => i.isPrimary)
      expect(primary?.fulfillment.extraProfiles).toBe(1)
      expect(primary?.fulfillment.maxProfiles).toBeUndefined()
      const both = await built.app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: offerBody(product.id, {
            code: 'meios-ambos',
            slug: 'meios-ambos',
            content: { extraProfiles: 1, maxProfiles: 2 },
          }),
        }),
      )
      expect(both.status).toBe(400)
    })
  })

  it('cards do Início respeitam público, disponibilidade, publicação e local configurado', async () => {
    const { app, createProduct, createOffer } = build()
    for (const audience of ['kids', 'adult'] as const) {
      const product = await createProduct.execute({
        audience,
        sku: `card-${audience}`,
        slug: `card-${audience}`,
        name: 'Curso',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: `card-${audience}` },
      })
      for (const variant of ['active', 'draft', 'paused', 'manual', 'disabled', 'ended'] as const) {
        await createOffer.execute({
          productId: product.id,
          code: `${audience}-${variant}`,
          slug: `${audience}-${variant}`,
          name: variant,
          priceCents: 3700,
          status: variant === 'draft' || variant === 'paused' ? variant : 'active',
          ...(variant === 'ended' ? { availableUntil: new Date(Date.now() - 60_000) } : {}),
          content: {
            memberPromotion: {
              enabled: variant !== 'disabled',
              mode: 'purchase',
              location: variant === 'manual' ? 'manual' : 'parent_home',
              title: 'Curso',
              description: '',
            },
          },
        })
      }
    }
    for (const audience of ['kids', 'adult']) {
      const response = await app.handle(
        req('GET', `/catalog/member-promotions?audience=${audience}`),
      )
      expect(response.status).toBe(200)
      const body = (await response.json()) as { items: { slug: string }[] }
      expect(body.items.map((o) => o.slug)).toEqual([`${audience}-active`])
    }
    expect((await app.handle(req('GET', '/catalog/member-promotions?audience=other'))).status).toBe(
      400,
    )
  })

  it('autoria HTTP não aceita card de presente sem campanha', async () => {
    const { app, createProduct } = build()
    const product = await createProduct.execute({
      audience: 'kids',
      sku: 'gift-card',
      slug: 'gift-card',
      name: 'Curso',
      kind: 'ebook',
      status: 'active',
      fulfillment: { accessType: 'course', courseRef: 'gift-card' },
    })
    const response = await app.handle(
      req('POST', '/catalog/offers', {
        headers: ADMIN,
        body: {
          productId: product.id,
          code: 'gift-card',
          slug: 'gift-card',
          name: 'Curso',
          priceCents: 3700,
          content: {
            memberPromotion: {
              enabled: true,
              mode: 'gift',
              location: 'parent_home',
              title: 'Presente',
            },
          },
        },
      }),
    )
    expect(response.status).toBe(400)
  })
  it('termos do cupom vinculado exigem token interno e não admitem acesso com papel admin apenas', async () => {
    const tokenEnv = loadEnv({
      DATABASE_URL: 'postgres://localhost/test',
      NODE_ENV: 'test',
      REQUIRE_ADMIN: 'true',
      INTERNAL_API_TOKEN: 'qa-campaign-coupon-internal-token',
    })
    const { app } = build({ env: tokenEnv })
    const id = '11111111-1111-4111-8111-111111111111'
    const path = `/catalog/internal/coupons/${id}/campaign?campaignId=${id}&offerId=${id}&audience=kids`
    const unauthorizedHeaders: Record<string, string>[] = [
      {},
      ADMIN,
      { 'x-internal-token': 'incorrect-token-123456789' },
    ]
    for (const headers of unauthorizedHeaders)
      expect((await app.handle(req('GET', path, { headers }))).status).toBe(401)
    expect(
      (
        await app.handle(
          req('GET', path, { headers: { 'x-internal-token': tokenEnv.INTERNAL_API_TOKEN! } }),
        )
      ).status,
    ).toBe(404)
  })
  it('GET /health → ok', async () => {
    const { app } = build()
    const res = await app.handle(req('GET', '/health'))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ status: 'ok', service: 'catalog' })
  })

  describe('leitura pública da oferta', () => {
    let app: ReturnType<typeof build>['app']

    beforeEach(async () => {
      const built = build()
      app = built.app
      await built.createProduct.execute({
        audience: 'kids',
        sku: 'no-comando-da-ia',
        slug: 'no-comando-da-ia',
        name: 'No Comando da IA',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'no-comando-da-ia' },
      })
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'x',
        slug: 'x',
        name: 'X',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'x' },
      })
      // resolve o id do produto principal a partir da view
      const main = await app.handle(req('GET', '/catalog/products/no-comando-da-ia'))
      const mainView = (await main.json()) as { id: string }
      await built.createOffer.execute({
        productId: mainView.id,
        code: 'ncia-padrao',
        slug: 'no-comando-da-ia',
        name: 'Oferta padrão',
        priceCents: 3700,
        compareAtPriceCents: 9700,
        guaranteeDays: 7,
        status: 'active',
        items: [{ productId: product.id }],
      })
    })

    it('GET /catalog/offers/:slug retorna preço + inclusos com principal marcado', async () => {
      const res = await app.handle(req('GET', '/catalog/offers/no-comando-da-ia'))
      expect(res.status).toBe(200)
      const view = (await res.json()) as {
        priceCents: number
        compareAtPriceCents: number
        guaranteeDays: number
        accessMode: string
        accessDurationValue: number | null
        accessDurationUnit: string | null
        isAvailable: boolean
        includes: { productId: string; isPrimary: boolean }[]
      }
      expect(view.priceCents).toBe(3700)
      expect(view.compareAtPriceCents).toBe(9700)
      expect(view.guaranteeDays).toBe(7)
      expect(view.accessMode).toBe('lifetime')
      expect(view.accessDurationValue).toBeNull()
      expect(view.accessDurationUnit).toBeNull()
      expect(view.isAvailable).toBe(true)
      expect(view.includes.length).toBe(2)
      expect(view.includes.filter((i) => i.isPrimary)).toHaveLength(1)
    })

    it('GET /catalog/offers/:slug inexistente → 404', async () => {
      const res = await app.handle(req('GET', '/catalog/offers/nao-existe'))
      expect(res.status).toBe(404)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'OFFER_NOT_FOUND' },
      })
    })
  })

  describe('escrita admin (RBAC defesa em profundidade)', () => {
    const productBody = {
      audience: 'kids',
      sku: 'p1',
      slug: 'p1',
      name: 'P1',
      kind: 'ebook',
    }

    it('sem header de role → 401', async () => {
      const { app } = build()
      const res = await app.handle(req('POST', '/catalog/products', { body: productBody }))
      expect(res.status).toBe(401)
    })

    it('role customer → 403', async () => {
      const { app } = build()
      const res = await app.handle(
        req('POST', '/catalog/products', {
          body: productBody,
          headers: { 'x-auth-user-role': 'customer', 'x-auth-user-status': 'active' },
        }),
      )
      expect(res.status).toBe(403)
    })

    it('role admin → 201 cria o produto', async () => {
      const { app } = build()
      const res = await app.handle(
        req('POST', '/catalog/products', { body: productBody, headers: ADMIN }),
      )
      expect(res.status).toBe(201)
      const view = (await res.json()) as { sku: string; status: string }
      expect(view.sku).toBe('p1')
      expect(view.status).toBe('draft')
    })

    it('sku duplicado → 409', async () => {
      const { app } = build()
      await app.handle(req('POST', '/catalog/products', { body: productBody, headers: ADMIN }))
      const res = await app.handle(
        req('POST', '/catalog/products', { body: productBody, headers: ADMIN }),
      )
      expect(res.status).toBe(409)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'DUPLICATE_PRODUCT' },
      })
    })
  })

  describe('coerência de oferta ativa', () => {
    it('mantém o novo Desafio em rascunho com o contrato completo de 30 dias', async () => {
      const built = build()
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'desafio-primeiro-jogo',
        slug: 'desafio-primeiro-jogo',
        name: 'Desafio do Primeiro Jogo',
        kind: 'course',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'desafio-primeiro-jogo' },
      })

      const offer = await built.createOffer.execute({
        productId: product.id,
        code: 'desafio-30-dias',
        slug: 'desafio-primeiro-jogo-30-dias',
        name: 'Desafio do Primeiro Jogo — 30 dias',
        priceCents: 6700,
        pricingMode: 'one_time',
        accessMode: 'fixed',
        accessDurationValue: 30,
        accessDurationUnit: 'days',
        guaranteeDays: 7,
        status: 'draft',
        content: { allowsCoupon: true },
      })

      expect(offer).toMatchObject({
        slug: 'desafio-primeiro-jogo-30-dias',
        status: 'draft',
        priceCents: 6700,
        pricingMode: 'one_time',
        accessMode: 'fixed',
        accessDurationValue: 30,
        accessDurationUnit: 'days',
        guaranteeDays: 7,
        content: { allowsCoupon: true },
      })
      const publicRead = await built.app.handle(
        req('GET', '/catalog/offers/desafio-primeiro-jogo-30-dias'),
      )
      expect(publicRead.status).toBe(404)
    })

    it('cria prazo fixo e editar só o preço preserva a política', async () => {
      const built = build()
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'fixed-p',
        slug: 'fixed-p',
        name: 'Fixed',
        kind: 'course',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'fixed-p' },
      })
      const created = await built.app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: {
            productId: product.id,
            code: 'fixed-of',
            slug: 'fixed-of',
            name: 'Oferta por 30 dias',
            priceCents: 6700,
            pricingMode: 'one_time',
            accessMode: 'fixed',
            accessDurationValue: 30,
            accessDurationUnit: 'days',
            status: 'active',
          },
        }),
      )
      expect(created.status).toBe(201)
      const offer = (await created.json()) as {
        id: string
        accessMode: string
        accessDurationValue: number | null
        accessDurationUnit: string | null
      }
      expect(offer).toMatchObject({
        accessMode: 'fixed',
        accessDurationValue: 30,
        accessDurationUnit: 'days',
      })

      const updated = await built.app.handle(
        req('PATCH', `/catalog/offers/${offer.id}`, {
          headers: ADMIN,
          body: { priceCents: 9700 },
        }),
      )
      expect(updated.status).toBe(200)
      expect(await updated.json()).toMatchObject({
        priceCents: 9700,
        accessMode: 'fixed',
        accessDurationValue: 30,
        accessDurationUnit: 'days',
      })
    })

    it('recusa ativar prazo fixo sem duração', async () => {
      const built = build()
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'fixed-invalid-p',
        slug: 'fixed-invalid-p',
        name: 'Fixed invalid',
        kind: 'course',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'fixed-invalid-p' },
      })
      const res = await built.app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: {
            productId: product.id,
            code: 'fixed-invalid-of',
            slug: 'fixed-invalid-of',
            name: 'Oferta incompleta',
            priceCents: 6700,
            accessMode: 'fixed',
            status: 'active',
          },
        }),
      )
      expect(res.status).toBe(400)
      expect(await res.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } })
    })

    it('POST /catalog/offers ativo com produto principal em draft → 400', async () => {
      const built = build()
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'draft-main',
        slug: 'draft-main',
        name: 'Draft main',
        kind: 'ebook',
      })
      const res = await built.app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: {
            productId: product.id,
            code: 'draft-main-of',
            slug: 'draft-main-of',
            name: 'Oferta inválida',
            priceCents: 1000,
            status: 'active',
          },
        }),
      )
      expect(res.status).toBe(400)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'VALIDATION_ERROR' },
      })
    })

    it('POST /catalog/offers ativo com item sem fulfillment → 400', async () => {
      const built = build()
      const main = await built.createProduct.execute({
        audience: 'kids',
        sku: 'main-ok',
        slug: 'main-ok',
        name: 'Main OK',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'main-ok' },
      })
      const bonus = await built.createProduct.execute({
        audience: 'kids',
        sku: 'bonus-draft',
        slug: 'bonus-draft',
        name: 'Bonus Draft',
        kind: 'ebook',
      })
      const res = await built.app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: {
            productId: main.id,
            code: 'main-ok-of',
            slug: 'main-ok-of',
            name: 'Oferta com bônus inválido',
            priceCents: 1000,
            status: 'active',
            items: [{ productId: bonus.id }],
          },
        }),
      )
      expect(res.status).toBe(400)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'VALIDATION_ERROR' },
      })
    })

    it('PATCH /catalog/offers/:id para active revalida a entrega', async () => {
      const built = build()
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'draft-activation',
        slug: 'draft-activation',
        name: 'Draft Activation',
        kind: 'ebook',
      })
      const offer = await built.createOffer.execute({
        productId: product.id,
        code: 'draft-activation-of',
        slug: 'draft-activation-of',
        name: 'Oferta em rascunho',
        priceCents: 1000,
      })
      const res = await built.app.handle(
        req('PATCH', `/catalog/offers/${offer.id}`, {
          headers: ADMIN,
          body: { status: 'active' },
        }),
      )
      expect(res.status).toBe(400)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'VALIDATION_ERROR' },
      })
    })

    it('POST /catalog/offers com priceCents zero → 400', async () => {
      const built = build()
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'zero-price-p',
        slug: 'zero-price-p',
        name: 'Zero price product',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'zero-price-p' },
      })
      const res = await built.app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: {
            productId: product.id,
            code: 'zero-price-of',
            slug: 'zero-price-of',
            name: 'Oferta zero',
            priceCents: 0,
            status: 'active',
          },
        }),
      )
      expect(res.status).toBe(400)
    })
  })

  describe('cupons (desconto na oferta)', () => {
    let app: ReturnType<typeof build>['app']

    beforeEach(async () => {
      const built = build()
      app = built.app
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'ncia',
        slug: 'ncia',
        name: 'NCIA',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'ncia' },
      })
      await built.createOffer.execute({
        productId: product.id,
        code: 'ncia-of',
        slug: 'ncia',
        name: 'Oferta',
        priceCents: 3700,
        status: 'active',
        content: { allowsCoupon: true },
      })
      await app.handle(
        req('POST', '/catalog/coupons', {
          headers: ADMIN,
          body: {
            audience: 'kids',
            code: 'PROMO10',
            type: 'percent',
            percentOff: 10,
            appliesToAll: true,
          },
        }),
      )
    })

    it('quote sem cupom = preço cheio', async () => {
      const res = await app.handle(req('POST', '/catalog/offers/ncia/quote', { body: {} }))
      expect(res.status).toBe(200)
      const q = (await res.json()) as {
        priceCents: number
        discountCents: number
        finalPriceCents: number
        pricingMode: string
        billingIntervalMonths: number | null
        guaranteeDays: number | null
        accessMode: string
        accessDurationValue: number | null
        accessDurationUnit: string | null
        coupon: unknown
      }
      expect(q).toMatchObject({
        priceCents: 3700,
        discountCents: 0,
        finalPriceCents: 3700,
        pricingMode: 'one_time',
        billingIntervalMonths: null,
        guaranteeDays: null,
        accessMode: 'lifetime',
        accessDurationValue: null,
        accessDurationUnit: null,
        coupon: null,
      })
    })

    it('quote com cupom 10% (case-insensitive) aplica desconto', async () => {
      const res = await app.handle(
        req('POST', '/catalog/offers/ncia/quote', { body: { couponCode: 'promo10' } }),
      )
      expect(res.status).toBe(200)
      const q = (await res.json()) as {
        discountCents: number
        finalPriceCents: number
        coupon: { code: string }
      }
      expect(q.discountCents).toBe(370)
      expect(q.finalPriceCents).toBe(3330)
      expect(q.coupon.code).toBe('PROMO10')
    })

    it('quote com cupom em oferta com allowsCoupon=false retorna 422', async () => {
      const built = build()
      const product2 = await built.createProduct.execute({
        audience: 'kids',
        sku: 'ncia-b',
        slug: 'ncia-b',
        name: 'NCIA B',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'ncia-b' },
      })
      const offerNoCoupon = await built.createOffer.execute({
        productId: product2.id,
        code: 'ncia-of-b',
        slug: 'ncia-b',
        name: 'Oferta sem cupom',
        priceCents: 3700,
        status: 'active',
        content: { allowsCoupon: false },
      })
      await built.app.handle(
        req('POST', '/catalog/coupons', {
          headers: ADMIN,
          body: {
            audience: 'kids',
            code: 'BLOCK',
            type: 'fixed',
            amountOffCents: 500,
            appliesToAll: false,
            offerIds: [offerNoCoupon.id],
          },
        }),
      )
      const res = await built.app.handle(
        req('POST', '/catalog/offers/ncia-b/quote', { body: { couponCode: 'BLOCK' } }),
      )
      expect(res.status).toBe(422)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'COUPON_NOT_APPLICABLE' },
      })
    })

    it('quote com cupom inexistente → 404', async () => {
      const res = await app.handle(
        req('POST', '/catalog/offers/ncia/quote', { body: { couponCode: 'NOPE' } }),
      )
      expect(res.status).toBe(404)
    })

    it('criar cupom sem role admin → 401', async () => {
      const res = await app.handle(
        req('POST', '/catalog/coupons', {
          body: {
            audience: 'kids',
            code: 'X',
            type: 'percent',
            percentOff: 5,
            appliesToAll: true,
          },
        }),
      )
      expect(res.status).toBe(401)
    })

    it('quote com cupom que ZERA o preço → 422 (cobrança de R$ 0,00 não existe)', async () => {
      await app.handle(
        req('POST', '/catalog/coupons', {
          headers: ADMIN,
          body: {
            audience: 'kids',
            code: 'ZERA',
            type: 'percent',
            percentOff: 100,
            appliesToAll: true,
          },
        }),
      )
      const res = await app.handle(
        req('POST', '/catalog/offers/ncia/quote', { body: { couponCode: 'ZERA' } }),
      )
      expect(res.status).toBe(422)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'COUPON_NOT_APPLICABLE' },
      })
    })

    it('redeem incrementa e respeita o limite de usos', async () => {
      await app.handle(
        req('POST', '/catalog/coupons', {
          headers: ADMIN,
          body: {
            audience: 'kids',
            code: 'ONCE',
            type: 'fixed',
            amountOffCents: 500,
            appliesToAll: true,
            maxRedemptions: 1,
          },
        }),
      )
      const first = await app.handle(req('POST', '/catalog/coupons/once/redeem', { body: {} }))
      expect(first.status).toBe(200)
      const second = await app.handle(req('POST', '/catalog/coupons/once/redeem', { body: {} }))
      expect(second.status).toBe(422)
      expect((await second.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'COUPON_EXHAUSTED' },
      })
    })

    it('redeem com idempotency-key repetida não duplica a contagem', async () => {
      await app.handle(
        req('POST', '/catalog/coupons', {
          headers: ADMIN,
          body: {
            audience: 'kids',
            code: 'ONCE',
            type: 'fixed',
            amountOffCents: 500,
            appliesToAll: true,
            maxRedemptions: 1,
          },
        }),
      )
      const key = 'payment-1'
      const first = await app.handle(
        req('POST', '/catalog/coupons/once/redeem', {
          headers: { 'idempotency-key': key },
        }),
      )
      expect(first.status).toBe(200)
      const second = await app.handle(
        req('POST', '/catalog/coupons/once/redeem', {
          headers: { 'idempotency-key': key },
        }),
      )
      expect(second.status).toBe(200)
      const third = await app.handle(
        req('POST', '/catalog/coupons/once/redeem', {
          headers: { 'idempotency-key': 'payment-2' },
        }),
      )
      expect(third.status).toBe(422)
      expect((await third.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'COUPON_EXHAUSTED' },
      })
    })

    it('idempotency-key não converte falha em sucesso no retry de cupom inativo', async () => {
      await app.handle(
        req('POST', '/catalog/coupons', {
          headers: ADMIN,
          body: {
            audience: 'kids',
            code: 'BLOCKED',
            type: 'fixed',
            amountOffCents: 500,
            appliesToAll: true,
            status: 'inactive',
          },
        }),
      )
      const key = 'payment-inactive'
      const first = await app.handle(
        req('POST', '/catalog/coupons/blocked/redeem', {
          headers: { 'idempotency-key': key },
          body: {},
        }),
      )
      expect(first.status).toBe(422)
      expect((await first.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'COUPON_EXHAUSTED' },
      })
      const second = await app.handle(
        req('POST', '/catalog/coupons/blocked/redeem', {
          headers: { 'idempotency-key': key },
          body: {},
        }),
      )
      expect(second.status).toBe(422)
      expect((await second.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'COUPON_EXHAUSTED' },
      })
    })
  })

  describe('leitura admin (listagens paginadas)', () => {
    async function seed(built: ReturnType<typeof build>) {
      const p1 = await built.createProduct.execute({
        audience: 'kids',
        sku: 'curso-ia',
        slug: 'curso-ia',
        name: 'Curso de IA',
        kind: 'course',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'curso-ia' },
      })
      const p2 = await built.createProduct.execute({
        audience: 'kids',
        sku: 'ebook-ia',
        slug: 'ebook-ia',
        name: 'Ebook de IA',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'ebook-ia' },
      })
      await built.createOffer.execute({
        productId: p1.id,
        code: 'curso-of',
        slug: 'curso-of',
        name: 'Oferta do curso',
        priceCents: 19700,
        status: 'active',
        items: [{ productId: p2.id }],
      })
      await built.app.handle(
        req('POST', '/catalog/coupons', {
          headers: ADMIN,
          body: {
            audience: 'kids',
            code: 'BLACK',
            type: 'percent',
            percentOff: 50,
            appliesToAll: true,
          },
        }),
      )
      return { p1, p2 }
    }

    it('GET /catalog/admin/products sem role → 401', async () => {
      const res = await build().app.handle(req('GET', '/catalog/admin/products'))
      expect(res.status).toBe(401)
    })

    it('GET /catalog/admin/products (admin) lista paginado', async () => {
      const built = build()
      await seed(built)
      const res = await built.app.handle(req('GET', '/catalog/admin/products', { headers: ADMIN }))
      expect(res.status).toBe(200)
      const page = (await res.json()) as {
        items: { slug: string; status: string }[]
        total: number
        limit: number
        offset: number
      }
      expect(page.total).toBe(2)
      expect(page.items.length).toBe(2)
      expect(page.limit).toBe(20)
    })

    it('GET /catalog/admin/products?status=active filtra', async () => {
      const built = build()
      await seed(built)
      const res = await built.app.handle(
        req('GET', '/catalog/admin/products?status=active', { headers: ADMIN }),
      )
      const page = (await res.json()) as { items: { slug: string }[]; total: number }
      expect(page.total).toBe(2)
      expect(page.items.map((item) => item.slug).sort()).toEqual(['curso-ia', 'ebook-ia'])
    })

    it('GET /catalog/admin/products?q=ebook busca por nome/slug', async () => {
      const built = build()
      await seed(built)
      const res = await built.app.handle(
        req('GET', '/catalog/admin/products?q=ebook', { headers: ADMIN }),
      )
      const page = (await res.json()) as { items: { slug: string }[]; total: number }
      expect(page.total).toBe(1)
      expect(page.items[0]?.slug).toBe('ebook-ia')
    })

    it('GET /catalog/admin/offers anexa o nome do produto e os itens extras', async () => {
      const built = build()
      const { p1, p2 } = await seed(built)
      const res = await built.app.handle(req('GET', '/catalog/admin/offers', { headers: ADMIN }))
      expect(res.status).toBe(200)
      const page = (await res.json()) as {
        items: {
          productId: string
          productName: string | null
          isAvailable: boolean
          items: { productId: string; sortOrder: number }[]
        }[]
        total: number
      }
      expect(page.total).toBe(1)
      expect(page.items[0]?.productId).toBe(p1.id)
      expect(page.items[0]?.productName).toBe('Curso de IA')
      expect(page.items[0]?.isAvailable).toBe(true)
      // O painel edita a oferta enviando a coleção inteira — a view PRECISA dos itens.
      expect(page.items[0]?.items).toEqual([{ productId: p2.id, sortOrder: 0 }])
    })

    it('GET /catalog/admin/products/:id devolve a view completa (fulfillment/components)', async () => {
      const built = build()
      const { p1 } = await seed(built)
      const res = await built.app.handle(
        req('GET', `/catalog/admin/products/${p1.id}`, { headers: ADMIN }),
      )
      expect(res.status).toBe(200)
      const view = (await res.json()) as {
        id: string
        slug: string
        components: unknown[]
        fulfillment: unknown
      }
      expect(view.id).toBe(p1.id)
      expect(view.slug).toBe('curso-ia')
      expect(Array.isArray(view.components)).toBe(true)
    })

    it('GET /catalog/admin/products/:id inexistente ou malformado → 404', async () => {
      const built = build()
      await seed(built)
      const missing = await built.app.handle(
        req('GET', '/catalog/admin/products/00000000-0000-0000-0000-000000000000', {
          headers: ADMIN,
        }),
      )
      expect(missing.status).toBe(404)
      const malformed = await built.app.handle(
        req('GET', '/catalog/admin/products/nao-uuid', { headers: ADMIN }),
      )
      expect(malformed.status).toBe(404)
    })

    it('GET /catalog/admin/products/:id sem role → 401', async () => {
      const built = build()
      const { p1 } = await seed(built)
      const res = await built.app.handle(req('GET', `/catalog/admin/products/${p1.id}`))
      expect(res.status).toBe(401)
    })

    it('GET /catalog/admin/coupons lista cupons (role customer → 403)', async () => {
      const built = build()
      await seed(built)
      const ok = await built.app.handle(req('GET', '/catalog/admin/coupons', { headers: ADMIN }))
      const page = (await ok.json()) as { items: { code: string }[]; total: number }
      expect(page.total).toBe(1)
      expect(page.items[0]?.code).toBe('BLACK')

      const denied = await built.app.handle(
        req('GET', '/catalog/admin/coupons', {
          headers: { 'x-auth-user-role': 'customer', 'x-auth-user-status': 'active' },
        }),
      )
      expect(denied.status).toBe(403)
    })
  })

  describe('ciclo indireto de combos (barrado na escrita)', () => {
    it('PATCH que fecharia A→B→A → 400 (a oferta resolveria para zero entregáveis)', async () => {
      const built = build()
      const leaf = await built.createProduct.execute({
        audience: 'kids',
        sku: 'folha',
        slug: 'folha',
        name: 'Folha',
        kind: 'ebook',
      })
      const a = await built.createProduct.execute({
        audience: 'kids',
        sku: 'combo-a',
        slug: 'combo-a',
        name: 'Combo A',
        kind: 'bundle',
        components: [{ componentProductId: leaf.id, isPrimary: true }],
      })
      const b = await built.createProduct.execute({
        audience: 'kids',
        sku: 'combo-b',
        slug: 'combo-b',
        name: 'Combo B',
        kind: 'bundle',
        components: [{ componentProductId: a.id, isPrimary: true }],
      })
      // A passa a incluir B, que já inclui A → ciclo indireto.
      const res = await built.app.handle(
        req('PATCH', `/catalog/products/${a.id}`, {
          headers: ADMIN,
          body: { components: [{ componentProductId: b.id, isPrimary: true }] },
        }),
      )
      expect(res.status).toBe(400)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'VALIDATION_ERROR' },
      })
      // O grafo continua íntegro: A segue com a folha como componente.
      const view = await built.app.handle(
        req('GET', `/catalog/admin/products/${a.id}`, { headers: ADMIN }),
      )
      const body = (await view.json()) as {
        components: { productId: string; sortOrder: number; isPrimary: boolean }[]
      }
      expect(body.components).toEqual([{ productId: leaf.id, sortOrder: 0, isPrimary: true }])
    })
  })

  describe('micro-cache das leituras públicas', () => {
    const cacheEnv = loadEnv({
      DATABASE_URL: 'postgres://localhost:5433/test',
      NODE_ENV: 'test',
      REQUIRE_ADMIN: 'true',
      PUBLIC_CACHE_TTL_MS: '60000',
    })

    it('GET público atualiza no write e quote segue autoritativa (sem cache)', async () => {
      const built = build({ env: cacheEnv })
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'cache-p',
        slug: 'cache-p',
        name: 'Produto cacheado',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'cache-p' },
      })
      const offer = await built.createOffer.execute({
        productId: product.id,
        code: 'cache-of',
        slug: 'cache-of',
        name: 'Oferta cacheada',
        priceCents: 3700,
        status: 'active',
      })

      // Popula o cache.
      const first = await built.app.handle(req('GET', '/catalog/offers/cache-of'))
      expect(((await first.json()) as { priceCents: number }).priceCents).toBe(3700)

      // Edita o preço via admin.
      const patch = await built.app.handle(
        req('PATCH', `/catalog/offers/${offer.id}`, {
          headers: ADMIN,
          body: { priceCents: 5000 },
        }),
      )
      expect(patch.status).toBe(200)

      // Com invalidação imediata em escrita, o valor não fica stale após PATCH.
      const cached = await built.app.handle(req('GET', '/catalog/offers/cache-of'))
      expect(((await cached.json()) as { priceCents: number }).priceCents).toBe(5000)

      // ...mas a quote (gate de cobrança) NUNCA é cacheada: já cobra o preço novo.
      const quote = await built.app.handle(
        req('POST', '/catalog/offers/cache-of/quote', { body: {} }),
      )
      expect(((await quote.json()) as { finalPriceCents: number }).finalPriceCents).toBe(5000)
    })

    it('no env de teste (sem TTL explícito) o cache fica desligado', async () => {
      const built = build()
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'no-cache-p',
        slug: 'no-cache-p',
        name: 'Sem cache',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'no-cache-p' },
      })
      const offer = await built.createOffer.execute({
        productId: product.id,
        code: 'no-cache-of',
        slug: 'no-cache-of',
        name: 'Oferta sem cache',
        priceCents: 1000,
        status: 'active',
      })
      await built.app.handle(req('GET', '/catalog/offers/no-cache-of'))
      await built.app.handle(
        req('PATCH', `/catalog/offers/${offer.id}`, { headers: ADMIN, body: { priceCents: 2000 } }),
      )
      const res = await built.app.handle(req('GET', '/catalog/offers/no-cache-of'))
      expect(((await res.json()) as { priceCents: number }).priceCents).toBe(2000)
    })
  })

  describe('disponibilidade da oferta (M1)', () => {
    it('quote de oferta pausada → 409 OFFER_NOT_AVAILABLE (não gera preço a cobrar)', async () => {
      const built = build()
      const product = await built.createProduct.execute({
        audience: 'adult',
        sku: 'paused-p',
        slug: 'paused-p',
        name: 'P',
        kind: 'ebook',
        status: 'active',
        // Chave-mestra: entrega "todos os cursos" não leva courseRef.
        fulfillment: { accessType: 'all_courses' },
      })
      await built.createOffer.execute({
        productId: product.id,
        code: 'paused-of',
        slug: 'paused-of',
        name: 'Oferta pausada',
        priceCents: 3700,
        status: 'paused',
      })
      const res = await built.app.handle(
        req('POST', '/catalog/offers/paused-of/quote', { body: {} }),
      )
      expect(res.status).toBe(409)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'OFFER_NOT_AVAILABLE' },
      })
    })

    it('quote revalida produto principal alterado após ativação', async () => {
      const built = build()
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'quote-main-p',
        slug: 'quote-main-p',
        name: 'Produto principal',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'quote-main-p' },
      })
      await built.createOffer.execute({
        productId: product.id,
        code: 'quote-main-of',
        slug: 'quote-main-of',
        name: 'Oferta com produto principal',
        priceCents: 3700,
        status: 'active',
      })

      const patch = await built.app.handle(
        req('PATCH', `/catalog/products/${product.id}`, {
          headers: ADMIN,
          body: { status: 'archived', fulfillment: null },
        }),
      )
      expect(patch.status).toBe(200)

      const res = await built.app.handle(
        req('POST', '/catalog/offers/quote-main-of/quote', { body: {} }),
      )
      expect(res.status).toBe(409)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'OFFER_NOT_AVAILABLE' },
      })
    })

    it('quote revalida produtos inclusos alterados após ativação', async () => {
      const built = build()
      const main = await built.createProduct.execute({
        audience: 'kids',
        sku: 'quote-items-main',
        slug: 'quote-items-main',
        name: 'Principal',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'quote-items-main' },
      })
      const bonus = await built.createProduct.execute({
        audience: 'kids',
        sku: 'quote-items-bonus',
        slug: 'quote-items-bonus',
        name: 'Bonus',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'quote-items-bonus' },
      })
      await built.createOffer.execute({
        productId: main.id,
        code: 'quote-items-of',
        slug: 'quote-items-of',
        name: 'Oferta com bonus',
        priceCents: 3700,
        status: 'active',
        items: [{ productId: bonus.id }],
      })

      const patch = await built.app.handle(
        req('PATCH', `/catalog/products/${bonus.id}`, {
          headers: ADMIN,
          body: { status: 'archived', fulfillment: null },
        }),
      )
      expect(patch.status).toBe(200)

      const res = await built.app.handle(
        req('POST', '/catalog/offers/quote-items-of/quote', { body: {} }),
      )
      expect(res.status).toBe(409)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'OFFER_NOT_AVAILABLE' },
      })
    })
  })

  // O teto de perfis kids vive na OFERTA (`OfferContent.maxProfiles`) e é injetado no
  // fulfillment do entitlement PRIMÁRIO em /entitlements — é o que o members congela no
  // snapshot e o auth lê ao criar perfil. Trava o contrato cross-package.
  describe('entitlements: maxProfiles (teto de perfis kids)', () => {
    async function seedKidsOffer(opts: {
      offerMaxProfiles?: number
      productMaxProfiles?: number
      withBonus?: boolean
    }) {
      const built = build()
      const main = await built.createProduct.execute({
        audience: 'kids',
        sku: 'kids-main',
        slug: 'kids-main',
        name: 'Plano Kids',
        kind: 'ebook',
        status: 'active',
        // `productMaxProfiles` simula uma linha LEGADA (campo gravado quando o teto
        // ainda morava no produto) — passado direto no service, pois o DTO HTTP já
        // não aceita o campo. Deve ser DESCARTADO na resolução.
        fulfillment: {
          accessType: 'all_kids_courses',
          ...(opts.productMaxProfiles ? { maxProfiles: opts.productMaxProfiles } : {}),
        },
      })
      let bonusId: string | undefined
      if (opts.withBonus) {
        const bonus = await built.createProduct.execute({
          audience: 'kids',
          sku: 'kids-bonus',
          slug: 'kids-bonus',
          name: 'Bônus',
          kind: 'ebook',
          status: 'active',
          fulfillment: { accessType: 'course', courseRef: 'kids-bonus' },
        })
        bonusId = bonus.id
      }
      await built.createOffer.execute({
        productId: main.id,
        code: 'kids-of',
        slug: 'kids-of',
        name: 'Plano N Perfis',
        priceCents: 9700,
        status: 'active',
        content: opts.offerMaxProfiles ? { maxProfiles: opts.offerMaxProfiles } : null,
        items: bonusId ? [{ productId: bonusId }] : undefined,
      })
      return built
    }

    async function entitlementsOf(built: ReturnType<typeof build>) {
      const res = await built.app.handle(req('GET', '/catalog/offers/kids-of/entitlements'))
      expect(res.status).toBe(200)
      return (await res.json()) as {
        accessMode: string
        accessDurationValue: number | null
        accessDurationUnit: string | null
        items: {
          isPrimary: boolean
          fulfillment: { accessType: string; maxProfiles?: number } | null
        }[]
      }
    }

    it('injeta o maxProfiles da OFERTA no fulfillment do item primário', async () => {
      const built = await seedKidsOffer({ offerMaxProfiles: 4 })
      const result = await entitlementsOf(built)
      expect(result).toMatchObject({
        accessMode: 'lifetime',
        accessDurationValue: null,
        accessDurationUnit: null,
      })
      const { items } = result
      expect(items.find((i) => i.isPrimary)?.fulfillment?.maxProfiles).toBe(4)
    })

    it('prazo divulgado: null sem o campo (a oferta vitalícia não pode ter)', async () => {
      const built = await seedKidsOffer({ offerMaxProfiles: 2 })
      const result = (await entitlementsOf(built)) as { advertisedAccessDays?: number | null }
      expect(result.advertisedAccessDays).toBeNull()
    })

    it('prazo divulgado: exposto em /entitlements e no content da leitura pública', async () => {
      const built = build()
      const main = await built.createProduct.execute({
        audience: 'kids',
        sku: 'cade-main',
        slug: 'cade-main',
        name: 'Cadê',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'cade-todo-mundo' },
      })
      await built.createOffer.execute({
        productId: main.id,
        code: 'cade-15',
        slug: 'cade-15',
        name: 'Cadê 15 dias',
        priceCents: 3700,
        status: 'active',
        accessMode: 'fixed',
        accessDurationValue: 15,
        accessDurationUnit: 'days',
        content: { advertisedAccessDays: 7 },
      })
      const ent = await built.app.handle(req('GET', '/catalog/offers/cade-15/entitlements'))
      expect(((await ent.json()) as { advertisedAccessDays: number }).advertisedAccessDays).toBe(7)
      const pub = await built.app.handle(req('GET', '/catalog/offers/cade-15'))
      expect(
        ((await pub.json()) as { content: { advertisedAccessDays: number } }).content
          .advertisedAccessDays,
      ).toBe(7)
    })

    it('oferta SEM maxProfiles → nenhum item carrega o campo', async () => {
      const built = await seedKidsOffer({})
      const { items } = await entitlementsOf(built)
      for (const it of items) expect(it.fulfillment?.maxProfiles).toBeUndefined()
    })

    it('a OFERTA vence: sobrescreve o maxProfiles LEGADO do produto', async () => {
      const built = await seedKidsOffer({ offerMaxProfiles: 3, productMaxProfiles: 99 })
      const { items } = await entitlementsOf(built)
      expect(items.find((i) => i.isPrimary)?.fulfillment?.maxProfiles).toBe(3)
    })

    it('maxProfiles LEGADO no produto, oferta sem o campo → descartado (não vaza 99)', async () => {
      const built = await seedKidsOffer({ productMaxProfiles: 99 })
      const { items } = await entitlementsOf(built)
      expect(items.find((i) => i.isPrimary)?.fulfillment?.maxProfiles).toBeUndefined()
    })

    it('só o primário recebe o teto — itens-bônus (não-primários) ficam sem', async () => {
      const built = await seedKidsOffer({ offerMaxProfiles: 4, withBonus: true })
      const { items } = await entitlementsOf(built)
      const nonPrimary = items.filter((i) => !i.isPrimary)
      expect(nonPrimary.length).toBeGreaterThan(0)
      for (const it of nonPrimary) expect(it.fulfillment?.maxProfiles).toBeUndefined()
    })
  })

  describe('readiness (/readyz)', () => {
    it('banco ok → 200 ready', async () => {
      const { app } = build()
      const res = await app.handle(req('GET', '/readyz'))
      expect(res.status).toBe(200)
      expect((await res.json()) as { status: string }).toMatchObject({ status: 'ready' })
    })

    it('banco fora → 503 unavailable', async () => {
      const { app } = build({ readinessOk: false })
      const res = await app.handle(req('GET', '/readyz'))
      expect(res.status).toBe(503)
      expect((await res.json()) as { checks: { db: string } }).toMatchObject({
        checks: { db: 'error' },
      })
    })
  })

  describe('leitura pública sanitizada', () => {
    async function seedPublic(built: ReturnType<typeof build>) {
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'pub',
        slug: 'pub',
        name: 'Público',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'curso-secreto' },
        metadata: { interno: true },
      })
      await built.createProduct.execute({
        audience: 'kids',
        sku: 'rascunho',
        slug: 'rascunho',
        name: 'Rascunho',
        kind: 'ebook',
      })
      await built.createOffer.execute({
        productId: product.id,
        code: 'pub-of',
        slug: 'pub-of',
        name: 'Oferta pública',
        priceCents: 3700,
        status: 'active',
      })
      await built.createOffer.execute({
        productId: product.id,
        code: 'rasc-of',
        slug: 'rasc-of',
        name: 'Oferta rascunho',
        priceCents: 9900,
      })
      return product
    }

    it('GET /catalog/products/:slug NÃO expõe fulfillment/metadata/components/version', async () => {
      const built = build()
      await seedPublic(built)
      const res = await built.app.handle(req('GET', '/catalog/products/pub'))
      expect(res.status).toBe(200)
      const view = (await res.json()) as Record<string, unknown>
      expect(view.slug).toBe('pub')
      expect(view.name).toBe('Público')
      expect('fulfillment' in view).toBe(false)
      expect('metadata' in view).toBe(false)
      expect('components' in view).toBe(false)
      expect('version' in view).toBe(false)
    })

    it('produto draft é inexistente ao público → 404', async () => {
      const built = build()
      await seedPublic(built)
      const res = await built.app.handle(req('GET', '/catalog/products/rascunho'))
      expect(res.status).toBe(404)
    })

    it('oferta draft é inexistente ao público → 404 (paused segue legível)', async () => {
      const built = build()
      const product = await seedPublic(built)
      const draft = await built.app.handle(req('GET', '/catalog/offers/rasc-of'))
      expect(draft.status).toBe(404)

      await built.createOffer.execute({
        productId: product.id,
        code: 'paused-of2',
        slug: 'paused-of2',
        name: 'Oferta pausada',
        priceCents: 1000,
        status: 'active',
      })
      // pausa via PATCH admin (transição active → paused)
      const offers = await built.app.handle(req('GET', '/catalog/admin/offers', { headers: ADMIN }))
      const page = (await offers.json()) as { items: { id: string; slug: string }[] }
      const paused = page.items.find((o) => o.slug === 'paused-of2')
      await built.app.handle(
        req('PATCH', `/catalog/offers/${paused?.id}`, {
          headers: ADMIN,
          body: { status: 'paused' },
        }),
      )
      const res = await built.app.handle(req('GET', '/catalog/offers/paused-of2'))
      expect(res.status).toBe(200)
    })

    it('GET /catalog/offers/:slug aceita UUID como fallback (consumo do fiscal via metadata.offerId)', async () => {
      const built = build()
      await seedPublic(built)
      const offers = await built.app.handle(req('GET', '/catalog/admin/offers', { headers: ADMIN }))
      const page = (await offers.json()) as { items: { id: string; slug: string }[] }
      const active = page.items.find((o) => o.slug === 'pub-of')
      const draft = page.items.find((o) => o.slug === 'rasc-of')

      const byId = await built.app.handle(req('GET', `/catalog/offers/${active?.id}`))
      expect(byId.status).toBe(200)
      const view = (await byId.json()) as { slug: string }
      expect(view.slug).toBe('pub-of')

      // Mesma regra do slug: draft por UUID também é 404 público.
      const draftById = await built.app.handle(req('GET', `/catalog/offers/${draft?.id}`))
      expect(draftById.status).toBe(404)

      // Não-slug e não-UUID → 404 limpo (sem 22P02/500 do cast de uuid).
      const garbage = await built.app.handle(req('GET', '/catalog/offers/nao-existe-nem-e-uuid'))
      expect(garbage.status).toBe(404)
    })
  })

  describe('token interno (defesa em profundidade)', () => {
    const TOKEN = 'token-interno-de-teste-catalogo'
    const tokenEnv = loadEnv({
      DATABASE_URL: 'postgres://localhost:5433/test',
      NODE_ENV: 'test',
      REQUIRE_ADMIN: 'true',
      INTERNAL_API_TOKEN: TOKEN,
    })

    function buildWithToken() {
      return build({ env: tokenEnv })
    }

    async function seedOffer(built: ReturnType<typeof build>) {
      const product = await built.createProduct.execute({
        audience: 'kids',
        sku: 'tok',
        slug: 'tok',
        name: 'Tok',
        kind: 'ebook',
        status: 'active',
        fulfillment: { accessType: 'course', courseRef: 'tok' },
      })
      await built.createOffer.execute({
        productId: product.id,
        code: 'tok-of',
        slug: 'tok-of',
        name: 'Oferta',
        priceCents: 3700,
        status: 'active',
      })
    }

    it('entitlements sem token → 401; com token → 200 com fulfillment', async () => {
      const built = buildWithToken()
      await seedOffer(built)
      const denied = await built.app.handle(req('GET', '/catalog/offers/tok-of/entitlements'))
      expect(denied.status).toBe(401)

      const wrong = await built.app.handle(
        req('GET', '/catalog/offers/tok-of/entitlements', {
          headers: { 'x-internal-token': 'token-errado-mas-com-16-chars' },
        }),
      )
      expect(wrong.status).toBe(401)

      const ok = await built.app.handle(
        req('GET', '/catalog/offers/tok-of/entitlements', {
          headers: { 'x-internal-token': TOKEN },
        }),
      )
      expect(ok.status).toBe(200)
      const body = (await ok.json()) as { items: { fulfillment: unknown }[] }
      expect(body.items[0]?.fulfillment).toMatchObject({ accessType: 'course' })
    })

    it('redeem sem token → 401 (não queima contador); com token → 200', async () => {
      const built = buildWithToken()
      await built.createCoupon.execute({
        audience: 'kids',
        code: 'TOK5',
        type: 'fixed',
        amountOffCents: 500,
        appliesToAll: true,
        maxRedemptions: 1,
      })
      const denied = await built.app.handle(
        req('POST', '/catalog/coupons/tok5/redeem', { body: {} }),
      )
      expect(denied.status).toBe(401)

      const ok = await built.app.handle(
        req('POST', '/catalog/coupons/tok5/redeem', {
          body: {},
          headers: { 'x-internal-token': TOKEN },
        }),
      )
      expect(ok.status).toBe(200)
    })

    it('escrita/leitura admin sem token → 401 mesmo com role admin; com token → passa', async () => {
      const built = buildWithToken()
      const body = {
        audience: 'kids',
        sku: 'p-tok',
        slug: 'p-tok',
        name: 'P',
        kind: 'ebook',
      }
      const denied = await built.app.handle(
        req('POST', '/catalog/products', { body, headers: ADMIN }),
      )
      expect(denied.status).toBe(401)

      const deniedRead = await built.app.handle(
        req('GET', '/catalog/admin/products', { headers: ADMIN }),
      )
      expect(deniedRead.status).toBe(401)

      const ok = await built.app.handle(
        req('POST', '/catalog/products', {
          body,
          headers: { ...ADMIN, 'x-internal-token': TOKEN },
        }),
      )
      expect(ok.status).toBe(201)

      const okRead = await built.app.handle(
        req('GET', '/catalog/admin/products', {
          headers: { ...ADMIN, 'x-internal-token': TOKEN },
        }),
      )
      expect(okRead.status).toBe(200)
    })

    it('rotas públicas (leitura/quote) NÃO exigem o token', async () => {
      const built = buildWithToken()
      await seedOffer(built)
      const offer = await built.app.handle(req('GET', '/catalog/offers/tok-of'))
      expect(offer.status).toBe(200)
      const quote = await built.app.handle(
        req('POST', '/catalog/offers/tok-of/quote', { body: {} }),
      )
      expect(quote.status).toBe(200)
    })
  })

  describe('validação uuid nas bordas', () => {
    it('PATCH /catalog/products/:id não-uuid → 404 (não 500 do 22P02)', async () => {
      const { app } = build()
      const res = await app.handle(
        req('PATCH', '/catalog/products/nao-uuid', { headers: ADMIN, body: { name: 'X' } }),
      )
      expect(res.status).toBe(404)
      expect((await res.json()) as { error: { code: string } }).toMatchObject({
        error: { code: 'PRODUCT_NOT_FOUND' },
      })
    })

    it('PATCH /catalog/offers/:id e /catalog/coupons/:id não-uuid → 404', async () => {
      const { app } = build()
      const offer = await app.handle(
        req('PATCH', '/catalog/offers/nao-uuid', { headers: ADMIN, body: { name: 'X' } }),
      )
      expect(offer.status).toBe(404)
      const coupon = await app.handle(
        req('PATCH', '/catalog/coupons/nao-uuid', { headers: ADMIN, body: { status: 'inactive' } }),
      )
      expect(coupon.status).toBe(404)
    })

    it('POST /catalog/offers com productId não-uuid → 400 na borda', async () => {
      const { app } = build()
      const res = await app.handle(
        req('POST', '/catalog/offers', {
          headers: ADMIN,
          body: { productId: 'nao-uuid', code: 'x', slug: 'x', name: 'X', priceCents: 100 },
        }),
      )
      expect(res.status).toBe(400)
    })

    it('GET /catalog/admin/offers?productId=não-uuid → 400 na borda', async () => {
      const { app } = build()
      const res = await app.handle(
        req('GET', '/catalog/admin/offers?productId=nao-uuid', { headers: ADMIN }),
      )
      expect(res.status).toBe(400)
    })
  })
})
