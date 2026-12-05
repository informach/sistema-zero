import { beforeEach, describe, expect, test } from 'bun:test'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { clearOfferCache } from '../../src/server/catalog'
import { handleMemberCommerce, type MemberCommerceDeps } from '../../src/server/member-commerce'
import { makeGrantMembers } from '../../src/server/members-grant'
import { fakeAcceptedDeliveryPort } from '../fakes/accepted-delivery-port'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'
import { createFakeMemberCommerceStore } from '../fakes/fake-member-commerce-store'

// Lote 14 (Famílias e Escolas): a inscrição pelo código no mini checkout. E1 do Sistema Zero Escola
// (04/12/2026): a inscrição pelo código, a confirmação no `institutions` e o `enroll-existing-plan`
// saíram. Fica a guarda: o plano pelo código só pela tela Planos, e a origem da inscrição é recusada.

const accountId = '10000000-0000-4000-8000-000000000001'
const E1 = '40000000-0000-4000-8000-0000000000e1'
const TOKEN = 'internal-secret'

const base: CommerceCatalogOffer = {
  id: '20000000-0000-4000-8000-000000000001',
  slug: 'curso-qa',
  name: 'Curso de teste',
  status: 'active',
  isAvailable: true,
  priceCents: 3700,
  pricingMode: 'one_time',
  billingIntervalMonths: null,
  installmentsMax: 1,
  accessMode: 'fixed',
  accessDurationValue: 7,
  accessDurationUnit: 'days',
  product: {
    id: '30000000-0000-4000-8000-000000000001',
    audience: 'kids',
    sku: 'CURSO',
    name: 'Curso',
    status: 'active',
  },
  content: null,
  includes: [],
}
const codeProduct = {
  ...base.product,
  id: '30000000-0000-4000-8000-000000000013',
  sku: 'plano-familia-codigo',
  kind: 'bundle' as const,
}
const monthly: CommerceCatalogOffer = {
  ...base,
  id: '20000000-0000-4000-8000-000000000015',
  slug: 'plano-familia-codigo-mensal',
  name: 'Plano da família pelo código · Assinatura mensal',
  priceCents: 6990,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  accessMode: 'billing_cycle',
  accessDurationValue: null,
  accessDurationUnit: null,
  product: codeProduct,
  content: {
    paymentMethods: ['card'],
    maxProfiles: 2,
    altOffer: { slug: 'plano-familia-codigo-6-meses', label: '6 meses no Pix' },
  },
}
const sixMonths: CommerceCatalogOffer = {
  ...base,
  id: '20000000-0000-4000-8000-000000000013',
  slug: 'plano-familia-codigo-6-meses',
  name: 'Plano da família pelo código · 6 meses',
  priceCents: 39900,
  accessMode: 'fixed',
  accessDurationValue: 6,
  accessDurationUnit: 'months',
  product: codeProduct,
  content: {
    paymentMethods: ['pix'],
    maxProfiles: 2,
    altOffer: { slug: 'plano-familia-codigo-mensal', label: 'Prefiro o mensal no cartão' },
  },
}
const community: CommerceCatalogOffer = {
  ...base,
  id: '20000000-0000-4000-8000-000000000014',
  slug: 'comunidade-dos-criadores-mensal',
  name: 'Comunidade dos Criadores',
  priceCents: 9700,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  accessMode: 'billing_cycle',
  accessDurationValue: null,
  accessDurationUnit: null,
  product: {
    ...base.product,
    id: '30000000-0000-4000-8000-000000000014',
    sku: 'comunidade-dos-criadores',
    kind: 'bundle',
  },
  content: { maxProfiles: 2 },
}

const contactData = { cpf: '52998224725', telefone: '11988887777' }
const pixData = { method: 'pix', acceptedTerms: true, termsVersion: 'qa', contact: contactData }

type Origin = Record<string, unknown>
const enrollment = (enrollmentId = E1): Origin => ({
  kind: 'institution-enrollment',
  enrollmentId,
})
const account = { userId: accountId, email: 'ana@example.com', name: 'Ana Souza', audience: 'kids' }

function request(body: unknown) {
  return new Request('http://funnel/api/internal/commerce/x', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-internal-token': TOKEN },
    body: JSON.stringify(body),
  })
}

function setup() {
  const state = createFakeRepo()
  const gw = createFakeGateway()
  const byRef = new Map<string, CommerceCatalogOffer>(
    [base, monthly, sixMonths, community].flatMap((o) => [
      [o.slug, o],
      [o.id, o],
    ]),
  )
  gw.gateway.getOffer = async (ref) =>
    byRef.has(ref) ? { status: 200, body: byRef.get(ref) } : { status: 404, body: null }
  const { store, checkouts } = createFakeMemberCommerceStore(state)
  const log = () => {}
  const grantMembers = makeGrantMembers({
    gateway: gw.gateway,
    resolveOffer: () => null,
    repo: state.repo,
    log,
  })
  const deps: MemberCommerceDeps = {
    internalToken: TOKEN,
    repo: state.repo,
    gateway: gw.gateway,
    store,
    checkout: { log, grantMembers },
    funnelUrl: 'https://funnel.example.com',
    termsForOffer: () => ({ url: 'https://funnel.example.com/termos', version: 'qa' }),
  }
  deps.checkout.deliverAcceptedPurchase = fakeAcceptedDeliveryPort(() => ({
    repo: state.repo,
    ...deps.checkout,
  }))
  const call = async (action: string, body: Record<string, unknown>) =>
    handleMemberCommerce(request({ account, ...body }), action, deps)
  return { state, gw, store, checkouts, call }
}

async function errorOf(response: Response): Promise<string> {
  return ((await response.json()) as { error: { code: string } }).error.code
}

describe('E1: a guarda do plano pelo código no mini checkout', () => {
  beforeEach(() => clearOfferCache())

  test('o plano pelo código por qualquer origem que não é a tela Planos dá 403, sem cobrar', async () => {
    const ctx = setup()
    const origins: Origin[] = [
      { kind: 'community' },
      { kind: 'promotion', offerRef: monthly.slug },
      { kind: 'offer', offerRef: monthly.slug },
      {
        kind: 'lesson',
        courseSlug: 'cade-todo-mundo',
        lessonId: '50000000-0000-4000-8000-000000000001',
        blockId: '50000000-0000-4000-8000-000000000002',
      },
    ]
    for (const origin of origins) {
      for (const action of ['inspect', 'quote', 'pay']) {
        const response = await ctx.call(action, { origin, offerRef: monthly.slug, data: pixData })
        expect(response.status).toBe(403)
        expect(await errorOf(response)).toBe('CODE_PLAN_REQUIRES_INSTITUTION')
      }
    }
    expect(ctx.gw.calls.create).toHaveLength(0)
    expect(ctx.checkouts.size).toBe(0)
  })

  test('a origem da inscrição pelo código dá 403 com qualquer oferta, sem cobrar', async () => {
    const ctx = setup()
    for (const offer of [monthly, sixMonths, base, community]) {
      for (const action of ['inspect', 'quote', 'pay']) {
        const response = await ctx.call(action, {
          origin: enrollment(),
          offerRef: offer.slug,
          data: pixData,
        })
        expect(response.status).toBe(403)
        expect(await errorOf(response)).toBe('INSTITUTION_ENROLLMENT_CLOSED')
      }
    }
    expect(ctx.gw.calls.create).toHaveLength(0)
    expect(ctx.checkouts.size).toBe(0)
  })

  test('o enroll-existing-plan saiu: ação desconhecida (404)', async () => {
    const ctx = setup()
    const response = await ctx.call('enroll-existing-plan', { origin: enrollment() })
    expect(response.status).toBe(404)
    expect(await errorOf(response)).toBe('NOT_FOUND')
  })

  test('não regressão: um curso pela origem da Comunidade segue sem a guarda', async () => {
    const ctx = setup()
    const response = await ctx.call('inspect', {
      origin: { kind: 'community' },
      offerRef: base.slug,
    })
    expect(response.status).toBe(200)
  })
})
