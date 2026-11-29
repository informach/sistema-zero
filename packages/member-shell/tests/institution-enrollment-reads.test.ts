import { describe, expect, test } from 'bun:test'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'
import { createInstitutionEnrollmentReads } from '../src/server/institution-enrollments'

/** As leituras do servidor para as páginas da inscrição pelo código (lote 14). */

const reply = <T>(body: unknown, status = 200): GatewayResponse<T> => ({ body: body as T, status })

function offer(slug: string, sku: string, extra: Partial<CommerceCatalogOffer> = {}) {
  return {
    id: crypto.randomUUID(),
    slug,
    name: slug,
    status: 'active',
    isAvailable: true,
    priceCents: 6990,
    pricingMode: 'subscription',
    billingIntervalMonths: 1,
    installmentsMax: null,
    accessMode: 'billing_cycle',
    accessDurationValue: null,
    accessDurationUnit: null,
    product: {
      id: '50000000-0000-4000-8000-000000000014',
      audience: 'kids',
      sku,
      name: sku,
      status: 'active',
    },
    content: null,
    includes: [],
    ...extra,
  } satisfies CommerceCatalogOffer
}

function setup(
  routes: Record<string, GatewayResponse<unknown>>,
  lookup?: GatewayResponse<unknown>,
) {
  const reads: { path: string; opts?: CallOpts }[] = []
  const posts: { path: string; body: unknown }[] = []
  const api = createInstitutionEnrollmentReads({
    gateway: {
      async gatewayFetchReadonly<T>(path: string, opts?: CallOpts) {
        reads.push({ path, opts })
        return (routes[path] ?? reply({ error: { code: 'NOT_FOUND' } }, 404)) as GatewayResponse<T>
      },
    },
    publicPost: async <T>(path: string, body: unknown) => {
      posts.push({ path, body })
      return (lookup ?? reply({}, 503)) as GatewayResponse<T>
    },
  })
  return { api, reads, posts }
}

describe('lote 14: a consulta pública do código', () => {
  test('formato impossível nem vai ao gateway; o código vai normalizado', async () => {
    const q = setup(
      {},
      reply({
        code: {
          kind: 'instituicao',
          code: 'GIRASSOL-CRIAR',
          institutionName: 'Clínica Girassol',
          institutionKind: 'clinica',
          state: 'disponivel',
        },
      }),
    )
    expect(await q.api.readInstitutionCode('?')).toEqual({ kind: 'not-found' })
    expect(q.posts).toEqual([])
    const read = await q.api.readInstitutionCode('girassol criar')
    expect(read.kind).toBe('ok')
    expect(q.posts).toEqual([
      { path: '/institutions/codes/lookup', body: { code: 'GIRASSOL-CRIAR' } },
    ])
  })
  test('404 do serviço é "não encontramos"; rota ausente e 5xx são "indisponível"; 429 é o limite', async () => {
    expect(
      (
        await setup(
          {},
          reply({ error: { code: 'INSTITUTION_CODE_NOT_FOUND' } }, 404),
        ).api.readInstitutionCode('ABCD')
      ).kind,
    ).toBe('not-found')
    expect(
      (
        await setup({}, reply({ error: { code: 'NOT_FOUND' } }, 404)).api.readInstitutionCode(
          'ABCD',
        )
      ).kind,
    ).toBe('unavailable')
    expect((await setup({}, reply({}, 502)).api.readInstitutionCode('ABCD')).kind).toBe(
      'unavailable',
    )
    expect((await setup({}, reply({}, 429)).api.readInstitutionCode('ABCD')).kind).toBe(
      'rate-limited',
    )
  })
  test('um tipo de código que esta versão não conhece (o bilhete) é "não encontramos"', async () => {
    const q = setup(
      {},
      reply({
        code: {
          kind: 'bilhete',
          code: 'ABCD',
          institutionName: 'Escola',
          institutionKind: 'escola',
          state: 'disponivel',
        },
      }),
    )
    expect((await q.api.readInstitutionCode('ABCD')).kind).toBe('not-found')
  })
})

describe('lote 14: o plano da família da conta', () => {
  const community = offer('comunidade-mensal', 'comunidade-dos-criadores')
  const codePlan = offer('plano-familia-codigo-6-meses', 'plano-familia-codigo')
  const access = (items: unknown[]) => ({ '/members/commerce/access': reply({ items }) })
  test('presente não conta; sem plano é "nenhum"', async () => {
    const q = setup({
      ...access([{ offerId: community.id, kind: 'gift' }]),
      [`/catalog/offers/${community.id}`]: reply(community),
    })
    expect(await q.api.readFamilyPlan()).toEqual({ state: 'none' })
    expect(q.reads.some((r) => r.path.startsWith('/catalog/'))).toBe(false)
  })
  test('a Comunidade vence o plano pelo código', async () => {
    const q = setup({
      ...access([
        { offerId: codePlan.id, kind: 'paid' },
        { offerId: community.id, kind: 'paid' },
      ]),
      [`/catalog/offers/${codePlan.id}`]: reply(codePlan),
      [`/catalog/offers/${community.id}`]: reply(community),
    })
    expect(await q.api.readFamilyPlan()).toEqual({
      state: 'active',
      sku: 'comunidade-dos-criadores',
    })
  })
  test('o plano pelo código de 6 meses (no combo) é achado pela oferta', async () => {
    const q = setup({
      ...access([{ offerId: codePlan.id, kind: 'paid' }]),
      [`/catalog/offers/${codePlan.id}`]: reply(codePlan),
    })
    expect(await q.api.readFamilyPlan()).toEqual({ state: 'active', sku: 'plano-familia-codigo' })
  })
  test('revisão: a Comunidade concedida à mão (sem oferta, com a chave-mestra) é o plano da família', async () => {
    const q = setup(
      access([
        {
          productId: 'componente',
          offerId: null,
          kind: 'manual',
          accessType: 'all_kids_courses',
        },
      ]),
    )
    // A página dos pais troca o passo do pagamento por "já tem o plano" (o `familyPlanSku`).
    expect(await q.api.readFamilyPlan()).toEqual({
      state: 'active',
      sku: 'comunidade-dos-criadores',
    })
    expect(q.reads.some((r) => r.path.startsWith('/catalog/'))).toBe(false)
  })
  test('lote 16: a origem de instituição vai ao core (a cortesia conta pela oferta; a vaga sem oferta, não)', async () => {
    const courtesy = setup({
      ...access([
        { offerId: codePlan.id, kind: 'manual', origin: 'institution-courtesy' },
        // A vaga paga pela escola (lote 29): sem oferta, com a chave-mestra. Não é a Comunidade.
        { offerId: null, kind: 'manual', accessType: 'all_kids_courses', origin: 'institution' },
      ]),
      [`/catalog/offers/${codePlan.id}`]: reply(codePlan),
    })
    expect(await courtesy.api.readFamilyPlan()).toEqual({
      state: 'active',
      sku: 'plano-familia-codigo',
    })
  })
  test('sem ler os acessos ou uma oferta, "desconhecido" (nunca "sem plano" no escuro)', async () => {
    expect(await setup({}).api.readFamilyPlan()).toEqual({ state: 'unknown' })
    const q = setup({
      ...access([{ offerId: codePlan.id, kind: 'paid' }]),
      [`/catalog/offers/${codePlan.id}`]: reply({}, 503),
    })
    expect(await q.api.readFamilyPlan()).toEqual({ state: 'unknown' })
  })
})

describe('lote 14: as ofertas do plano pelo código e a da Comunidade', () => {
  test('a mensal e a irmã de 6 meses pelo alternador', async () => {
    const six = offer('plano-familia-codigo-6-meses', 'plano-familia-codigo', {
      priceCents: 39900,
      pricingMode: 'one_time',
    })
    const monthly = offer('plano-familia-codigo-mensal', 'plano-familia-codigo', {
      content: { altOffer: { slug: six.slug } },
    })
    const q = setup({
      [`/catalog/offers/${monthly.slug}`]: reply(monthly),
      [`/catalog/offers/${six.slug}`]: reply(six),
    })
    const offers = await q.api.readCodePlanOffers()
    expect(offers?.monthly.slug).toBe(monthly.slug)
    expect(offers?.sixMonths?.slug).toBe(six.slug)
  })
  test('sem a mensal no catálogo, nada (a página não abre sem preço)', async () => {
    expect(await setup({}).api.readCodePlanOffers()).toBeNull()
  })
  test('a oferta principal da Comunidade Kids, pelo produto', async () => {
    const community = offer('comunidade-dos-criadores-mensal', 'comunidade-dos-criadores', {
      priceCents: 9700,
    })
    const q = setup({
      '/catalog/products/by-sku/comunidade-dos-criadores': reply({
        primaryOfferSlug: community.slug,
      }),
      [`/catalog/offers/${community.slug}`]: reply(community),
    })
    expect((await q.api.readCommunityOffer())?.priceCents).toBe(9700)
    expect(await setup({}).api.readCommunityOffer()).toBeNull()
  })
})
