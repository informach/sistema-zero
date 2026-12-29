import { beforeEach, describe, expect, test } from 'bun:test'
import type { CommerceBlock, CommerceCatalogOffer } from '@sistemazero/core/commerce'
import type { CommerceAccess } from '../src/lib/commerce-eligibility'
import type { SessionUser } from '../src/lib/types'
import {
  type CommerceRouteDeps,
  createCommerceRoutes,
  PLAN_GROUP_MANAGE_MESSAGE,
} from '../src/routes/commerce'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'
import { clearPrimaryOfferCache } from '../src/server/page-sellable'

// A oferta principal fica 60 s na memória do processo: cada teste começa sem ela.
beforeEach(() => clearPrimaryOfferCache())

const accountId = '10000000-0000-4000-8000-000000000001'
const lessonId = '20000000-0000-4000-8000-000000000001'
const blockId = '30000000-0000-4000-8000-000000000001'
const buyer: SessionUser = {
  id: accountId,
  email: 'responsavel@example.test',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
}
const offer: CommerceCatalogOffer = {
  id: '40000000-0000-4000-8000-000000000001',
  slug: 'comunidade-mensal',
  name: 'Comunidade',
  status: 'active',
  isAvailable: true,
  priceCents: 9900,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  installmentsMax: null,
  accessMode: 'billing_cycle',
  accessDurationValue: null,
  accessDurationUnit: null,
  product: {
    id: '50000000-0000-4000-8000-000000000001',
    audience: 'adult',
    sku: 'COMUNIDADE',
    name: 'Comunidade',
    status: 'active',
  },
  content: null,
  includes: [],
}
const origin = { kind: 'lesson', courseSlug: 'curso-pais', lessonId, blockId }
function reply<T>(body: unknown, status = 200): GatewayResponse<T> {
  return { body: body as T, status }
}
function request(body: unknown, crossSite = false) {
  return new Request('https://kids.test/api/commerce', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'sec-fetch-site': crossSite ? 'cross-site' : 'same-origin',
    },
    body: JSON.stringify(body),
  })
}
function setup() {
  let user: SessionUser | null = buyer
  let block: CommerceBlock | null = { kind: 'gift', campaignCode: 'curso-presente' }
  let authStatus = 200
  let lessonStatus = 200
  let commerceAccessSource: import('@sistemazero/core/commerce').CommerceAccessSource | null = null
  let accessStatus = 200
  let access: CommerceAccess[] = []
  let recovery: { status: number; body: unknown } = { status: 404, body: null }
  // A resposta do funil às ações do checkout, quando o teste a troca.
  let funnel: { status: number; body: unknown } | null = null
  // Corte da área dos pais (camada 3): o responsável não tem mais sessão no Kids e só compra no
  // Família (público adulto). No Kids nenhuma sessão compra (ver o último bloco).
  let audience: 'kids' | 'adult' = 'adult'
  // As ofertas dos cursos para pais (Família): `null` = o app não vende curso para pais.
  let parentRefs: Set<string> | null = null
  const calls: { path: string; body: unknown }[] = []
  const reads: string[] = []
  const offers = new Map<string, CommerceCatalogOffer>()
  let product: { status: number; primaryOfferSlug: string | null } = {
    status: 200,
    primaryOfferSlug: offer.slug,
  }
  const deps: CommerceRouteDeps = {
    get audience() {
      return audience
    },
    get parentCourseOffer() {
      const refs = parentRefs
      return refs ? async (ref: string) => refs.has(ref) : undefined
    },
    session: { getSession: async () => user },
    auth: { getMe: async () => reply({ user: buyer }, authStatus) },
    members: {
      getLesson: async () =>
        reply(
          {
            id: lessonId,
            slug: 'aula',
            title: 'Aula',
            moduleId: 'module',
            courseSlug: 'curso-pais',
            estimatedMinutes: null,
            completed: false,
            positionSeconds: null,
            attachments: [],
            commerceAccessSource,
            blocks: block ? [{ id: blockId, kind: block.kind, content: block, sortOrder: 0 }] : [],
          },
          lessonStatus,
        ),
    },
    payments: {
      listMySubscriptions: async () => reply({ items: [] }),
      getCardConfig: async () =>
        reply({ available: false, accountIdentifier: null, environment: 'sandbox' }),
    },
    gateway: {
      async gatewayFetch<T>(path: string) {
        reads.push(path)
        if (path.startsWith('/catalog/offers/')) {
          const slug = decodeURIComponent(path.slice('/catalog/offers/'.length))
          return reply<T>(offers.get(slug) ?? offer)
        }
        if (path.startsWith('/catalog/products/by-sku/'))
          return reply<T>({ primaryOfferSlug: product.primaryOfferSlug }, product.status)
        if (path === '/catalog/member-promotions') return reply<T>({ items: [] })
        return reply<T>({ items: access }, accessStatus)
      },
      async gatewayFetchHmac<T>(path: string, options?: CallOpts) {
        calls.push({ path, body: options?.body })
        if (path.endsWith('/pending'))
          return reply<T>(
            (options?.body as { account?: { audience?: string } } | undefined)?.account
              ?.audience === 'kids'
              ? {
                  // As compras do público Kids: o curso para pais e uma que não é dele.
                  items: [
                    {
                      checkoutId: '60000000-0000-4000-8000-000000000002',
                      origin: { kind: 'offer', offerRef: 'curso-para-pais' },
                      title: 'Curso para pais',
                    },
                    {
                      checkoutId: '60000000-0000-4000-8000-000000000003',
                      origin: { kind: 'offer', offerRef: 'outro-produto-kids' },
                      title: 'Outro produto',
                    },
                  ],
                }
              : {
                  items: [
                    {
                      checkoutId: '60000000-0000-4000-8000-000000000001',
                      origin,
                      title: offer.name,
                    },
                  ],
                },
          )
        if (path.endsWith('/recover')) return reply<T>(recovery.body, recovery.status)
        if (path.endsWith('/default-offer')) return reply<T>({ offer })
        if (path.endsWith('/quote'))
          return reply<T>({ listPriceCents: 2700, discountCents: 700, finalPriceCents: 2000 })
        if (path.includes('member-gifts'))
          return reply<T>({
            gift: {
              offerId: offer.id,
              offerTitle: offer.name,
              courseSlug: 'cade',
              courseTitle: 'Cadê',
              learner: 'child',
              accessDays: 7,
              includesMural: false,
            },
            state: 'active',
            kind: 'completed',
          })
        if (funnel) return reply<T>(funnel.body, funnel.status)
        return reply<T>({ checkoutId: '60000000-0000-4000-8000-000000000001', status: 'READY' })
      },
    },
  }
  return {
    routes: createCommerceRoutes(deps),
    setRecovery: (status: number, body: unknown) => {
      recovery = { status, body }
    },
    calls,
    reads,
    addOffer: (value: CommerceCatalogOffer) => {
      offers.set(value.slug, value)
    },
    setProduct: (status: number, primaryOfferSlug: string | null) => {
      product = { status, primaryOfferSlug }
    },
    setUser: (value: SessionUser | null) => {
      user = value
    },
    setLessonStatus: (value: number) => {
      lessonStatus = value
    },
    setLessonAccess: (value: typeof commerceAccessSource) => {
      commerceAccessSource = value
    },
    setBlock: (value: CommerceBlock | null) => {
      block = value
    },
    setAuthStatus: (value: number) => {
      authStatus = value
    },
    setAccessStatus: (value: number) => {
      accessStatus = value
    },
    setAccess: (value: CommerceAccess[]) => {
      access = value
    },
    setFunnel: (status: number, body: unknown) => {
      funnel = { status, body }
    },
    setAudience: (value: 'kids' | 'adult') => {
      audience = value
    },
    setParentRefs: (value: string[] | null) => {
      parentRefs = value ? new Set(value) : null
    },
  }
}

describe('curso para pais vendido no Família (#32)', () => {
  const course: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000009',
    slug: 'vilao-em-aliado',
    name: 'Transformando o vilão em aliado',
    priceCents: 9700,
    pricingMode: 'one_time',
    billingIntervalMonths: null,
    accessMode: 'fixed',
    product: { ...offer.product, audience: 'kids', sku: 'VILAO-ALIADO', name: 'Vilão em aliado' },
  }
  const fromPage = { kind: 'offer', offerRef: course.slug }

  test('o app adulto só vende o produto do Kids quando é a oferta de um curso para pais', async () => {
    const q = setup()
    q.setAudience('adult')
    q.addOffer(course)
    q.setProduct(200, course.slug)
    const closed = await q.routes.commerce.POST(request({ action: 'inspect', origin: fromPage }))
    expect(closed.status).toBe(404)
    q.calls.length = 0
    q.setParentRefs([course.slug])
    const open = await q.routes.commerce.POST(request({ action: 'inspect', origin: fromPage }))
    expect(open.status).toBe(200)
    // A compra corre no público do produto (Kids), com a conta adulta própria.
    const funnelCalls = q.calls.filter((call) => call.path.startsWith('/funnel/internal/commerce/'))
    expect(funnelCalls.length).toBeGreaterThan(0)
    for (const call of funnelCalls)
      expect(
        (call.body as { account: { audience: string; userId: string } }).account,
      ).toMatchObject({ audience: 'kids', userId: accountId })
  })

  test('o curso para pais não troca para a oferta irmã do alternador', async () => {
    const q = setup()
    q.setAudience('adult')
    q.addOffer({ ...course, content: { altOffer: { slug: 'vilao-mensal' } } })
    q.addOffer({ ...course, id: '40000000-0000-4000-8000-000000000010', slug: 'vilao-mensal' })
    q.setProduct(200, course.slug)
    q.setParentRefs([course.slug])
    expect(
      (
        await q.routes.commerce.POST(
          request({ action: 'inspect', origin: fromPage, offerRef: 'vilao-mensal' }),
        )
      ).status,
    ).toBe(404)
  })

  test('outra oferta do Kids continua fora do app adulto', async () => {
    const q = setup()
    q.setAudience('adult')
    q.addOffer(course)
    q.setProduct(200, course.slug)
    q.setParentRefs(['outro-curso'])
    expect(
      (await q.routes.commerce.POST(request({ action: 'inspect', origin: fromPage }))).status,
    ).toBe(404)
  })
})
describe('blocos e cards comerciais autenticados', () => {
  test('benefício usa a matrícula servida pelo members e ignora a origem enviada pelo navegador', async () => {
    const q = setup()
    const access = {
      entitlementId: '10000000-0000-4000-8000-000000000008',
      sourceKind: 'payment' as const,
      sourceId: 'pay-real',
      subscriptionId: null,
    }
    q.setBlock({ kind: 'gift', benefitCode: 'guia-cade' })
    q.setLessonAccess(access)
    expect(
      (
        await q.routes.commerce.POST(
          request({
            action: 'redeem',
            origin,
            data: { accessSource: { sourceId: 'fake' }, benefitCode: 'fake' },
          }),
        )
      ).status,
    ).toBe(200)
    expect(q.calls.at(-1)?.body).toMatchObject({
      code: 'guia-cade',
      sourceLesson: { courseSlug: origin.courseSlug, lessonId, blockId, accessSource: access },
    })
  })
  test('acesso encerrado à aula impede resgatar benefício e não chama referrals', async () => {
    const q = setup()
    q.setBlock({ kind: 'gift', benefitCode: 'guia-cade' })
    q.setLessonStatus(403)
    expect((await q.routes.commerce.POST(request({ action: 'redeem', origin }))).status).toBe(404)
    expect(q.calls).toHaveLength(0)
  })
  test('recusa CSRF, perfil infantil e sessão de suporte sem conceder ou cobrar', async () => {
    const q = setup()
    expect((await q.routes.commerce.POST(request({ action: 'redeem', origin }, true))).status).toBe(
      403,
    )
    q.setUser({ ...buyer, activeProfile: { accountId } })
    expect((await q.routes.commerce.POST(request({ action: 'redeem', origin }))).status).toBe(403)
    q.setUser({ ...buyer, act: { sub: 'support', mode: 'readonly' } })
    expect((await q.routes.commerce.POST(request({ action: 'redeem', origin }))).status).toBe(403)
    expect(q.calls).toHaveLength(0)
  })
  test('a identidade vem de /auth/me e a campanha vem do bloco da aula', async () => {
    const q = setup()
    expect(
      (
        await q.routes.commerce.POST(
          request({
            action: 'redeem',
            origin,
            data: { userId: 'outro', campaignCode: 'outro-presente' },
          }),
        )
      ).status,
    ).toBe(200)
    expect(q.calls.at(-1)?.body).toMatchObject({
      account: { userId: accountId, email: buyer.email },
      code: 'curso-presente',
      action: 'redeem',
    })
    expect(
      (
        await q.routes.commerce.POST(
          request({ action: 'redeem', origin, account: { userId: 'outro' } }),
        )
      ).status,
    ).toBe(400)
  })
  test('não aceita um bloco que não está no conteúdo servido da aula', async () => {
    const q = setup()
    q.setBlock(null)
    expect((await q.routes.commerce.POST(request({ action: 'redeem', origin }))).status).toBe(404)
    expect(q.calls).toHaveLength(0)
  })
  test('uma indisponibilidade não vira ausência de conta ou assinatura', async () => {
    const q = setup()
    q.setAuthStatus(503)
    expect((await q.routes.commerce.POST(request({ action: 'inspect', origin }))).status).toBe(503)
    q.setAuthStatus(200)
    q.setBlock({ kind: 'purchase', offerRef: offer.slug })
    q.setAccessStatus(503)
    expect((await q.routes.commerce.POST(request({ action: 'inspect', origin }))).status).toBe(503)
    expect(q.calls.every((c) => c.path.endsWith('/recover'))).toBe(true)
  })
  test('acesso pago encaminha para gerenciamento e não abre outro checkout', async () => {
    const q = setup()
    q.setBlock({ kind: 'purchase', offerRef: offer.slug })
    q.setAccess([{ productId: offer.product.id, offerId: offer.id, kind: 'paid', expiresAt: null }])
    const result = await q.routes.commerce.POST(request({ action: 'inspect', origin }))
    expect((await result.json()).mode).toBe('manage')
    expect(q.calls.map((c) => c.path)).toEqual(['/funnel/internal/commerce/recover'])
  })
  test('presente existente continua resgatável; compra direta do curso é incluída', async () => {
    const q = setup()
    const course: CommerceAccess = {
      productId: 'cade',
      offerId: null,
      kind: 'gift',
      expiresAt: null,
      accessType: 'course',
      courseRef: 'cade',
    }
    q.setAccess([course])
    expect(
      (await (await q.routes.commerce.POST(request({ action: 'inspect', origin }))).json()).mode,
    ).toBe('gift')
    q.setAccess([{ ...course, kind: 'paid' }])
    expect(
      (await (await q.routes.commerce.POST(request({ action: 'redeem', origin }))).json()).mode,
    ).toBe('included')
  })
  test('falha ou projeção antiga não vira falta de acesso nem concede presente', async () => {
    const q = setup()
    q.setAccessStatus(503)
    expect((await q.routes.commerce.POST(request({ action: 'redeem', origin }))).status).toBe(503)
    q.setAccessStatus(200)
    q.setAccess([{ productId: 'legado', offerId: null, kind: 'paid', expiresAt: null }])
    expect((await q.routes.commerce.POST(request({ action: 'redeem', origin }))).status).toBe(503)
    expect(
      q.calls
        .filter((c) => c.path.includes('member-gifts'))
        .every((c) => (c.body as { action: string }).action === 'inspect'),
    ).toBe(true)
  })
  test('R04: reinspeção recupera operação própria antes do bloco removido e da elegibilidade', async () => {
    const q = setup()
    q.setBlock(null)
    q.setAccessStatus(503)
    q.setRecovery(200, {
      checkoutId: '60000000-0000-4000-8000-000000000001',
      origin,
      offer,
      status: 'PENDING',
      payment: { pix: { copiaECola: 'pix-original' } },
    })
    const response = await q.routes.commerce.POST(request({ action: 'inspect', origin }))
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      mode: 'purchase',
      origin,
      status: 'PENDING',
      payment: { pix: { copiaECola: 'pix-original' } },
    })
    expect(q.calls.map((c) => c.path)).toEqual(['/funnel/internal/commerce/recover'])
    q.setRecovery(503, null)
    expect((await q.routes.commerce.POST(request({ action: 'inspect', origin }))).status).toBe(503)
  })
  test('no Família, as pendentes trazem também a compra do curso para pais (público Kids), só ela', async () => {
    const q = setup()
    q.setParentRefs(['curso-para-pais'])
    const body = await (await q.routes.commercePending.GET()).json()
    expect(body.items.map((item: { checkoutId: string }) => item.checkoutId)).toEqual([
      '60000000-0000-4000-8000-000000000001',
      '60000000-0000-4000-8000-000000000002',
    ])
    // Sem a venda do curso para pais, só as do próprio público.
    q.setParentRefs(null)
    const own = await (await q.routes.commercePending.GET()).json()
    expect(own.items).toHaveLength(1)
  })
  test('R04: Minhas compras lista as próprias operações e inspeciona por ID sem depender da apresentação', async () => {
    const q = setup()
    q.setBlock(null)
    const pending = await q.routes.commercePending.GET()
    expect(pending.status).toBe(200)
    const body = await pending.json()
    const item = body.items[0]
    expect(
      (
        await q.routes.commerce.POST(
          request({ action: 'inspect', origin: item.origin, checkoutId: item.checkoutId }),
        )
      ).status,
    ).toBe(200)
    expect(q.calls.at(-1)?.path).toBe('/funnel/internal/commerce/status')
    q.setUser(null)
    expect((await q.routes.commercePending.GET()).status).toBe(403)
  })
  test('o primeiro card resolve a oferta de assinatura do ambiente, sem link externo', async () => {
    const q = setup()
    const result = await q.routes.commercePromotions.GET()
    const body = await result.json()
    expect(body.items[0].origin).toEqual({ kind: 'community' })
    expect(body.items[0].offerRef).toBe(offer.slug)
    expect(q.calls[0]?.path).toBe('/funnel/internal/commerce/default-offer')
  })
})

describe('mini checkout da área dos pais (Lote 5, 25/11/2026)', () => {
  const guia: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000010',
    slug: 'guia-pais-1-ano',
    name: 'Transformando o vilão em aliado',
    priceCents: 2700,
    pricingMode: 'one_time',
    billingIntervalMonths: null,
    installmentsMax: 3,
    accessMode: 'fixed',
    accessDurationValue: 12,
    accessDurationUnit: 'months',
    product: { ...offer.product, id: '50000000-0000-4000-8000-000000000010', sku: 'GUIA' },
    content: { allowsCoupon: true },
  }
  const fromCourse = { kind: 'offer', offerRef: guia.slug }
  const funnelCall = (q: ReturnType<typeof setup>, action: string) =>
    q.calls.find((c) => c.path === `/funnel/internal/commerce/${action}`)?.body as
      | Record<string, unknown>
      | undefined
  test('a página do curso vende a oferta principal do produto, com o lugar do botão', async () => {
    const q = setup()
    q.addOffer(guia)
    q.setProduct(200, guia.slug)
    const response = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: fromCourse }),
    )
    expect(response.status).toBe(200)
    expect(funnelCall(q, 'inspect')).toMatchObject({
      offerRef: guia.slug,
      origin: fromCourse,
      place: 'curso-fechado',
    })
    expect(q.reads).toContain('/catalog/products/by-sku/GUIA')
  })
  test('oferta que não é a principal nem marcada para a página não abre à venda', async () => {
    const q = setup()
    q.addOffer(guia)
    q.setProduct(200, 'guia-pais-presente')
    const refused = await q.routes.commerce.POST(request({ action: 'inspect', origin: fromCourse }))
    expect(refused.status).toBe(404)
    expect(funnelCall(q, 'inspect')).toBeUndefined()
    // A principal fica 60 s na memória: o catálogo fora só aparece numa leitura nova.
    clearPrimaryOfferCache()
    q.setProduct(503, null)
    expect(
      (await q.routes.commerce.POST(request({ action: 'inspect', origin: fromCourse }))).status,
    ).toBe(503)
    q.addOffer({ ...guia, content: { allowsCoupon: true, pageSellable: true } })
    expect(
      (await q.routes.commerce.POST(request({ action: 'inspect', origin: fromCourse }))).status,
    ).toBe(200)
  })
  test('o lugar vem da lista do público; outro valor vira o lugar padrão da origem', async () => {
    const q = setup()
    q.addOffer(guia)
    q.setProduct(200, guia.slug)
    await q.routes.commerce.POST(
      request({ action: 'inspect', origin: fromCourse, place: 'cursos' }),
    )
    expect(funnelCall(q, 'inspect')?.place).toBe('cursos')
    q.calls.length = 0
    await q.routes.commerce.POST(request({ action: 'inspect', origin: fromCourse, place: 'admin' }))
    expect(funnelCall(q, 'inspect')?.place).toBe('curso-fechado')
    q.calls.length = 0
    await q.routes.commerce.POST(request({ action: 'inspect', origin: { kind: 'community' } }))
    expect(funnelCall(q, 'inspect')?.place).toBe('inicio')
    q.calls.length = 0
    q.setBlock({ kind: 'purchase', offerRef: guia.slug })
    await q.routes.commerce.POST(request({ action: 'inspect', origin, place: 'inicio' }))
    expect(funnelCall(q, 'inspect')?.place).toBe('aula')
  })
  test('os dois planos voltam juntos e a troca só aceita a irmã do mesmo produto', async () => {
    const q = setup()
    const anual: CommerceCatalogOffer = {
      ...offer,
      id: '40000000-0000-4000-8000-000000000002',
      slug: 'comunidade-anual',
      priceCents: 97000,
      billingIntervalMonths: 12,
    }
    q.addOffer({ ...offer, content: { altOffer: { slug: anual.slug } } })
    q.addOffer(anual)
    q.addOffer(guia)
    const community = { kind: 'community' }
    const first = await (
      await q.routes.commerce.POST(request({ action: 'inspect', origin: community }))
    ).json()
    expect(first.plans.map((p: CommerceCatalogOffer) => p.slug)).toEqual([offer.slug, anual.slug])
    q.calls.length = 0
    const switched = await (
      await q.routes.commerce.POST(
        request({ action: 'inspect', origin: community, offerRef: anual.slug }),
      )
    ).json()
    expect(funnelCall(q, 'inspect')?.offerRef).toBe(anual.slug)
    expect(switched.plans.map((p: CommerceCatalogOffer) => p.slug)).toEqual([
      anual.slug,
      offer.slug,
    ])
    q.calls.length = 0
    const forged = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: community, offerRef: guia.slug }),
    )
    expect(forged.status).toBe(404)
    expect(funnelCall(q, 'inspect')).toBeUndefined()
  })
  test('revisão: o alternador aparece quando só a irmã aponta para a oferta da origem', async () => {
    const q = setup()
    // A mensal (a da origem) não aponta para ninguém; a anual, principal do produto, aponta para ela.
    const anual: CommerceCatalogOffer = {
      ...offer,
      id: '40000000-0000-4000-8000-000000000002',
      slug: 'comunidade-anual',
      priceCents: 97000,
      billingIntervalMonths: 12,
      content: { altOffer: { slug: offer.slug } },
    }
    q.addOffer(offer)
    q.addOffer(anual)
    q.setProduct(200, anual.slug)
    const body = await (
      await q.routes.commerce.POST(request({ action: 'inspect', origin: { kind: 'community' } }))
    ).json()
    expect(body.plans.map((p: CommerceCatalogOffer) => p.slug)).toEqual([offer.slug, anual.slug])
    // A principal que aponta para OUTRA oferta não vira o segundo plano.
    q.addOffer({ ...anual, content: { altOffer: { slug: 'outra' } } })
    const lone = await (
      await q.routes.commerce.POST(request({ action: 'inspect', origin: { kind: 'community' } }))
    ).json()
    expect(lone.plans).toBeUndefined()
  })
  test('revisão do Lote 7: catálogo fora não vira a leitura de uma oferta chamada "unavailable"', async () => {
    const q = setup()
    clearPrimaryOfferCache()
    q.addOffer(offer)
    q.setProduct(503, null)
    const res = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: { kind: 'community' } }),
    )
    expect(res.status).toBeLessThan(500)
    expect(q.reads).not.toContain('/catalog/offers/unavailable')
  })
  test('revisão: trocar de plano nunca abre a compra em andamento de outro plano', async () => {
    const q = setup()
    const anual: CommerceCatalogOffer = {
      ...offer,
      id: '40000000-0000-4000-8000-000000000002',
      slug: 'comunidade-anual',
      priceCents: 97000,
      billingIntervalMonths: 12,
    }
    q.addOffer({ ...offer, content: { altOffer: { slug: anual.slug } } })
    q.addOffer(anual)
    q.setRecovery(200, { checkoutId: '60000000-0000-4000-8000-000000000009', offer })
    const community = { kind: 'community' }
    const switched = await (
      await q.routes.commerce.POST(
        request({ action: 'inspect', origin: community, offerRef: anual.slug }),
      )
    ).json()
    expect(q.calls.some((c) => c.path.endsWith('/recover'))).toBe(false)
    expect(funnelCall(q, 'inspect')?.offerRef).toBe(anual.slug)
    expect(switched.checkoutId).toBe('60000000-0000-4000-8000-000000000001')
    // Sem escolha de plano, a compra em andamento continua vindo primeiro.
    q.calls.length = 0
    const reopened = await (
      await q.routes.commerce.POST(request({ action: 'inspect', origin: community }))
    ).json()
    expect(reopened.checkoutId).toBe('60000000-0000-4000-8000-000000000009')
  })
  test('o cupom é cotado pelo funil, sem chamar o catálogo pelo BFF', async () => {
    const q = setup()
    q.addOffer(guia)
    q.setProduct(200, guia.slug)
    const response = await q.routes.commerce.POST(
      request({ action: 'quote', origin: fromCourse, data: { couponCode: 'PAIS10' } }),
    )
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toEqual({ listPriceCents: 2700, discountCents: 700, finalPriceCents: 2000 })
    expect(funnelCall(q, 'quote')).toMatchObject({
      offerRef: guia.slug,
      data: { couponCode: 'PAIS10' },
    })
    expect(q.reads.some((r) => r.includes('/quote'))).toBe(false)
  })
})

// Lote 13 (Famílias e Escolas, 29/11/2026): um plano da família por conta, conferido no BFF.
describe('lote 13: grupo de planos no mini checkout da área dos pais', () => {
  const codePlan: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000013',
    slug: 'plano-familia-codigo-mensal',
    name: 'Plano da família pelo código',
    priceCents: 6990,
    product: {
      ...offer.product,
      id: '50000000-0000-4000-8000-000000000013',
      sku: 'plano-familia-codigo',
    },
    content: { maxProfiles: 2, paymentMethods: ['card'] },
  }
  const community: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000014',
    slug: 'comunidade-dos-criadores-mensal',
    product: {
      ...offer.product,
      id: '50000000-0000-4000-8000-000000000014',
      sku: 'comunidade-dos-criadores',
    },
  }
  const fromPage = { kind: 'offer', offerRef: codePlan.slug }
  // A matrícula do combo leva o produto do componente (a chave-mestra) e o id da oferta comprada.
  const componentAccess = (offerId: string): CommerceAccess => ({
    productId: '50000000-0000-4000-8000-000000000099',
    offerId,
    kind: 'paid',
    expiresAt: null,
    accessType: 'all_kids_courses',
  })
  test('quem tem a Comunidade não abre a compra do plano pelo código: vai a Conta com o motivo', async () => {
    const q = setup()
    q.addOffer(codePlan)
    q.addOffer(community)
    q.setProduct(200, codePlan.slug)
    q.setAccess([componentAccess(community.slug)])
    const response = await q.routes.commerce.POST(request({ action: 'inspect', origin: fromPage }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      mode: 'manage',
      manageUrl: '/conta/compras',
      message: PLAN_GROUP_MANAGE_MESSAGE,
    })
    expect(q.reads).toContain(`/catalog/offers/${community.slug}`)
    expect(q.calls.some((c) => c.path === '/funnel/internal/commerce/inspect')).toBe(false)
  })
  test('um acesso de outra oferta (fora do grupo) não segura o plano; a compra segue ao funil', async () => {
    const q = setup()
    q.addOffer(codePlan)
    q.setProduct(200, codePlan.slug)
    q.setAccess([componentAccess('curso-avulso')])
    const response = await q.routes.commerce.POST(request({ action: 'inspect', origin: fromPage }))
    expect(response.status).toBe(200)
    expect(q.calls.some((c) => c.path === '/funnel/internal/commerce/inspect')).toBe(true)
  })
  test('revisão: o acesso do MESMO plano não vira "os dois planos"; a compra do período seguinte segue ao funil', async () => {
    const q = setup()
    q.addOffer(codePlan)
    q.setProduct(200, codePlan.slug)
    q.setAccess([componentAccess(codePlan.slug)])
    const response = await q.routes.commerce.POST(request({ action: 'inspect', origin: fromPage }))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.message).not.toBe(PLAN_GROUP_MANAGE_MESSAGE)
    expect(q.calls.some((c) => c.path === '/funnel/internal/commerce/inspect')).toBe(true)
  })
  test('fora do grupo o BFF nem lê a oferta de cada acesso', async () => {
    const q = setup()
    q.addOffer(community)
    q.setAccess([componentAccess('curso-avulso')])
    const response = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: { kind: 'community' } }),
    )
    expect(response.status).toBe(200)
    expect(q.reads.some((r) => r === '/catalog/offers/curso-avulso')).toBe(false)
  })
})

// Sem telas de instituição (03/12/2026): a origem continua no contrato do core, mas nada vende por ela.
describe('a origem da inscrição de uma instituição não vende mais', () => {
  const fromEnrollment = {
    kind: 'institution-enrollment',
    enrollmentId: '70000000-0000-4000-8000-000000000014',
  }
  test('404 antes de recuperar uma compra, de ler o serviço ou de ir ao funil', async () => {
    for (const action of ['inspect', 'pay', 'status', 'restart', 'quote']) {
      const q = setup()
      const response = await q.routes.commerce.POST(
        request({ action, origin: fromEnrollment, data: {} }),
      )
      expect(response.status).toBe(404)
      expect(await response.json()).toEqual({
        error: {
          code: 'COMMERCE_UNAVAILABLE',
          message: 'Esta oferta não está disponível neste local.',
        },
      })
      expect(q.calls).toEqual([])
      expect(q.reads).toEqual([])
    }
  })
  test('o lugar antigo da inscrição não vale mais: o pedido cai no lugar padrão da origem', async () => {
    const q = setup()
    await q.routes.commerce.POST(
      request({ action: 'inspect', origin: { kind: 'community' }, place: 'pais-codigo' }),
    )
    const inspect = q.calls.find((c) => c.path === '/funnel/internal/commerce/inspect')?.body as
      | Record<string, unknown>
      | undefined
    expect(inspect?.place).toBe('inicio')
  })
})

// Lote 15 (Famílias e Escolas, 29/11/2026): as origens da tela Planos eram só do Kids. Com o corte
// da área dos pais (camada 3) não há mais conta que compre no Kids, e o Família nunca as vendeu.
describe('as origens da tela Planos não vendem mais', () => {
  test('o Família recusa o plano e o perfil extra com 404, sem ler o catálogo nem ir ao funil', async () => {
    for (const planos of [
      { kind: 'family-plan', offerRef: offer.slug },
      { kind: 'extra-profile', slot: 2 },
    ]) {
      const q = setup()
      const response = await q.routes.commerce.POST(request({ action: 'inspect', origin: planos }))
      expect(response.status).toBe(404)
      expect(q.calls).toEqual([])
    }
  })
})

describe('no Kids nenhuma sessão compra (corte da área dos pais, camada 3)', () => {
  test('a conta própria e a claim antiga do responsável são recusadas antes do serviço', async () => {
    for (const user of [
      buyer,
      {
        ...buyer,
        kids: { kind: 'parent', sessionId: 'parent-session', authenticatedAt: 123 },
      } as unknown as SessionUser,
    ]) {
      const q = setup()
      q.setAudience('kids')
      q.setUser(user)
      expect(
        (
          await q.routes.commerce.POST(
            request({ action: 'inspect', origin: { kind: 'community' } }),
          )
        ).status,
      ).toBe(403)
      expect((await q.routes.commercePromotions.GET()).status).toBe(403)
      expect((await q.routes.commercePending.GET()).status).toBe(403)
      expect(q.calls).toEqual([])
      expect(q.reads).toEqual([])
    }
  })
})
