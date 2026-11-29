import { beforeEach, describe, expect, test } from 'bun:test'
import type { CommerceBlock, CommerceCatalogOffer } from '@sistemazero/core/commerce'
import type { CommerceAccess } from '../src/lib/commerce-eligibility'
import type { SessionUser } from '../src/lib/types'
import {
  type CommerceRouteDeps,
  createCommerceRoutes,
  FAMILY_PLAN_ACTIVE_MESSAGE,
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
  kids: { kind: 'parent', sessionId: 'parent-session', authenticatedAt: 123 },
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
    audience: 'kids',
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
  // Lote 14: a inscrição pelo código (`GET /institutions/enrollments/:id`) e a resposta do funil.
  let enrollment: { status: number; body: unknown } = {
    status: 404,
    body: { error: { code: 'ENROLLMENT_NOT_FOUND' } },
  }
  let funnel: { status: number; body: unknown } | null = null
  let audience: 'kids' | 'adult' = 'kids'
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
        if (path.startsWith('/institutions/enrollments/'))
          return reply<T>(enrollment.body, enrollment.status)
        return reply<T>({ items: access }, accessStatus)
      },
      async gatewayFetchHmac<T>(path: string, options?: CallOpts) {
        calls.push({ path, body: options?.body })
        if (path.endsWith('/pending'))
          return reply<T>({
            items: [
              { checkoutId: '60000000-0000-4000-8000-000000000001', origin, title: offer.name },
            ],
          })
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
    setEnrollment: (status: number, body: unknown) => {
      enrollment = { status, body }
    },
    setFunnel: (status: number, body: unknown) => {
      funnel = { status, body }
    },
    setAudience: (value: 'kids' | 'adult') => {
      audience = value
    },
  }
}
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
    q.setUser({
      ...buyer,
      kids: { kind: 'student', sessionId: 'student', deviceId: 'device', grantId: 'grant' },
    })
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
  test('assinante Kids vê o curso incluído e não resgata uma bolsa', async () => {
    const q = setup()
    q.setAccess([
      {
        productId: 'comunidade',
        offerId: null,
        kind: 'paid',
        expiresAt: null,
        accessType: 'all_kids_courses',
        courseRef: null,
      },
    ])
    for (const action of ['inspect', 'redeem']) {
      const response = await q.routes.commerce.POST(request({ action, origin }))
      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        mode: 'included',
        courseTitle: 'Cadê',
        continueUrl: '/pais/familia',
      })
    }
    expect(
      q.calls
        .filter((c) => c.path.includes('member-gifts'))
        .every((c) => (c.body as { action: string }).action === 'inspect'),
    ).toBe(true)
  })
  test('chave adulta, comunidade e outro curso não substituem o presente Kids', async () => {
    const q = setup()
    q.setAccess([
      {
        productId: 'adulto',
        offerId: null,
        kind: 'paid',
        expiresAt: null,
        accessType: 'all_courses',
      },
      {
        productId: 'comunidade',
        offerId: null,
        kind: 'paid',
        expiresAt: null,
        accessType: 'community',
        courseRef: 'cade',
      },
      {
        productId: 'outro',
        offerId: null,
        kind: 'manual',
        expiresAt: null,
        accessType: 'course',
        courseRef: 'outro',
      },
    ])
    const response = await q.routes.commerce.POST(request({ action: 'inspect', origin }))
    expect((await response.json()).mode).toBe('gift')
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
      place: 'pais-curso-fechado',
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
      request({ action: 'inspect', origin: fromCourse, place: 'pais-cursos' }),
    )
    expect(funnelCall(q, 'inspect')?.place).toBe('pais-cursos')
    q.calls.length = 0
    await q.routes.commerce.POST(request({ action: 'inspect', origin: fromCourse, place: 'admin' }))
    expect(funnelCall(q, 'inspect')?.place).toBe('pais-curso-fechado')
    q.calls.length = 0
    await q.routes.commerce.POST(request({ action: 'inspect', origin: { kind: 'community' } }))
    expect(funnelCall(q, 'inspect')?.place).toBe('pais-inicio')
    q.calls.length = 0
    q.setBlock({ kind: 'purchase', offerRef: guia.slug })
    await q.routes.commerce.POST(request({ action: 'inspect', origin, place: 'pais-inicio' }))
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
      manageUrl: '/pais/conta',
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

// Lote 14 (Famílias e Escolas, 29/11/2026): o plano pelo código só com a inscrição da instituição.
describe('lote 14: a origem da inscrição pelo código', () => {
  const enrollmentId = '70000000-0000-4000-8000-000000000014'
  const fromEnrollment = { kind: 'institution-enrollment', enrollmentId }
  const sixMonths: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000016',
    slug: 'plano-familia-codigo-6-meses',
    name: 'Plano da família pelo código · 6 meses',
    priceCents: 39900,
    pricingMode: 'one_time',
    billingIntervalMonths: null,
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    product: {
      ...offer.product,
      id: '50000000-0000-4000-8000-000000000015',
      sku: 'plano-familia-codigo',
    },
    content: { maxProfiles: 2, altOffer: { slug: 'plano-familia-codigo-mensal' } },
  }
  const monthly: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000015',
    slug: 'plano-familia-codigo-mensal',
    name: 'Plano da família pelo código · Assinatura mensal',
    priceCents: 6990,
    product: sixMonths.product,
    content: { maxProfiles: 2, altOffer: { slug: sixMonths.slug } },
  }
  const community: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000017',
    slug: 'comunidade-dos-criadores-mensal',
    product: {
      ...offer.product,
      id: '50000000-0000-4000-8000-000000000017',
      sku: 'comunidade-dos-criadores',
    },
  }
  const view = (payable: boolean) => ({
    enrollment: {
      id: enrollmentId,
      code: 'GIRASSOL-CRIAR',
      institutionName: 'Clínica Girassol',
      institutionKind: 'clinica',
      status: 'aguardando_pagamento',
      payable,
      child: { profileId: null, name: 'Theo Lima' },
      grade: null,
      professionalName: 'Camila L.',
      authorization: {
        version: 'inscricao-2026-12-v1',
        text: 'Autorizo Camila L., da Clínica Girassol, a ver o posto de Theo Lima.',
        at: '2026-11-29T12:00:00.000Z',
      },
      confirmedAt: null,
      endedAt: null,
      createdAt: '2026-11-29T12:00:00.000Z',
    },
  })
  const funnelCall = (q: ReturnType<typeof setup>, action: string) =>
    q.calls.find((c) => c.path === `/funnel/internal/commerce/${action}`)?.body as
      | Record<string, unknown>
      | undefined
  function withPlan() {
    const q = setup()
    q.addOffer(monthly)
    q.addOffer(sixMonths)
    q.addOffer(community)
    q.setEnrollment(200, view(true))
    return q
  }
  test('inscrição pagável: o funil recebe a oferta mensal, a origem e o lugar da área dos pais', async () => {
    const q = withPlan()
    const response = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: fromEnrollment, place: 'pais-inicio' }),
    )
    expect(response.status).toBe(200)
    expect(q.reads).toContain(`/institutions/enrollments/${enrollmentId}`)
    expect(funnelCall(q, 'inspect')).toMatchObject({
      origin: fromEnrollment,
      offerRef: monthly.slug,
      place: 'pais-codigo',
    })
    const body = (await response.json()) as { mode: string; plans: CommerceCatalogOffer[] }
    expect(body.mode).toBe('purchase')
    expect(body.plans.map((p) => p.slug)).toEqual([monthly.slug, sixMonths.slug])
  })
  test('o alternador troca só para a irmã de 6 meses', async () => {
    const q = withPlan()
    await q.routes.commerce.POST(
      request({ action: 'inspect', origin: fromEnrollment, offerRef: sixMonths.slug }),
    )
    expect(funnelCall(q, 'inspect')?.offerRef).toBe(sixMonths.slug)
    const other = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: fromEnrollment, offerRef: community.slug }),
    )
    expect(other.status).toBe(404)
  })
  test('inscrição que não é pagável, ou que não é da conta, não abre a compra', async () => {
    const q = withPlan()
    q.setEnrollment(200, view(false))
    const closed = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: fromEnrollment, offerRef: monthly.slug }),
    )
    expect(closed.status).toBe(404)
    q.setEnrollment(404, { error: { code: 'ENROLLMENT_NOT_FOUND' } })
    const missing = await q.routes.commerce.POST(
      request({ action: 'pay', origin: fromEnrollment, offerRef: monthly.slug }),
    )
    expect(missing.status).toBe(404)
    expect(funnelCall(q, 'inspect')).toBeUndefined()
    expect(funnelCall(q, 'pay')).toBeUndefined()
  })
  test('o serviço fora do ar: "tente de novo", sem cobrar', async () => {
    const q = withPlan()
    q.setEnrollment(503, { error: { code: 'SERVICE_UNAVAILABLE' } })
    const response = await q.routes.commerce.POST(
      request({ action: 'pay', origin: fromEnrollment, offerRef: monthly.slug }),
    )
    expect(response.status).toBe(503)
    expect(funnelCall(q, 'pay')).toBeUndefined()
  })
  test('no app adulto a origem não existe: 404 antes de recuperar ou ler a inscrição', async () => {
    const q = withPlan()
    q.setAudience('adult')
    const response = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: fromEnrollment }),
    )
    expect(response.status).toBe(404)
    expect(q.calls).toEqual([])
    expect(q.reads.some((r) => r.startsWith('/institutions/'))).toBe(false)
  })
  test('com a Comunidade ativa: "Inscrever sem pagar", de volta à página do código', async () => {
    const q = withPlan()
    q.setAccess([
      {
        productId: '50000000-0000-4000-8000-000000000099',
        offerId: community.slug,
        kind: 'paid',
        expiresAt: null,
        accessType: 'all_kids_courses',
      },
    ])
    const response = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: fromEnrollment, offerRef: monthly.slug }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      mode: 'manage',
      message: FAMILY_PLAN_ACTIVE_MESSAGE,
      manageUrl: '/pais/codigo/GIRASSOL-CRIAR',
      manageLabel: 'Inscrever sem pagar',
    })
    expect(funnelCall(q, 'inspect')).toBeUndefined()
  })
  test('o 409 FAMILY_PLAN_ACTIVE do funil (o plano de 6 meses no combo) vira a mesma tela', async () => {
    const q = withPlan()
    q.setFunnel(409, {
      error: { code: 'FAMILY_PLAN_ACTIVE', message: FAMILY_PLAN_ACTIVE_MESSAGE },
    })
    const response = await q.routes.commerce.POST(
      request({ action: 'pay', origin: fromEnrollment, offerRef: monthly.slug, data: {} }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      mode: 'manage',
      manageUrl: '/pais/codigo/GIRASSOL-CRIAR',
      manageLabel: 'Inscrever sem pagar',
    })
  })
  test('outro erro do funil passa com o código e a frase do servidor', async () => {
    const q = withPlan()
    const refused = {
      error: {
        code: 'INSTITUTION_CODE_UNAVAILABLE',
        message: 'As inscrições por este código não estão abertas agora.',
      },
    }
    q.setFunnel(409, refused)
    const response = await q.routes.commerce.POST(
      request({ action: 'pay', origin: fromEnrollment, offerRef: monthly.slug, data: {} }),
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual(refused)
  })
  test('o lugar da inscrição nunca vale para outra origem', async () => {
    const q = setup()
    q.addOffer(community)
    await q.routes.commerce.POST(
      request({ action: 'inspect', origin: { kind: 'community' }, place: 'pais-codigo' }),
    )
    expect(funnelCall(q, 'inspect')?.place).toBe('pais-inicio')
  })
})

// Lote 15 (Famílias e Escolas, 29/11/2026): a tela Planos no mini checkout.
describe('lote 15: as origens da tela Planos', () => {
  const codeMonthly: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000151',
    slug: 'plano-familia-codigo-mensal',
    priceCents: 6990,
    product: {
      ...offer.product,
      id: '50000000-0000-4000-8000-000000000151',
      sku: 'plano-familia-codigo',
    },
    content: { maxProfiles: 2, altOffer: { slug: 'plano-familia-codigo-6-meses' } },
  }
  const communityMonthly: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000152',
    slug: 'comunidade-dos-criadores-mensal',
    priceCents: 9700,
    product: {
      ...offer.product,
      id: '50000000-0000-4000-8000-000000000152',
      sku: 'comunidade-dos-criadores',
    },
    content: { maxProfiles: 2, altOffer: { slug: 'comunidade-dos-criadores-anual' } },
  }
  const extraProfile: CommerceCatalogOffer = {
    ...offer,
    id: '40000000-0000-4000-8000-000000000153',
    slug: 'perfil-extra-mensal',
    priceCents: 3990,
    product: { ...offer.product, id: '50000000-0000-4000-8000-000000000153', sku: 'perfil-extra' },
  }
  const toCommunity = { kind: 'family-plan', offerRef: communityMonthly.slug }
  const slot2 = { kind: 'extra-profile', slot: 2 }
  const funnelCall = (q: ReturnType<typeof setup>, action: string) =>
    q.calls.find((c) => c.path === `/funnel/internal/commerce/${action}`)?.body as
      | Record<string, unknown>
      | undefined
  function planos() {
    const q = setup()
    for (const value of [codeMonthly, communityMonthly, extraProfile]) q.addOffer(value)
    // A conta TEM o outro plano: a régua local mandaria a "Conta"; aqui quem decide é o funil.
    q.setAccess([
      {
        productId: '50000000-0000-4000-8000-000000000099',
        offerId: codeMonthly.slug,
        kind: 'paid',
        expiresAt: null,
        accessType: 'all_kids_courses',
      },
    ])
    return q
  }
  test('troca para o outro plano: o funil decide, com a origem, a oferta e o lugar pais-planos', async () => {
    const q = planos()
    const response = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: toCommunity, place: 'pais-inicio' }),
    )
    expect(response.status).toBe(200)
    expect(funnelCall(q, 'inspect')).toMatchObject({
      origin: toCommunity,
      offerRef: communityMonthly.slug,
      place: 'pais-planos',
    })
    // A elegibilidade local não roda e não há alternador.
    expect(q.reads.includes('/members/commerce/access')).toBe(false)
    expect((await response.json()).plans).toBeUndefined()
  })
  test('o valor da troca (planChange) e o erro do funil passam como vieram', async () => {
    const q = planos()
    const planChange = {
      changeId: null,
      creditCents: 6990,
      firstChargeCents: 2710,
      listPriceCents: 9700,
      recurringFrom: '2026-10-03',
      fromOfferSlug: codeMonthly.slug,
    }
    q.setFunnel(200, {
      checkoutId: '60000000-0000-4000-8000-000000000015',
      status: 'READY',
      planChange,
    })
    const ok = await q.routes.commerce.POST(request({ action: 'inspect', origin: toCommunity }))
    expect((await ok.json()).planChange).toEqual(planChange)
    const stale = {
      error: {
        code: 'PLAN_CHANGE_STALE',
        message: 'Seu plano mudou desde que você abriu esta tela. Confira o valor de novo.',
      },
    }
    q.setFunnel(409, stale)
    const refused = await q.routes.commerce.POST(
      request({ action: 'pay', origin: toCommunity, offerRef: communityMonthly.slug, data: {} }),
    )
    expect(refused.status).toBe(409)
    expect(await refused.json()).toEqual(stale)
  })
  test('a compra do pedido guardado com a antiga ainda parando: 409 PLAN_CHANGE_BUSY passa com a frase', async () => {
    const q = planos()
    const ready = { ...toCommunity, changeId: 'a0000000-0000-4000-8000-000000000015' }
    const busy = {
      error: {
        code: 'PLAN_CHANGE_BUSY',
        message:
          'Há uma cobrança ou alteração da sua assinatura em andamento. Tente de novo em alguns minutos.',
      },
    }
    q.setFunnel(409, busy)
    const inspect = await q.routes.commerce.POST(request({ action: 'inspect', origin: ready }))
    expect(inspect.status).toBe(409)
    expect(await inspect.json()).toEqual(busy)
    expect(funnelCall(q, 'inspect')).toMatchObject({ origin: ready, place: 'pais-planos' })
    const pay = await q.routes.commerce.POST(
      request({ action: 'pay', origin: ready, offerRef: communityMonthly.slug, data: {} }),
    )
    expect(pay.status).toBe(409)
    expect(await pay.json()).toEqual(busy)
  })
  test('oferta fora do grupo, outro plano no corpo ou o app adulto: 404 sem cobrar', async () => {
    const q = planos()
    const outside = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: { kind: 'family-plan', offerRef: offer.slug } }),
    )
    expect(outside.status).toBe(404)
    const sibling = await q.routes.commerce.POST(
      request({ action: 'inspect', origin: toCommunity, offerRef: codeMonthly.slug }),
    )
    expect(sibling.status).toBe(404)
    const adult = planos()
    adult.setAudience('adult')
    const blocked = await adult.routes.commerce.POST(
      request({ action: 'inspect', origin: toCommunity }),
    )
    expect(blocked.status).toBe(404)
    expect(adult.calls).toEqual([])
    expect(funnelCall(q, 'inspect')).toBeUndefined()
  })
  test('perfil extra: a vaga vai ao funil com a oferta do perfil extra, sem a régua local', async () => {
    const q = planos()
    q.setAccess([
      {
        productId: extraProfile.product.id,
        offerId: extraProfile.slug,
        kind: 'paid',
        expiresAt: null,
      },
    ])
    const response = await q.routes.commerce.POST(request({ action: 'inspect', origin: slot2 }))
    expect(response.status).toBe(200)
    expect(funnelCall(q, 'inspect')).toMatchObject({
      origin: slot2,
      offerRef: extraProfile.slug,
      place: 'pais-planos',
    })
    expect(q.reads.includes('/members/commerce/access')).toBe(false)
  })
  test('perfil extra sem a oferta no catálogo (ou com outra): 404', async () => {
    const q = setup()
    // Sem `perfil-extra-mensal`, o catálogo falso devolve a oferta padrão (outro produto).
    const response = await q.routes.commerce.POST(request({ action: 'inspect', origin: slot2 }))
    expect(response.status).toBe(404)
    expect(q.calls.some((c) => c.path === '/funnel/internal/commerce/inspect')).toBe(false)
  })
  test('o lugar pais-planos nunca vale para outra origem', async () => {
    const q = setup()
    await q.routes.commerce.POST(
      request({ action: 'inspect', origin: { kind: 'community' }, place: 'pais-planos' }),
    )
    expect(funnelCall(q, 'inspect')?.place).toBe('pais-inicio')
  })
})
