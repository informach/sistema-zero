import { beforeEach, describe, expect, test } from 'bun:test'
import {
  type CommerceCatalogOffer,
  captureFinancialSourceSnapshot,
  purchasedOfferFingerprint,
} from '@sistemazero/core/commerce'
import { makeAcceptedPurchaseDelivery } from '../../src/server/accepted-purchase-delivery'
import { clearOfferCache } from '../../src/server/catalog'
import { handleMemberCommerce, type MemberCommerceDeps } from '../../src/server/member-commerce'
import { makeGrantMembers } from '../../src/server/members-grant'
import { fakeAcceptedDeliveryPort } from '../fakes/accepted-delivery-port'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'
import { createFakeMemberCommerceStore } from '../fakes/fake-member-commerce-store'

const accountId = '10000000-0000-4000-8000-000000000001'
const offer: CommerceCatalogOffer = {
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
const input = {
  account: { userId: accountId, email: 'ana@example.com', name: 'Ana Souza', audience: 'kids' },
  origin: { kind: 'promotion', offerRef: offer.slug },
  offerRef: offer.slug,
}
function request(body: unknown, token = 'internal-secret') {
  return new Request('http://funnel/api/internal/commerce/inspect', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-internal-token': token },
    body: JSON.stringify(body),
  })
}
function setup() {
  const state = createFakeRepo()
  const gw = createFakeGateway()
  gw.gateway.getOffer = async () => ({ status: 200, body: offer })
  // A loja fiel à de Postgres (chaves pelo `commerceOriginKey`), compartilhada com o lote 14.
  const { store } = createFakeMemberCommerceStore(state)
  const deps: MemberCommerceDeps = {
    internalToken: 'internal-secret',
    repo: state.repo,
    gateway: gw.gateway,
    store,
    checkout: {},
    funnelUrl: 'https://funnel.example.com',
    termsForOffer: () => ({ url: 'https://funnel.example.com/termos', version: 'qa' }),
  }
  deps.checkout.deliverAcceptedPurchase = fakeAcceptedDeliveryPort(() => ({
    repo: state.repo,
    ...deps.checkout,
  }))
  return { deps, gw, state }
}
describe('checkout da conta autenticada', () => {
  beforeEach(() => clearOfferCache())
  test('the authenticated account owns delivery even when its former email now resolves to another account', async () => {
    const { deps, gw, state } = setup(),
      paymentId = crypto.randomUUID(),
      otherAccountId = crypto.randomUUID(),
      now = '2027-02-01T12:00:00.000Z'
    gw.setCreateResult(201, { id: paymentId, status: 'PENDING' })
    const checkout = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const create = gw.gateway.createPayment
    gw.gateway.createPayment = async (...args) => {
      const reserved = [...state.acceptedPurchases.values()][0]!
      expect(reserved.context.buyerAccountId).toBe(accountId)
      expect(reserved.buyer).toBeNull()
      expect(
        (await deps.store.owned(checkout.checkoutId, accountId))?.dispatchPlan?.buyerAccountId,
      ).toBe(accountId)
      return create(...args)
    }
    const response = await handleMemberCommerce(
      request({
        ...input,
        checkoutId: checkout.checkoutId,
        data: {
          method: 'card',
          acceptedTerms: true,
          termsVersion: 'qa',
          token: 'provider-token',
          brand: 'visa',
          last4: '1111',
          installments: 1,
          contact: { cpf: '52998224725', telefone: '11988887777' },
        },
      }),
      'pay',
      deps,
    )
    expect(response.status).toBe(200)
    const accepted = [...state.acceptedPurchases.values()][0]!
    expect(accepted.paymentId).toBe(paymentId)
    // The original account changed its email. The old address now belongs to a different account.
    gw.setEnsureBuyerStatus(200, { userId: otherAccountId, created: false })
    const captured = await captureFinancialSourceSnapshot(
      {
        source: { kind: 'payment', id: paymentId },
        consumerId: 'actual-money-owner',
        status: 'PAID',
        billingIntervalMonths: null,
        renewalStoppedAt: null,
        purchaseContract: {
          version: 1,
          id: accepted.id,
          hash: await purchasedOfferFingerprint(accepted.context.offerSnapshot),
        },
        captures: [
          {
            paymentId,
            providerPaymentId: 'owned-native-capture',
            state: 'PAID',
            amountInCents: String(accepted.context.offerSnapshot.chargedPriceCents),
            currency: 'BRL',
            paidAt: now,
            refundedAt: null,
            ledgerConfirmed: true,
            billingPeriod: null,
          },
        ],
      },
      { sourceVersion: 1, capturedAt: now },
    )
    gw.gateway.readCurrentFinancialSource = async () => ({
      status: 200,
      financialConsumerId: 'actual-money-owner',
      body: {
        version: 1,
        reference: {
          version: 1,
          eventId: '12345678-1234-4234-8234-123456789012',
          source: { kind: 'payment', id: paymentId },
          consumerId: 'actual-money-owner',
          sourceVersion: 1,
          snapshotHash: captured.snapshotHash,
        },
        snapshot: captured.snapshot,
        observedAt: now,
      },
    })
    const deliver = makeAcceptedPurchaseDelivery({
      repo: state.repo,
      gateway: gw.gateway,
      clock: () => new Date(now),
    })
    const bind = state.repo.bindAcceptedPurchaseBuyer
    let failBinding = true
    state.repo.bindAcceptedPurchaseBuyer = async (owner) => {
      if (failBinding) {
        failBinding = false
        throw new Error('controlled-buyer-binding-outage')
      }
      return bind(owner)
    }
    const notice = { contractId: accepted.id, paymentId, subscriptionId: null, paidAt: now }
    await expect(deliver(notice, { mode: 'authenticated-response' })).rejects.toThrow(
      'controlled-buyer-binding-outage',
    )
    expect(gw.calls.grant).toHaveLength(0)
    expect(gw.calls.ensureBuyer).toHaveLength(0)
    await deliver(notice, { mode: 'authenticated-response' })
    expect(gw.calls.grant[0]?.input).toMatchObject({ userId: accountId })
    expect((await state.repo.acceptedPurchase(accepted.id))?.buyer?.accountId).toBe(accountId)
    expect(gw.calls.ensureBuyer).toHaveLength(0)
  })
  test('status remove o token quando a entrega concluiu antes de falhar a limpeza local', async () => {
    const { deps, gw, state } = setup()
    gw.setStatus('PAID')
    deps.checkout.grantMembers = async (lead) => {
      state.leads.get(lead.id)!.membersGrantedAt = new Date()
    }
    const clear = deps.store.clearRecordedPlan
    let fail = true
    deps.store.clearRecordedPlan = async (...args) => {
      if (fail) {
        fail = false
        throw new Error('Falha de limpeza')
      }
      return clear(...args)
    }
    const checkout = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: checkout.checkoutId }
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'token',
      brand: 'visa',
      last4: '1111',
      installments: 1,
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    await expect(handleMemberCommerce(request({ ...base, data }), 'pay', deps)).rejects.toThrow(
      'Falha de limpeza',
    )
    expect((await deps.store.owned(checkout.checkoutId, accountId))?.dispatchPlan).toBeTruthy()
    expect(await (await handleMemberCommerce(request(base), 'status', deps)).json()).toMatchObject({
      status: 'PAID',
      accessGranted: true,
    })
    expect((await deps.store.owned(checkout.checkoutId, accountId))?.dispatchPlan).toBeNull()
    expect(gw.calls.create).toHaveLength(1)
  })
  test('VALIDATION_ERROR sem prova de fase não descarta uma tentativa possivelmente cobrada', async () => {
    const { deps, gw } = setup()
    const checkout = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: checkout.checkoutId }
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'token',
      brand: 'visa',
      last4: '1111',
      installments: 1,
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    gw.setCreateResult(400, {
      error: { code: 'VALIDATION_ERROR', message: 'Falha em fase desconhecida' },
    })
    expect((await handleMemberCommerce(request({ ...base, data }), 'pay', deps)).status).toBe(502)
    expect((await (await handleMemberCommerce(request(base), 'status', deps)).json()).status).toBe(
      'PROCESSING',
    )
  })
  test('R01: resposta perdida é reconciliada com corpo/chave originais mesmo após mudar o preço', async () => {
    const { deps, gw, state } = setup()
    gw.setStatus('PAID')
    const create = gw.gateway.createPayment
    let lose = true
    gw.gateway.createPayment = async (data, key) => {
      const result = await create(data, key)
      if (lose) {
        lose = false
        return { status: 504, body: null }
      }
      return result
    }
    const checkout = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: checkout.checkoutId }
    const card = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'provider-token',
      brand: 'visa',
      last4: '1111',
      installments: 1,
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    expect((await handleMemberCommerce(request({ ...base, data: card }), 'pay', deps)).status).toBe(
      502,
    )
    gw.setOfferPrice(4700)
    gw.gateway.getOffer = async () => ({ status: 503, body: null })
    expect(
      (await handleMemberCommerce(request({ ...base, data: { resume: true } }), 'pay', deps))
        .status,
    ).toBe(200)
    expect(gw.calls.create).toHaveLength(2)
    expect(gw.calls.create[0]).toEqual(gw.calls.create[1])
    expect([...state.leads.values()][0]?.paidAt).toBeTruthy()
  })
  test('R03: rejeição comprovada antes da criação libera correção, mas falha desconhecida conserva a intenção', async () => {
    const { deps, gw } = setup()
    const checkout = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: checkout.checkoutId }
    const card = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'rejected-token',
      brand: 'visa',
      last4: '1111',
      installments: 1,
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    gw.setCreateResult(400, {
      error: { code: 'VALIDATION_ERROR', message: 'Dados rejeitados antes da criação' },
      paymentCreation: 'not_started',
    })
    expect((await handleMemberCommerce(request({ ...base, data: card }), 'pay', deps)).status).toBe(
      400,
    )
    expect((await (await handleMemberCommerce(request(base), 'status', deps)).json()).status).toBe(
      'READY',
    )
    gw.setCreateResult(201, {
      id: 'corrected-payment',
      status: 'PENDING',
      card: { brand: 'visa', last4: '1111', installments: 1 },
    })
    expect(
      (
        await handleMemberCommerce(
          request({ ...base, data: { ...card, token: 'corrected-token' } }),
          'pay',
          deps,
        )
      ).status,
    ).toBe(200)
    expect(gw.calls.create[1]?.input).toMatchObject({ card: { token: 'corrected-token' } })
    expect(gw.calls.create[0]?.idempotencyKey).not.toBe(gw.calls.create[1]?.idempotencyKey)
  })
  test('R02: mensal e anual confirmados em paralelo adotam a mesma assinatura, mesmo com resposta perdida', async () => {
    const { deps, gw } = setup()
    const monthly = {
      ...offer,
      pricingMode: 'subscription' as const,
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
    }
    const annual = {
      ...monthly,
      id: '20000000-0000-4000-8000-000000000002',
      slug: 'curso-anual',
      billingIntervalMonths: 12,
    }
    gw.gateway.getOffer = async (ref) => ({
      status: 200,
      body: ref === annual.slug ? annual : monthly,
    })
    for (const o of [monthly, annual])
      gw.setOfferConfig(o.slug, {
        pricingMode: 'subscription',
        billingIntervalMonths: o.billingIntervalMonths,
      })
    const annualInput = {
      ...input,
      offerRef: annual.slug,
      origin: { kind: 'promotion', offerRef: annual.slug },
    }
    const a = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const b = await (await handleMemberCommerce(request(annualInput), 'inspect', deps)).json()
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'token',
      brand: 'visa',
      last4: '1111',
      birth: '1985-01-01',
      address: {
        street: 'Rua Teste',
        number: '10',
        neighborhood: 'Centro',
        zipcode: '01001000',
        city: 'São Paulo',
        state: 'SP',
      },
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    gw.setSubscriptionResult(504, null)
    const results = await Promise.all([
      handleMemberCommerce(request({ ...input, checkoutId: a.checkoutId, data }), 'pay', deps),
      handleMemberCommerce(
        request({ ...annualInput, checkoutId: b.checkoutId, data }),
        'pay',
        deps,
      ),
    ])
    expect(gw.calls.createSubscription).toHaveLength(1)
    expect(results[0]?.status).toBe(502)
    expect(await results[1]?.json()).toMatchObject({
      checkoutId: a.checkoutId,
      origin: input.origin,
      status: 'PROCESSING',
    })
    gw.setSubscriptionResult(201, {
      id: 'subscription-1',
      status: 'ACTIVE',
      firstPayment: { id: 'payment-1', status: 'PAID' },
    })
    expect(
      (
        await handleMemberCommerce(
          request({ ...input, checkoutId: a.checkoutId, data: { resume: true } }),
          'pay',
          deps,
        )
      ).status,
    ).toBe(200)
    const before = gw.calls.createSubscription.length
    expect(
      (
        await handleMemberCommerce(
          request({ ...annualInput, checkoutId: b.checkoutId, data }),
          'pay',
          deps,
        )
      ).status,
    ).toBe(200)
    expect(gw.calls.createSubscription).toHaveLength(before)
  })
  test('R02: primeira parcela falha não libera assinatura ativa; cancelamento confirmado permite outra oferta', async () => {
    const { deps, gw } = setup()
    const monthly = {
      ...offer,
      pricingMode: 'subscription' as const,
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
    }
    const annual = {
      ...monthly,
      id: '20000000-0000-4000-8000-000000000002',
      slug: 'curso-anual',
      billingIntervalMonths: 12,
    }
    gw.gateway.getOffer = async (ref) => ({
      status: 200,
      body: ref === annual.slug ? annual : monthly,
    })
    for (const item of [monthly, annual])
      gw.setOfferConfig(item.slug, {
        pricingMode: 'subscription',
        billingIntervalMonths: item.billingIntervalMonths,
      })
    const other = {
      ...input,
      offerRef: annual.slug,
      origin: { kind: 'promotion', offerRef: annual.slug },
    }
    const a = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const b = await (await handleMemberCommerce(request(other), 'inspect', deps)).json()
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'token',
      brand: 'visa',
      last4: '1111',
      birth: '1985-01-01',
      address: {
        street: 'Rua',
        number: '10',
        neighborhood: 'Centro',
        zipcode: '01001000',
        city: 'São Paulo',
        state: 'SP',
      },
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    gw.setSubscriptionResult(201, {
      id: 'subscription-1',
      status: 'PENDING',
      firstPayment: { id: 'payment-1', status: 'FAILED' },
    })
    gw.setStatus('FAILED')
    await handleMemberCommerce(request({ ...input, checkoutId: a.checkoutId, data }), 'pay', deps)
    gw.gateway.getSubscription = async () => ({ status: 200, body: { status: 'ACTIVE' } })
    expect(
      await (
        await handleMemberCommerce(
          request({ ...other, checkoutId: b.checkoutId, data }),
          'pay',
          deps,
        )
      ).json(),
    ).toMatchObject({ checkoutId: a.checkoutId })
    expect(gw.calls.createSubscription).toHaveLength(1)
    gw.gateway.getSubscription = async () => ({ status: 503, body: null })
    await handleMemberCommerce(request({ ...other, checkoutId: b.checkoutId, data }), 'pay', deps)
    expect(gw.calls.createSubscription).toHaveLength(1)
    gw.gateway.getSubscription = async () => ({ status: 200, body: { status: 'CANCELED' } })
    gw.setSubscriptionResult(201, {
      id: 'subscription-2',
      status: 'PENDING',
      firstPayment: { id: 'payment-2', status: 'FAILED' },
    })
    expect(
      (
        await handleMemberCommerce(
          request({ ...other, checkoutId: b.checkoutId, data }),
          'pay',
          deps,
        )
      ).status,
    ).toBe(200)
    expect(gw.calls.createSubscription).toHaveLength(2)
  })
  test('R02: compra paga só libera recompra depois de confirmar o fim do direito, conservando falha fechada', async () => {
    const { deps, gw, state } = setup()
    const otherOffer = { ...offer, id: '20000000-0000-4000-8000-000000000002', slug: 'curso-outro' }
    gw.gateway.getOffer = async (ref) => ({
      status: 200,
      body: ref === otherOffer.slug ? otherOffer : offer,
    })
    const other = {
      ...input,
      offerRef: otherOffer.slug,
      origin: { kind: 'promotion', offerRef: otherOffer.slug },
    }
    const a = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const b = await (await handleMemberCommerce(request(other), 'inspect', deps)).json()
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'token',
      brand: 'visa',
      last4: '1111',
      installments: 1,
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    gw.setStatus('PAID')
    await handleMemberCommerce(request({ ...input, checkoutId: a.checkoutId, data }), 'pay', deps)
    const lead = [...state.leads.values()].find((l) => l.paymentId)!
    lead.membersGrantedAt = new Date()
    gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: { items: [{ productId: offer.product.id, kind: 'paid' }] },
    })
    expect(
      await (
        await handleMemberCommerce(
          request({ ...other, checkoutId: b.checkoutId, data }),
          'pay',
          deps,
        )
      ).json(),
    ).toMatchObject({ checkoutId: a.checkoutId })
    gw.gateway.getCommerceAccess = async () => ({ status: 503, body: null })
    await handleMemberCommerce(request({ ...other, checkoutId: b.checkoutId, data }), 'pay', deps)
    expect(gw.calls.create).toHaveLength(1)
    gw.gateway.getCommerceAccess = async () => ({ status: 200, body: { items: [] } })
    expect(
      (
        await handleMemberCommerce(
          request({ ...other, checkoutId: b.checkoutId, data }),
          'pay',
          deps,
        )
      ).status,
    ).toBe(200)
    expect(gw.calls.create).toHaveLength(2)
  })
  test('retoma recibo parcialmente gravado após falha local, sem recotar nem trocar a chave', async () => {
    const { deps, gw } = setup()
    const subscription = {
      ...offer,
      pricingMode: 'subscription' as const,
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
    }
    gw.gateway.getOffer = async () => ({ status: 200, body: subscription })
    gw.setOfferConfig(offer.slug, { pricingMode: 'subscription', billingIntervalMonths: 1 })
    const checkout = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: checkout.checkoutId }
    const setPayment = deps.repo.setPayment
    deps.repo.setPayment = async () => {
      throw new Error('Falha local depois do recibo da assinatura')
    }
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'token',
      brand: 'visa',
      last4: '1111',
      birth: '1985-01-01',
      address: {
        street: 'Rua',
        number: '10',
        neighborhood: 'Centro',
        zipcode: '01001000',
        city: 'São Paulo',
        state: 'SP',
      },
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    await expect(handleMemberCommerce(request({ ...base, data }), 'pay', deps)).rejects.toThrow(
      'Falha local',
    )
    expect((await (await handleMemberCommerce(request(base), 'status', deps)).json()).status).toBe(
      'PROCESSING',
    )
    deps.repo.setPayment = setPayment
    gw.gateway.getOffer = async () => ({ status: 503, body: null })
    expect(
      (await handleMemberCommerce(request({ ...base, data: { resume: true } }), 'pay', deps))
        .status,
    ).toBe(200)
    expect(gw.calls.createSubscription[0]).toEqual(gw.calls.createSubscription[1])
    expect((await deps.store.owned(checkout.checkoutId, accountId))?.dispatchPlan).toBeNull()
  })
  test('R04: recupera Pix pela origem sem ID, com catálogo fora; não expõe outro público/conta/origem', async () => {
    const { deps, gw, state } = setup()
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    expect((await handleMemberCommerce(request(input), 'recover', deps)).status).toBe(404)
    await handleMemberCommerce(
      request({
        ...input,
        checkoutId: body.checkoutId,
        data: {
          method: 'pix',
          acceptedTerms: true,
          termsVersion: 'qa',
          contact: { cpf: '52998224725', telefone: '11988887777' },
        },
      }),
      'pay',
      deps,
    )
    expect(await (await handleMemberCommerce(request(input), 'pending', deps)).json()).toEqual({
      items: [{ checkoutId: body.checkoutId, origin: input.origin, title: offer.name }],
    })
    gw.gateway.getOffer = async () => ({ status: 503, body: null })
    const result = await (await handleMemberCommerce(request(input), 'recover', deps)).json()
    expect(result).toMatchObject({
      checkoutId: body.checkoutId,
      status: 'PENDING',
      payment: { pix: { copiaECola: expect.any(String) } },
    })
    for (const value of [
      { ...input, origin: { kind: 'promotion', offerRef: 'outra-oferta' } },
      { ...input, account: { ...input.account, audience: 'adult' } },
      { ...input, account: { ...input.account, userId: '90000000-0000-4000-8000-000000000001' } },
    ])
      expect((await handleMemberCommerce(request(value), 'recover', deps)).status).toBe(404)
    expect(state.leads.size).toBe(1)
    expect(gw.calls.create).toHaveLength(1)
  })
  test('R03: CEP sem dígitos é recusado antes de reservar a intenção', async () => {
    const { deps, gw } = setup()
    const subscription = {
      ...offer,
      pricingMode: 'subscription' as const,
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
    }
    gw.gateway.getOffer = async () => ({ status: 200, body: subscription })
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const data = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'token',
      brand: 'visa',
      last4: '1111',
      birth: '1985-01-01',
      address: {
        street: 'Rua',
        number: '10',
        neighborhood: 'Centro',
        zipcode: 'abc',
        city: 'São Paulo',
        state: 'SP',
      },
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    expect(
      (
        await handleMemberCommerce(
          request({ ...input, checkoutId: body.checkoutId, data }),
          'pay',
          deps,
        )
      ).status,
    ).toBe(400)
    expect(gw.calls.createSubscription).toHaveLength(0)
    expect(
      (
        await (
          await handleMemberCommerce(
            request({ ...input, checkoutId: body.checkoutId }),
            'status',
            deps,
          )
        ).json()
      ).status,
    ).toBe('READY')
  })
  test('cartão avulso cobra a oferta vinculada à conta, usando apenas token', async () => {
    const { deps, gw } = setup()
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const response = await handleMemberCommerce(
      request({
        ...input,
        checkoutId: body.checkoutId,
        data: {
          method: 'card',
          acceptedTerms: true,
          termsVersion: 'qa',
          token: 'provider-token-only',
          brand: 'visa',
          last4: '1111',
          installments: 1,
          contact: { cpf: '52998224725', telefone: '11988887777' },
        },
      }),
      'pay',
      deps,
    )
    expect(response.status).toBe(200)
    expect(gw.calls.create).toHaveLength(1)
    expect(gw.calls.create[0]?.input).toMatchObject({
      method: 'CREDIT_CARD',
      card: { token: 'provider-token-only' },
      customer: { email: input.account.email },
      metadata: { accountUserId: accountId },
    })
    expect(gw.calls.createSubscription).toHaveLength(0)
  })
  test('Pix mensal não deixa tentativa travada: a conta pode corrigir para cartão recorrente', async () => {
    const { deps, gw } = setup()
    const subscription = {
      ...offer,
      pricingMode: 'subscription' as const,
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
    }
    gw.gateway.getOffer = async () => ({ status: 200, body: subscription })
    gw.setOfferConfig(offer.slug, { pricingMode: 'subscription', billingIntervalMonths: 1 })
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: body.checkoutId }
    const data = {
      method: 'pix',
      acceptedTerms: true,
      termsVersion: 'qa',
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    expect((await handleMemberCommerce(request({ ...base, data }), 'pay', deps)).status).toBe(409)
    expect((await (await handleMemberCommerce(request(base), 'status', deps)).json()).status).toBe(
      'READY',
    )
    const response = await handleMemberCommerce(
      request({
        ...base,
        data: {
          ...data,
          method: 'card',
          token: 'provider-reusable-token',
          brand: 'visa',
          last4: '1111',
          birth: '1985-01-01',
          address: {
            street: 'Rua Teste',
            number: '10',
            neighborhood: 'Centro',
            zipcode: '01001000',
            city: 'São Paulo',
            state: 'SP',
          },
        },
      }),
      'pay',
      deps,
    )
    expect(response.status).toBe(200)
    expect(gw.calls.create).toHaveLength(0)
    expect(gw.calls.createSubscription).toHaveLength(1)
    expect(gw.calls.ensureBuyer).toHaveLength(0)
  })
  test('recusa identidade enviada sem a autenticação interna', async () => {
    const { deps, state } = setup()
    expect((await handleMemberCommerce(request(input, 'forged'), 'inspect', deps)).status).toBe(401)
    expect(state.leads.size).toBe(0)
  })
  test('prepara e retoma a compra da mesma conta sem criar outro comprador', async () => {
    const { deps, state, gw } = setup()
    const first = await handleMemberCommerce(request(input), 'inspect', deps)
    const body = await first.json()
    const again = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    expect(again.checkoutId).toBe(body.checkoutId)
    expect(state.leads.size).toBe(1)
    expect([...state.leads.values()][0]?.buyerUserId).toBe(accountId)
    expect(gw.calls.ensureBuyer).toHaveLength(0)
  })
  test('não permite consultar a compra de outra conta', async () => {
    const { deps } = setup()
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const res = await handleMemberCommerce(
      request({
        ...input,
        account: { ...input.account, userId: '90000000-0000-4000-8000-000000000001' },
        checkoutId: body.checkoutId,
      }),
      'status',
      deps,
    )
    expect(res.status).toBe(404)
  })
  test('ignora e-mail forjado de cobrança, pede CPF e não duplica um Pix pendente', async () => {
    const { deps, gw } = setup()
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: body.checkoutId }
    expect(
      (
        await handleMemberCommerce(
          request({ ...base, data: { method: 'pix', acceptedTerms: true, termsVersion: 'qa' } }),
          'pay',
          deps,
        )
      ).status,
    ).toBe(400)
    expect(gw.calls.create).toHaveLength(0)
    const data = {
      method: 'pix',
      acceptedTerms: true,
      termsVersion: 'qa',
      contact: {
        nome: 'Ana Souza',
        email: 'outra@example.com',
        cpf: '52998224725',
        telefone: '11988887777',
      },
    }
    expect((await handleMemberCommerce(request({ ...base, data }), 'pay', deps)).status).toBe(200)
    expect((await handleMemberCommerce(request({ ...base, data }), 'pay', deps)).status).toBe(200)
    expect(gw.calls.create).toHaveLength(1)
    expect(gw.calls.create[0]?.input).toMatchObject({ customer: { email: 'ana@example.com' } })
    const restored = await (await handleMemberCommerce(request(base), 'status', deps)).json()
    expect(restored.status).toBe('PENDING')
    expect(restored.payment.pix.copiaECola).toBeTruthy()
  })
  test('só concede acesso depois da confirmação, para o comprador autenticado', async () => {
    const { deps, gw, state } = setup()
    deps.checkout.grantMembers = makeGrantMembers({
      repo: state.repo,
      gateway: gw.gateway,
      resolveOffer: () => ({ offerSlug: offer.slug }),
    })
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: body.checkoutId }
    await handleMemberCommerce(
      request({
        ...base,
        data: {
          method: 'pix',
          acceptedTerms: true,
          termsVersion: 'qa',
          contact: { cpf: '52998224725', telefone: '11988887777' },
        },
      }),
      'pay',
      deps,
    )
    expect(gw.calls.grant).toHaveLength(0)
    gw.setStatus('PAID')
    const status = await (await handleMemberCommerce(request(base), 'status', deps)).json()
    expect(status.accessGranted).toBe(true)
    expect(gw.calls.grant).toHaveLength(1)
    expect(gw.calls.grant[0]?.input).toMatchObject({ userId: accountId })
  })
  test('retoma a mesma tentativa após resposta perdida, sem pedir os dados novamente', async () => {
    const { deps, gw } = setup()
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: body.checkoutId }
    const create = gw.gateway.createPayment
    let lose = true
    gw.gateway.createPayment = async (data, key) => {
      const result = await create(data, key)
      if (lose) {
        lose = false
        return { status: 504, body: { error: { code: 'GATEWAY_TIMEOUT' } } }
      }
      return result
    }
    const result = await handleMemberCommerce(
      request({
        ...base,
        data: {
          method: 'pix',
          acceptedTerms: true,
          termsVersion: 'qa',
          contact: { cpf: '52998224725', telefone: '11988887777' },
        },
      }),
      'pay',
      deps,
    )
    expect(result.status).toBe(502)
    expect((await (await handleMemberCommerce(request(base), 'status', deps)).json()).status).toBe(
      'PROCESSING',
    )
    expect(
      (await handleMemberCommerce(request({ ...base, data: { resume: true } }), 'pay', deps))
        .status,
    ).toBe(200)
    expect(gw.calls.create).toHaveLength(2)
    expect(gw.calls.create[0]).toEqual(gw.calls.create[1])
  })
  test('consulta o pagamento já iniciado mesmo com o catálogo temporariamente fora', async () => {
    const { deps, gw } = setup()
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: body.checkoutId }
    await handleMemberCommerce(
      request({
        ...base,
        data: {
          method: 'pix',
          acceptedTerms: true,
          termsVersion: 'qa',
          contact: { cpf: '52998224725', telefone: '11988887777' },
        },
      }),
      'pay',
      deps,
    )
    gw.gateway.getOffer = async () => ({ status: 503, body: null })
    const restored = await (await handleMemberCommerce(request(base), 'status', deps)).json()
    expect(restored.status).toBe('PENDING')
    expect(restored.payment.pix.copiaECola).toBeTruthy()
  })
  test('nova tentativa só nasce quando o pagamento anterior terminou', async () => {
    const { deps, gw, state } = setup()
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: body.checkoutId }
    const data = {
      method: 'pix',
      acceptedTerms: true,
      termsVersion: 'qa',
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    await handleMemberCommerce(request({ ...base, data }), 'pay', deps)
    expect((await handleMemberCommerce(request(base), 'restart', deps)).status).toBe(409)
    gw.setStatus('EXPIRED')
    const restarted = await (await handleMemberCommerce(request(base), 'restart', deps)).json()
    expect(restarted.status).toBe('READY')
    expect(restarted.checkoutId).not.toBe(body.checkoutId)
    expect(state.leads.size).toBe(2)
    expect((await handleMemberCommerce(request(base), 'status', deps)).status).toBe(404)
    expect(gw.calls.create).toHaveLength(1)
  })
  test('preço e condições alterados exigem nova confirmação antes da cobrança', async () => {
    const { deps, gw } = setup()
    const body = await (await handleMemberCommerce(request(input), 'inspect', deps)).json()
    const base = { ...input, checkoutId: body.checkoutId }
    const data = {
      method: 'pix',
      acceptedTerms: true,
      termsVersion: 'qa',
      expectedPriceCents: 3700,
      contact: { cpf: '52998224725', telefone: '11988887777' },
    }
    gw.setOfferPrice(4700)
    expect((await handleMemberCommerce(request({ ...base, data }), 'pay', deps)).status).toBe(409)
    expect(gw.calls.create).toHaveLength(0)
    expect((await (await handleMemberCommerce(request(base), 'status', deps)).json()).status).toBe(
      'READY',
    )
  })
})

describe('mini checkout da área dos pais (Lote 5, 25/11/2026)', () => {
  beforeEach(() => clearOfferCache())
  const pix = {
    method: 'pix',
    acceptedTerms: true,
    termsVersion: 'qa',
    contact: { cpf: '52998224725', telefone: '11988887777' },
  }
  const fromCourse = { ...input, origin: { kind: 'offer', offerRef: offer.slug } }
  test('a página do curso compra pela origem da oferta e a recupera pela oferta', async () => {
    const { deps } = setup()
    const body = await (await handleMemberCommerce(request(fromCourse), 'inspect', deps)).json()
    expect(body).toMatchObject({ status: 'READY', origin: { kind: 'offer', offerRef: offer.slug } })
    const paid = await handleMemberCommerce(
      request({ ...fromCourse, checkoutId: body.checkoutId, data: pix }),
      'pay',
      deps,
    )
    expect(paid.status).toBe(200)
    const recovered = await handleMemberCommerce(request(fromCourse), 'recover', deps)
    expect(recovered.status).toBe(200)
    expect((await recovered.json()).checkoutId).toBe(body.checkoutId)
  })
  test('o lugar do botão vai ao lead e ao metadata da cobrança como origemLugar', async () => {
    const { deps, gw, state } = setup()
    const body = await (await handleMemberCommerce(request(fromCourse), 'inspect', deps)).json()
    const response = await handleMemberCommerce(
      request({
        ...fromCourse,
        checkoutId: body.checkoutId,
        place: 'pais-curso-fechado',
        data: pix,
      }),
      'pay',
      deps,
    )
    expect(response.status).toBe(200)
    expect(gw.calls.create[0]?.input).toMatchObject({
      metadata: { origemLugar: 'pais-curso-fechado', accountUserId: accountId },
    })
    expect([...state.leads.values()][0]?.origin).toEqual({
      version: 1,
      code: null,
      place: 'pais-curso-fechado',
    })
  })
  test('lugar fora da régua não vai a lugar nenhum', async () => {
    const { deps, gw } = setup()
    const body = await (await handleMemberCommerce(request(fromCourse), 'inspect', deps)).json()
    await handleMemberCommerce(
      request({ ...fromCourse, checkoutId: body.checkoutId, place: 'Pais Início!', data: pix }),
      'pay',
      deps,
    )
    expect(gw.calls.create).toHaveLength(1)
    expect(
      (gw.calls.create[0]?.input as { metadata: Record<string, unknown> }).metadata.origemLugar,
    ).toBeUndefined()
  })
  test('o cupom é cotado no catálogo e a cobrança usa o valor cotado', async () => {
    const { deps, gw } = setup()
    const withCoupon = { ...offer, content: { allowsCoupon: true } }
    gw.gateway.getOffer = async () => ({ status: 200, body: withCoupon })
    gw.addCoupon('PAIS10', 700)
    const quoted = await handleMemberCommerce(
      request({ ...fromCourse, data: { couponCode: 'pais10' } }),
      'quote',
      deps,
    )
    expect(quoted.status).toBe(200)
    expect(await quoted.json()).toMatchObject({
      listPriceCents: 3700,
      discountCents: 700,
      finalPriceCents: 3000,
      couponCode: 'PAIS10',
    })
    const invalid = await handleMemberCommerce(
      request({ ...fromCourse, data: { couponCode: 'NAOEXISTE' } }),
      'quote',
      deps,
    )
    expect(invalid.status).toBe(422)
    const body = await (await handleMemberCommerce(request(fromCourse), 'inspect', deps)).json()
    const paid = await handleMemberCommerce(
      request({
        ...fromCourse,
        checkoutId: body.checkoutId,
        data: { ...pix, couponCode: 'PAIS10', expectedPriceCents: 3000 },
      }),
      'pay',
      deps,
    )
    expect(paid.status).toBe(200)
    expect(gw.calls.create[0]?.input).toMatchObject({ amountInCents: 3000 })
    // A tela do Pix mostra o valor cobrado e o cupom, também ao reabrir a compra.
    const charge = { listPriceCents: 3700, discountCents: 700, chargedPriceCents: 3000 }
    expect((await paid.json()).payment.charge).toEqual({ ...charge, couponCode: 'PAIS10' })
    const reopened = await handleMemberCommerce(
      request({ ...fromCourse, checkoutId: body.checkoutId }),
      'status',
      deps,
    )
    expect((await reopened.json()).payment.charge).toMatchObject(charge)
  })
  test('oferta sem a marca de cupom e assinatura recusam cupom', async () => {
    const { deps, gw } = setup()
    gw.addCoupon('PAIS10', 700)
    const plain = await handleMemberCommerce(
      request({ ...fromCourse, data: { couponCode: 'PAIS10' } }),
      'quote',
      deps,
    )
    expect(plain.status).toBe(422)
    expect((await plain.json()).error.code).toBe('COUPON_NOT_ALLOWED')
    const subscription = {
      ...offer,
      pricingMode: 'subscription' as const,
      billingIntervalMonths: 12,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
      content: { allowsCoupon: true },
    }
    gw.gateway.getOffer = async () => ({ status: 200, body: subscription })
    gw.setOfferConfig(offer.slug, { pricingMode: 'subscription', billingIntervalMonths: 12 })
    const quoted = await handleMemberCommerce(
      request({ ...fromCourse, data: { couponCode: 'PAIS10' } }),
      'quote',
      deps,
    )
    expect((await quoted.json()).error.code).toBe('COUPON_NOT_ALLOWED')
    const body = await (await handleMemberCommerce(request(fromCourse), 'inspect', deps)).json()
    const paid = await handleMemberCommerce(
      request({
        ...fromCourse,
        checkoutId: body.checkoutId,
        data: { ...pix, couponCode: 'PAIS10' },
      }),
      'pay',
      deps,
    )
    expect(paid.status).toBe(422)
    expect(gw.calls.create).toHaveLength(0)
  })
  test('trocar de plano abre a compra da outra oferta do mesmo produto, sem perder a primeira', async () => {
    const { deps, gw } = setup()
    const annual = {
      ...offer,
      id: '20000000-0000-4000-8000-000000000002',
      slug: 'curso-qa-anual',
    }
    gw.gateway.getOffer = async (slug: string) => ({
      status: 200,
      body: slug === annual.slug ? annual : offer,
    })
    const first = await (await handleMemberCommerce(request(fromCourse), 'inspect', deps)).json()
    const second = await (
      await handleMemberCommerce(request({ ...fromCourse, offerRef: annual.slug }), 'inspect', deps)
    ).json()
    expect(second.offer.slug).toBe(annual.slug)
    expect(second.checkoutId).not.toBe(first.checkoutId)
    const again = await (await handleMemberCommerce(request(fromCourse), 'inspect', deps)).json()
    expect(again.checkoutId).toBe(first.checkoutId)
  })
})

// Lote 13 (Famílias e Escolas, 29/11/2026): a trava da compra da conta é do GRUPO de planos (o plano
// pelo código e a Comunidade Kids nunca ficam em andamento juntos) e o meio de pagamento da oferta
// vale no servidor também pelo mini checkout.
describe('lote 13: grupo de planos e meio de pagamento no mini checkout', () => {
  beforeEach(() => clearOfferCache())
  const ADDRESS = {
    street: 'Rua das Flores',
    number: '100',
    neighborhood: 'Centro',
    zipcode: '01001000',
    city: 'São Paulo',
    state: 'SP',
  }
  const contactData = { cpf: '52998224725', telefone: '11988887777' }
  const pixData = { method: 'pix', acceptedTerms: true, termsVersion: 'qa', contact: contactData }
  const cardSubscriptionData = {
    method: 'card',
    acceptedTerms: true,
    termsVersion: 'qa',
    token: 'token',
    brand: 'visa',
    last4: '1111',
    contact: contactData,
    birth: '1990-05-10',
    address: ADDRESS,
  }
  const codePlan: CommerceCatalogOffer = {
    ...offer,
    id: '20000000-0000-4000-8000-000000000013',
    slug: 'plano-familia-codigo-6-meses',
    name: 'Plano da família pelo código · 6 meses',
    priceCents: 39900,
    accessMode: 'fixed',
    accessDurationValue: 6,
    accessDurationUnit: 'months',
    product: {
      ...offer.product,
      id: '30000000-0000-4000-8000-000000000013',
      sku: 'plano-familia-codigo',
      kind: 'bundle',
    },
    content: { paymentMethods: ['pix'], maxProfiles: 2 },
  }
  const community: CommerceCatalogOffer = {
    ...offer,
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
      ...offer.product,
      id: '30000000-0000-4000-8000-000000000014',
      sku: 'comunidade-dos-criadores',
      kind: 'bundle',
    },
    content: { maxProfiles: 2 },
  }
  // O plano pelo código só é vendido pela tela Planos (origem `family-plan`). E1 do Sistema Zero
  // Escola (04/12/2026): a inscrição pelo código saiu e a produção não tem fonte da elegibilidade;
  // aqui a fonte dos testes diz "sim", para exercitar a trava do grupo com os dois planos.
  const ENROLLMENT_A = '40000000-0000-4000-8000-0000000000a1'
  const ENROLLMENT_B = '40000000-0000-4000-8000-0000000000b2'
  const asInput = (target: CommerceCatalogOffer, _enrollmentId = ENROLLMENT_A) => ({
    ...input,
    offerRef: target.slug,
    origin:
      target.product.sku === 'plano-familia-codigo'
        ? { kind: 'family-plan', offerRef: target.slug }
        : { kind: 'promotion', offerRef: target.slug },
  })
  function plansSetup() {
    const ctx = setup()
    ctx.deps.codePlanEligibility = async () => ({ codePlan: 'yes', institutions: [] })
    const byRef = new Map<string, CommerceCatalogOffer>()
    for (const target of [codePlan, community]) {
      byRef.set(target.slug, target)
      byRef.set(target.id, target)
    }
    const failing = new Set<string>()
    ctx.gw.gateway.getOffer = async (ref) =>
      failing.has(ref)
        ? { status: 503, body: null }
        : byRef.has(ref)
          ? { status: 200, body: byRef.get(ref) }
          : { status: 404, body: null }
    ctx.gw.setOfferConfig(codePlan.slug, {
      priceCents: 39900,
      accessMode: 'fixed',
      accessDurationValue: 6,
      accessDurationUnit: 'months',
    })
    ctx.gw.setOfferConfig(community.slug, {
      priceCents: 9700,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
    })
    return { ...ctx, failing }
  }
  async function inspect(
    deps: MemberCommerceDeps,
    target: CommerceCatalogOffer,
    enrollmentId = ENROLLMENT_A,
  ) {
    return (
      await handleMemberCommerce(request(asInput(target, enrollmentId)), 'inspect', deps)
    ).json()
  }
  function pay(
    deps: MemberCommerceDeps,
    target: CommerceCatalogOffer,
    checkoutId: string,
    data: Record<string, unknown>,
    enrollmentId = ENROLLMENT_A,
  ) {
    return handleMemberCommerce(
      request({ ...asInput(target, enrollmentId), checkoutId, data }),
      'pay',
      deps,
    )
  }

  test('o Pix do plano pelo código em andamento segura a Comunidade com 409, sem devolver a compra do outro plano', async () => {
    const { deps, gw } = plansSetup()
    const a = await inspect(deps, codePlan)
    const b = await inspect(deps, community)
    expect((await pay(deps, codePlan, a.checkoutId, pixData)).status).toBe(200)
    expect(gw.calls.create).toHaveLength(1)
    const originsBefore = (await deps.store.owned(a.checkoutId, accountId))?.originKeys
    // A Comunidade acha a compra do OUTRO plano em andamento: nada é cobrado, a resposta é um 409
    // simples e o checkout do plano pelo código não volta à tela nem ganha a origem da Comunidade.
    const blocked = await pay(deps, community, b.checkoutId, cardSubscriptionData)
    expect(blocked.status).toBe(409)
    const body = (await blocked.json()) as { checkoutId?: string; error: { code: string } }
    expect(body.error.code).toBe('PAYMENT_IN_PROGRESS')
    expect(body.checkoutId).toBeUndefined()
    expect(gw.calls.createSubscription).toHaveLength(0)
    expect((await deps.store.owned(a.checkoutId, accountId))?.originKeys).toEqual(originsBefore)
    expect(originsBefore?.some((key) => key.includes(community.slug))).toBe(false)
    // O Pix venceu: a trava sai e a Comunidade é cobrada.
    gw.setStatus('EXPIRED')
    expect((await pay(deps, community, b.checkoutId, cardSubscriptionData)).status).toBe(200)
    expect(gw.calls.createSubscription).toHaveLength(1)
  })

  test('o MESMO produto em andamento continua devolvendo a compra que tem a vez, como antes do lote', async () => {
    const { deps, gw } = plansSetup()
    const sixMonths = codePlan
    const monthly: CommerceCatalogOffer = {
      ...codePlan,
      id: '20000000-0000-4000-8000-000000000015',
      slug: 'plano-familia-codigo-mensal',
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
      content: { paymentMethods: ['card'], maxProfiles: 2 },
    }
    const byRef = new Map<string, CommerceCatalogOffer>(
      [sixMonths, monthly, community].flatMap((o) => [
        [o.slug, o],
        [o.id, o],
      ]),
    )
    gw.gateway.getOffer = async (ref) =>
      byRef.has(ref) ? { status: 200, body: byRef.get(ref) } : { status: 404, body: null }
    gw.setOfferConfig(monthly.slug, {
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
    })
    const a = await inspect(deps, sixMonths)
    const b = await inspect(deps, monthly, ENROLLMENT_B)
    expect((await pay(deps, sixMonths, a.checkoutId, pixData)).status).toBe(200)
    const back = await pay(deps, monthly, b.checkoutId, cardSubscriptionData, ENROLLMENT_B)
    expect(await back.json()).toMatchObject({ checkoutId: a.checkoutId })
    expect(gw.calls.createSubscription).toHaveLength(0)
    // As origens das ofertas do mesmo produto se juntam na compra que tem a vez (como antes).
    const keys = (await deps.store.owned(a.checkoutId, accountId))?.originKeys ?? []
    expect(keys).toContain(`family-plan:${monthly.slug}`)
  })

  test('o plano pelo código pago e entregue: ainda ativo, a tela Planos recusa antes da trava; vencido, a reivindicação entregue não segura', async () => {
    const { deps, gw, state } = plansSetup()
    const monthly: CommerceCatalogOffer = {
      ...codePlan,
      id: '20000000-0000-4000-8000-000000000016',
      slug: 'plano-familia-codigo-mensal',
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
      accessMode: 'billing_cycle',
      accessDurationValue: null,
      accessDurationUnit: null,
      content: { paymentMethods: ['card'], maxProfiles: 2 },
    }
    const byRef = new Map<string, CommerceCatalogOffer>(
      [codePlan, monthly, community].flatMap((o) => [
        [o.slug, o],
        [o.id, o],
      ]),
    )
    gw.gateway.getOffer = async (ref) =>
      byRef.has(ref) ? { status: 200, body: byRef.get(ref) } : { status: 404, body: null }
    gw.setOfferConfig(monthly.slug, {
      priceCents: 6990,
      pricingMode: 'subscription',
      billingIntervalMonths: 1,
    })
    const a = await inspect(deps, codePlan)
    const b = await inspect(deps, monthly)
    await pay(deps, codePlan, a.checkoutId, pixData)
    gw.setStatus('PAID')
    const lead = [...state.leads.values()].find((l) => l.paymentId)
    if (!lead) throw new Error('lead sem pagamento')
    lead.paidAt = new Date()
    lead.membersGrantedAt = new Date()
    // A matrícula do plano de 6 meses (produto do componente, oferta do MESMO plano): um plano só
    // cobre os dois lugares, e o funil recusa antes da trava (a guarda da tela Planos desde o E1).
    gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: {
        items: [
          {
            productId: '30000000-0000-4000-8000-0000000000aa',
            offerId: codePlan.id,
            subscriptionId: null,
            expiresAt: new Date(Date.now() + 120 * 86_400_000).toISOString(),
            grantedAt: new Date(Date.now() - 60 * 86_400_000).toISOString(),
            accessType: 'all_kids_courses',
            kind: 'paid',
          },
        ],
      },
    })
    const active = await pay(deps, monthly, b.checkoutId, cardSubscriptionData)
    expect(active.status).toBe(409)
    // Na tela Planos, trocar o plano de 6 meses ainda ativo pelo mensal é pedido guardado.
    expect(((await active.json()) as { error: { code: string } }).error.code).toBe(
      'PLAN_CHANGE_SCHEDULE_REQUIRED',
    )
    expect(gw.calls.createSubscription).toHaveLength(0)
    // Vencido o plano, a reivindicação da compra paga e entregue não segura o período seguinte.
    gw.gateway.getCommerceAccess = async () => ({ status: 200, body: { items: [] } })
    expect((await pay(deps, monthly, b.checkoutId, cardSubscriptionData)).status).toBe(200)
    expect(gw.calls.createSubscription).toHaveLength(1)
  })

  test('com o plano pago e entregue, a trava só sai quando a conta não tem mais plano do grupo', async () => {
    const { deps, gw, state, failing } = plansSetup()
    const a = await inspect(deps, codePlan)
    const b = await inspect(deps, community)
    await pay(deps, codePlan, a.checkoutId, pixData)
    gw.setStatus('PAID')
    const lead = [...state.leads.values()].find((l) => l.paymentId)
    if (!lead) throw new Error('lead sem pagamento')
    lead.paidAt = new Date()
    lead.membersGrantedAt = new Date()
    // A matrícula do plano leva o produto do COMPONENTE (a chave-mestra); o plano vem da oferta.
    const component = '30000000-0000-4000-8000-0000000000aa'
    gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: { items: [{ productId: component, offerId: codePlan.id, kind: 'paid' }] },
    })
    const other = await pay(deps, community, b.checkoutId, cardSubscriptionData)
    expect(other.status).toBe(409)
    expect(((await other.json()) as { error: { code: string } }).error.code).toBe(
      'PAYMENT_IN_PROGRESS',
    )
    // Catálogo fora: a reivindicação fica e nada é cobrado (503, falha fechada).
    failing.add(codePlan.id)
    const dark = await pay(deps, community, b.checkoutId, cardSubscriptionData)
    expect(dark.status).toBe(503)
    expect(((await dark.json()) as { error: { code: string } }).error.code).toBe(
      'CATALOG_UNAVAILABLE',
    )
    expect(gw.calls.createSubscription).toHaveLength(0)
    failing.delete(codePlan.id)
    // A matrícula de um presente não segura; sem plano na conta, a Comunidade é cobrada.
    gw.gateway.getCommerceAccess = async () => ({
      status: 200,
      body: { items: [{ productId: component, offerId: codePlan.id, kind: 'gift' }] },
    })
    expect((await pay(deps, community, b.checkoutId, cardSubscriptionData)).status).toBe(200)
    expect(gw.calls.createSubscription).toHaveLength(1)
  })

  test('a oferta de 6 meses só no Pix recusa o cartão pelo mini checkout, sem cobrança nem reivindicação', async () => {
    const { deps, gw } = plansSetup()
    const a = await inspect(deps, codePlan)
    const card = {
      method: 'card',
      acceptedTerms: true,
      termsVersion: 'qa',
      token: 'token',
      brand: 'visa',
      last4: '1111',
      installments: 1,
      contact: contactData,
    }
    const refused = await pay(deps, codePlan, a.checkoutId, card)
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { error: { code: string } }).error.code).toBe(
      'PAYMENT_METHOD_NOT_ALLOWED',
    )
    expect(gw.calls.create).toHaveLength(0)
    // Nada ficou preso: o Pix da mesma compra passa.
    expect((await pay(deps, codePlan, a.checkoutId, pixData)).status).toBe(200)
    expect(gw.calls.create).toHaveLength(1)
  })
})
