import { describe, expect, test } from 'bun:test'
import {
  CODE_PLAN_OFFER_SLUG_PREFIX,
  CODE_PLAN_PRODUCT_SKU,
  EXTRA_PROFILE_PRODUCT_SKU,
  FAMILY_PLAN_PRODUCT_SKUS,
} from '@sistemazero/core/family-tier'
import { createLogger } from '@sistemazero/core/logging'
import { CATALOG_SEED_OFFERS, CATALOG_SEED_PRODUCTS } from '../../scripts/catalog-seed-definitions'
import { parseCatalogSeedArgs, runCatalogSeed } from '../../scripts/catalog-seed-plan'
import { CreateOfferService } from '../../src/application/create-offer/create-offer.service'
import { CreateProductService } from '../../src/application/create-product/create-product.service'
import { GetOfferService } from '../../src/application/get-offer/get-offer.service'
import { ResolveOfferEntitlementsService } from '../../src/application/resolve-offer-entitlements/resolve-offer-entitlements.service'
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

describe('explicit, non-destructive Catalog seed', () => {
  test('strict arguments default to planning and never accept force/reseed', () => {
    expect(parseCatalogSeedArgs([])).toBe('plan')
    for (const mode of ['plan', 'status', 'apply'] as const)
      expect(parseCatalogSeedArgs([mode])).toBe(mode)
    for (const args of [
      ['--apply'],
      ['apply', '--force'],
      ['--force'],
      ['reseed'],
      ['status', 'apply'],
    ])
      expect(() => parseCatalogSeedArgs(args)).toThrow()
  })
  test('plan/status expose active offers and references without any write', async () => {
    const ports = fixture()
    for (const mode of ['plan', 'status'] as const) {
      const report = await runCatalogSeed(mode, ports)
      expect(report.created).toEqual([])
      expect(report.before.products).toHaveLength(22)
      expect(report.before.offers).toHaveLength(16)
      expect(report.before.offers.every((o) => o.state === 'missing')).toBe(true)
      expect(report.before.courseContentVerified).toBe(false)
    }
    expect((await ports.products.list({ limit: 100, offset: 0 })).total).toBe(0)
    expect((await ports.offers.list({ limit: 100, offset: 0 })).total).toBe(0)
    expect(
      CATALOG_SEED_OFFERS.find((o) => o.slug === 'comunidade-dos-criadores-adulto-anual'),
    ).toMatchObject({
      priceCents: 97000,
      compareAtPriceCents: 116400,
      status: 'active',
      billingIntervalMonths: 12,
    })
    expect(
      CATALOG_SEED_OFFERS.find((o) => o.slug === 'desafio-primeiro-jogo-30-dias')?.status,
    ).toBe('draft')
    expect(
      CATALOG_SEED_OFFERS.find((o) => o.slug === 'desafio-primeiro-jogo-adulto-30-dias'),
    ).toMatchObject({
      priceCents: 6700,
      status: 'active',
      accessMode: 'fixed',
      // 6 meses desde 27/11/2026 (prazo único das compras avulsas; antes, 30 dias).
      accessDurationValue: 6,
      accessDurationUnit: 'months',
      items: [{ productSku: 'adult-mural-dos-criadores' }],
    })
    for (const slug of ['estudio-completo', 'pensa', 'pinta', 'molda'])
      expect(CATALOG_SEED_OFFERS.find((o) => o.slug === slug)).toMatchObject({
        accessMode: 'fixed',
        accessDurationValue: 6,
        accessDurationUnit: 'months',
      })
    expect(CATALOG_SEED_OFFERS.find((o) => o.slug === 'desafio-primeiro-jogo')?.status).toBe(
      'paused',
    )
  })
  test('applies real domain validation, resolves seven bundle deliveries and is idempotent', async () => {
    const ports = fixture()
    const first = await runCatalogSeed('apply', ports)
    expect(first.outcome).toBe('complete')
    expect(first.created).toHaveLength(38)
    expect(first.after.products.every((p) => p.state === 'present')).toBe(true)
    expect(first.after.offers.every((o) => o.state === 'present')).toBe(true)
    const annual = await ports.offers.findBySlug('comunidade-dos-criadores-adulto-anual')
    if (!annual) throw new Error('missing offer')
    expect(await new ResolveOfferEntitlementsService(ports.products).execute(annual)).toHaveLength(
      7,
    )
    expect((await runCatalogSeed('apply', ports)).created).toEqual([])
  })
  test('preserves Admin kind, bundle and price changes and reports drift', async () => {
    const ports = fixture()
    await runCatalogSeed('apply', ports)
    const studio = await ports.products.findBySku('estudio-completo')
    const offer = await ports.offers.findBySlug('estudio-completo')
    const bundle = await ports.products.findBySku('comunidade-dos-criadores')
    if (!studio || !offer || !bundle) throw new Error('missing fixture')
    studio.updateDetails({ kind: 'community', name: 'Autoria Admin' })
    await ports.products.update(studio)
    offer.updateDetails({ priceCents: 12345 })
    await ports.offers.update(offer)
    bundle.setComponents(bundle.components.filter((c) => c.componentProductId !== studio.id))
    await ports.products.update(bundle)
    const snapshot = async () =>
      JSON.stringify({
        products: await ports.products.list({ limit: 100, offset: 0 }),
        offers: await ports.offers.list({ limit: 100, offset: 0 }),
      })
    const before = await snapshot()
    const result = await runCatalogSeed('apply', ports)
    expect(result.created).toEqual([])
    expect(
      result.after.products.find((p) => p.key === 'estudio-completo')?.differingFields,
    ).toContain('kind')
    expect(
      result.after.products.find((p) => p.key === 'comunidade-dos-criadores')?.differingFields,
    ).toContain('components')
    expect(
      result.after.offers.find((o) => o.key === 'estudio-completo')?.differingFields,
    ).toContain('priceCents')
    expect(await snapshot()).toBe(before)
  })
  test('identity collision refuses writes', async () => {
    const ports = fixture()
    await ports.products.create(
      ProductAggregate.create({
        audience: 'kids',
        id: crypto.randomUUID(),
        sku: Sku.create('admin-custom'),
        slug: Slug.create('estudio-completo'),
        name: 'Existing Admin',
      }),
    )
    const result = await runCatalogSeed('apply', ports)
    expect(result.outcome).toBe('incomplete')
    expect(result.created).toEqual([])
    expect(result.before.products.find((p) => p.key === 'estudio-completo')).toMatchObject({
      state: 'blocked',
      reason: 'identity-conflict',
    })
    expect((await ports.products.list({ limit: 100, offset: 0 })).total).toBe(1)
  })
  test('concurrent insert is preserved and reported without update', async () => {
    const ports = fixture()
    const execute = ports.createProduct.execute.bind(ports.createProduct)
    let raced = false
    ports.createProduct.execute = async (command) => {
      if (!raced) {
        raced = true
        await execute({ ...command, name: 'Created concurrently by Admin' })
      }
      return execute(command)
    }
    const result = await runCatalogSeed('apply', ports)
    expect(result.after.products[0]?.state).toBe('drift')
    expect(result.after.offers[0]?.state).toBe('blocked')
    expect((await ports.products.findBySku(CATALOG_SEED_PRODUCTS[0]?.sku ?? ''))?.name).toBe(
      'Created concurrently by Admin',
    )
    expect(result.outcome).toBe('incomplete')
  })
  test('partial failure leaks no driver detail and can resume missing records', async () => {
    const ports = fixture()
    const execute = ports.createProduct.execute.bind(ports.createProduct)
    let calls = 0
    ports.createProduct.execute = async (command) => {
      if (++calls === 2) throw new Error('postgres://secret@private-host')
      return execute(command)
    }
    const result = await runCatalogSeed('apply', ports)
    expect(result.outcome).toBe('incomplete')
    expect(result.created).toHaveLength(1)
    expect(JSON.stringify(result)).not.toContain('secret')
    ports.createProduct.execute = execute
    const resumed = await runCatalogSeed('apply', ports)
    expect(resumed.created).toHaveLength(37)
    expect(resumed.outcome).toBe('complete')
  })
})

// Lote 13 (Famílias e Escolas, 29/11/2026): o plano pelo código, o perfil extra e a prova de que
// nada do que já é vendido mudou de preço, de regra ou de acesso.
type SeedOffer = (typeof CATALOG_SEED_OFFERS)[number]
// Retorno largo de propósito: as listas esperadas abaixo são literais soltos (`status: string`), e o
// `toEqual` do Bun exige que o esperado caiba no tipo do valor conferido.
const commercial = (o: SeedOffer | undefined): Record<string, unknown> => ({
  slug: o?.slug,
  code: o?.code,
  productSku: o?.productSku,
  status: o?.status ?? null,
  priceCents: o?.priceCents,
  compareAtPriceCents: o?.compareAtPriceCents ?? null,
  pricingMode: o?.pricingMode ?? null,
  billingIntervalMonths: o?.billingIntervalMonths ?? null,
  accessMode: o?.accessMode ?? null,
  accessDurationValue: o?.accessDurationValue ?? null,
  accessDurationUnit: o?.accessDurationUnit ?? null,
  installmentsMax: o?.installmentsMax ?? null,
  guaranteeDays: o?.guaranteeDays ?? null,
  maxProfiles: o?.content?.maxProfiles ?? null,
  extraProfiles: o?.content?.extraProfiles ?? null,
  paymentMethods: o?.content?.paymentMethods ?? null,
  allowsCoupon: o?.content?.allowsCoupon ?? false,
  pageSellable: o?.content?.pageSellable ?? false,
  altOffer: o?.content?.altOffer?.slug ?? null,
  items: (o?.items ?? []).map((i) => i.productSku),
})
const sixMonths = { accessMode: 'fixed', accessDurationValue: 6, accessDurationUnit: 'months' }
const noTerm = { accessMode: null, accessDurationValue: null, accessDurationUnit: null }
const base = {
  compareAtPriceCents: null,
  billingIntervalMonths: null,
  installmentsMax: null,
  guaranteeDays: 7,
  maxProfiles: null,
  extraProfiles: null,
  paymentMethods: null,
  allowsCoupon: false,
  pageSellable: false,
  altOffer: null,
  items: [] as string[],
}
const toolOffer = (slug: string, code: string) => ({
  ...base,
  ...sixMonths,
  slug,
  code,
  productSku: slug,
  status: 'active',
  priceCents: 9700,
  pricingMode: 'one_time',
  installmentsMax: 12,
})
/** As 13 ofertas do seed ANTES do lote 13, campo comercial por campo comercial. */
const OFFERS_BEFORE_LOTE_13 = [
  toolOffer('estudio-completo', 'estudio-padrao'),
  toolOffer('pensa', 'pensa-padrao'),
  toolOffer('pinta', 'pinta-padrao'),
  toolOffer('molda', 'molda-padrao'),
  {
    ...base,
    slug: 'desafio-primeiro-jogo',
    code: 'desafio-padrao',
    productSku: 'desafio-primeiro-jogo',
    status: 'paused',
    priceCents: 3700,
    pricingMode: 'one_time',
    accessMode: 'lifetime',
    accessDurationValue: null,
    accessDurationUnit: null,
    installmentsMax: 12,
    items: ['mural-dos-criadores'],
  },
  {
    ...base,
    ...sixMonths,
    slug: 'desafio-primeiro-jogo-30-dias',
    code: 'desafio-30-dias',
    productSku: 'desafio-primeiro-jogo',
    status: 'draft',
    priceCents: 6700,
    pricingMode: 'one_time',
    allowsCoupon: true,
    items: ['mural-dos-criadores'],
  },
  {
    ...base,
    ...noTerm,
    slug: 'comunidade-dos-criadores-mensal',
    code: 'comunidade-mensal',
    productSku: 'comunidade-dos-criadores',
    status: 'active',
    priceCents: 9700,
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    maxProfiles: 2,
    allowsCoupon: true,
    altOffer: 'comunidade-dos-criadores-anual',
  },
  {
    ...base,
    ...noTerm,
    slug: 'comunidade-dos-criadores-anual',
    code: 'comunidade-anual',
    productSku: 'comunidade-dos-criadores',
    status: 'active',
    priceCents: 97000,
    compareAtPriceCents: 116400,
    pricingMode: 'subscription',
    billingIntervalMonths: 12,
    maxProfiles: 2,
    allowsCoupon: true,
    altOffer: 'comunidade-dos-criadores-mensal',
  },
  {
    ...base,
    ...noTerm,
    slug: 'comunidade-dos-criadores-adulto-mensal',
    code: 'comunidade-adulto-mensal',
    productSku: 'comunidade-dos-criadores-adulto',
    status: 'active',
    priceCents: 9700,
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    allowsCoupon: true,
    altOffer: 'comunidade-dos-criadores-adulto-anual',
  },
  {
    ...base,
    ...noTerm,
    slug: 'comunidade-dos-criadores-adulto-anual',
    code: 'comunidade-adulto-anual',
    productSku: 'comunidade-dos-criadores-adulto',
    status: 'active',
    priceCents: 97000,
    compareAtPriceCents: 116400,
    pricingMode: 'subscription',
    billingIntervalMonths: 12,
    allowsCoupon: true,
    altOffer: 'comunidade-dos-criadores-adulto-mensal',
  },
  {
    ...base,
    ...sixMonths,
    slug: 'desafio-primeiro-jogo-adulto-30-dias',
    code: 'desafio-adulto-30-dias',
    productSku: 'desafio-primeiro-jogo-adulto',
    status: 'active',
    priceCents: 6700,
    pricingMode: 'one_time',
    allowsCoupon: true,
    items: ['adult-mural-dos-criadores'],
  },
  {
    ...base,
    slug: 'cade-todo-mundo-7-dias',
    code: 'cade-7-dias',
    productSku: 'cade-todo-mundo',
    status: 'active',
    priceCents: 3700,
    pricingMode: 'one_time',
    accessMode: 'fixed',
    accessDurationValue: 7,
    accessDurationUnit: 'days',
    maxProfiles: 1,
    items: ['mural-dos-criadores'],
  },
  {
    ...base,
    slug: 'cade-todo-mundo-adulto-7-dias',
    code: 'cade-adulto-7-dias',
    productSku: 'cade-todo-mundo-adulto',
    status: 'active',
    priceCents: 3700,
    pricingMode: 'one_time',
    accessMode: 'fixed',
    accessDurationValue: 7,
    accessDurationUnit: 'days',
    items: ['adult-mural-dos-criadores'],
  },
]
const NEW_OFFER_SLUGS = [
  'plano-familia-codigo-mensal',
  'plano-familia-codigo-6-meses',
  'perfil-extra-mensal',
]
const seedOffer = (slug: string) => CATALOG_SEED_OFFERS.find((o) => o.slug === slug)

describe('lote 13: catálogo do plano pelo código e do perfil extra', () => {
  test('as ofertas de hoje não mudaram: preço, intervalo, prazo, perfis, meios, cupom e itens', () => {
    const before = CATALOG_SEED_OFFERS.filter((o) => !NEW_OFFER_SLUGS.includes(o.slug))
    expect(before.map(commercial)).toEqual(OFFERS_BEFORE_LOTE_13)
    // Nenhuma oferta de hoje ganhou limite de meio de pagamento nem perfil extra.
    for (const o of before) {
      expect(o.content?.paymentMethods).toBeUndefined()
      expect(o.content?.extraProfiles).toBeUndefined()
    }
    expect(
      CATALOG_SEED_OFFERS.map((o) => o.slug).filter((s) => NEW_OFFER_SLUGS.includes(s)),
    ).toEqual(NEW_OFFER_SLUGS)
  })

  test('a Comunidade Kids segue com os 7 componentes de sempre', () => {
    const community = CATALOG_SEED_PRODUCTS.find((p) => p.sku === 'comunidade-dos-criadores')
    expect(community?.components).toEqual([
      { isPrimary: true, sortOrder: 0, productSku: 'todos-os-cursos-kids' },
      { sortOrder: 1, productSku: 'clube-dos-criadores' },
      { sortOrder: 2, productSku: 'mural-dos-criadores' },
      { sortOrder: 3, productSku: 'estudio-completo' },
      { sortOrder: 4, productSku: 'pensa' },
      { sortOrder: 5, productSku: 'pinta' },
      { sortOrder: 6, productSku: 'molda' },
    ])
  })

  test('o combo do plano pelo código: chave-mestra Kids + Estúdio, Pensa, Pinta e Molda, sem Mural e sem Clube', () => {
    const plan = CATALOG_SEED_PRODUCTS.find((p) => p.sku === CODE_PLAN_PRODUCT_SKU)
    expect(plan).toMatchObject({
      audience: 'kids',
      kind: 'bundle',
      status: 'active',
      sellable: true,
    })
    expect(plan?.components?.find((c) => c.isPrimary)?.productSku).toBe('todos-os-cursos-kids')
    const skus = (plan?.components ?? []).map((c) => c.productSku)
    expect([...skus].sort()).toEqual([
      'estudio-completo',
      'molda',
      'pensa',
      'pinta',
      'todos-os-cursos-kids',
    ])
    expect(skus).not.toContain('mural-dos-criadores')
    expect(skus).not.toContain('clube-dos-criadores')
    // O grupo de planos do core fala dos dois combos do seed.
    for (const sku of FAMILY_PLAN_PRODUCT_SKUS)
      expect(CATALOG_SEED_PRODUCTS.some((p) => p.sku === sku && p.kind === 'bundle')).toBe(true)
  })

  test('as duas ofertas do plano: slugs do lote 12, alternador nos dois sentidos, 2 perfis e o meio de cada uma', () => {
    expect(commercial(seedOffer('plano-familia-codigo-mensal'))).toEqual({
      ...base,
      ...noTerm,
      slug: 'plano-familia-codigo-mensal',
      code: 'plano-codigo-mensal',
      productSku: CODE_PLAN_PRODUCT_SKU,
      status: 'active',
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      maxProfiles: 2,
      paymentMethods: ['card'],
      altOffer: 'plano-familia-codigo-6-meses',
    })
    expect(commercial(seedOffer('plano-familia-codigo-6-meses'))).toEqual({
      ...base,
      ...sixMonths,
      slug: 'plano-familia-codigo-6-meses',
      code: 'plano-codigo-6-meses',
      productSku: CODE_PLAN_PRODUCT_SKU,
      status: 'active',
      priceCents: 39900,
      pricingMode: 'one_time',
      maxProfiles: 2,
      paymentMethods: ['pix'],
      altOffer: 'plano-familia-codigo-mensal',
    })
    // Só o plano pelo código usa o prefixo (a régua do degrau reconhece o plano por ele).
    expect(
      CATALOG_SEED_OFFERS.filter((o) => o.slug.startsWith(CODE_PLAN_OFFER_SLUG_PREFIX)).map(
        (o) => o.productSku,
      ),
    ).toEqual([CODE_PLAN_PRODUCT_SKU, CODE_PLAN_PRODUCT_SKU])
    // Sem venda na página nem promoção no Início: só com um código válido (lote 14).
    for (const slug of ['plano-familia-codigo-mensal', 'plano-familia-codigo-6-meses']) {
      const content = seedOffer(slug)?.content
      expect(content?.pageSellable).toBeUndefined()
      expect(content?.memberPromotion).toBeUndefined()
      expect(content?.allowsCoupon).toBeUndefined()
    }
  })

  test('o perfil extra: R$ 39,90 por mês no cartão, soma 1 criança e não define teto', () => {
    expect(CATALOG_SEED_PRODUCTS.find((p) => p.sku === EXTRA_PROFILE_PRODUCT_SKU)).toMatchObject({
      audience: 'kids',
      kind: 'service',
      fulfillment: { accessType: 'community', courseRef: 'perfil-extra' },
    })
    expect(commercial(seedOffer('perfil-extra-mensal'))).toEqual({
      ...base,
      ...noTerm,
      slug: 'perfil-extra-mensal',
      code: 'perfil-extra-mensal',
      productSku: EXTRA_PROFILE_PRODUCT_SKU,
      status: 'active',
      priceCents: 3990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      extraProfiles: 1,
      paymentMethods: ['card'],
    })
  })

  test('aplicado pelo domínio real: o que cada oferta nova entrega (o teto e a soma vão ao fulfillment)', async () => {
    const ports = fixture()
    expect((await runCatalogSeed('apply', ports)).outcome).toBe('complete')
    const getOffer = new GetOfferService(
      ports.offers,
      ports.products,
      new ResolveOfferEntitlementsService(ports.products),
      createLogger({ level: 'error' }),
    )
    for (const slug of ['plano-familia-codigo-mensal', 'plano-familia-codigo-6-meses']) {
      const resolved = await getOffer.getEntitlements(slug)
      const skus = (resolved?.items ?? []).map((i) => i.sku).sort()
      expect(skus).toEqual(['estudio-completo', 'molda', 'pensa', 'pinta', 'todos-os-cursos-kids'])
      const primary = resolved?.items.find((i) => i.isPrimary)
      expect(primary?.fulfillment).toMatchObject({ accessType: 'all_kids_courses', maxProfiles: 2 })
      expect(primary?.fulfillment?.extraProfiles).toBeUndefined()
    }
    expect(await getOffer.getEntitlements('plano-familia-codigo-6-meses')).toMatchObject({
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
    })
    const extra = await getOffer.getEntitlements('perfil-extra-mensal')
    expect(extra?.items).toHaveLength(1)
    expect(extra?.items[0]?.fulfillment).toEqual({
      accessType: 'community',
      courseRef: 'perfil-extra',
      release: { mode: 'immediate' },
      extraProfiles: 1,
    })
    // A Comunidade Kids de hoje continua entregando o mesmo (7 itens, teto 2, sem soma).
    const community = await getOffer.getEntitlements('comunidade-dos-criadores-mensal')
    expect(community?.items).toHaveLength(7)
    const communityPrimary = community?.items.find((i) => i.isPrimary)
    expect(communityPrimary?.fulfillment).toMatchObject({
      accessType: 'all_kids_courses',
      maxProfiles: 2,
    })
    expect(communityPrimary?.fulfillment?.extraProfiles).toBeUndefined()
  })
})
