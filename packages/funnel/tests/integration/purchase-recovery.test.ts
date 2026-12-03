import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  captureFinancialSourceSnapshot,
  type FinancialSourceFacts,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { makeAcceptedPurchaseDelivery } from '../../src/server/accepted-purchase-delivery'
import { pixStatus } from '../../src/server/checkout'
import { makeCheckoutDelivery } from '../../src/server/checkout-delivery'
import { runPostPayment } from '../../src/server/checkout-fulfillment'
import { makeFulfill } from '../../src/server/fulfillment'
import { makeGrantMembers } from '../../src/server/members-grant'
import {
  createPurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from '../../src/server/purchased-offer-snapshot'
import { handleGatewayPaymentWebhook, handlePaymentWebhook } from '../../src/server/webhook'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'
import { createFakeMemberCommerceStore } from '../fakes/fake-member-commerce-store'
import { fakePurchaseFulfillment } from '../fakes/purchase-fulfillment'

const token = 'local-purchase-recovery-token'
test('a referência financeira válida continua pendente quando a fila de Members não está configurada', async () => {
  const fake = createFakeRepo(),
    deliveryId = crypto.randomUUID()
  const request = () =>
    new Request('http://funnel.test.invalid/api/webhooks/payments', {
      method: 'POST',
      headers: { 'x-internal-token': token, 'x-delivery-id': deliveryId },
      body: JSON.stringify({
        id: deliveryId,
        event: 'entitlement_source.changed',
        data: {
          version: 1,
          eventId: crypto.randomUUID(),
          source: { kind: 'payment', id: crypto.randomUUID() },
          consumerId: 'actual-money-owner',
          sourceVersion: 1,
          snapshotHash: 'a'.repeat(64),
        },
      }),
    })
  const deps = {
    repo: fake.repo,
    internalToken: token,
    expectedConsumerId: 'actual-money-owner',
    fulfill: async () => {
      throw new Error('Cannot grant before financial projection')
    },
  }
  expect((await handlePaymentWebhook(request(), deps)).status).toBe(503)
  expect(await fake.repo.isWebhookProcessed(deliveryId)).toBe(false)
  // A prior generic receipt is not authority to drop a new financial version.
  await fake.repo.markWebhookProcessed(deliveryId, null)
  expect((await handlePaymentWebhook(request(), deps)).status).toBe(503)
})
async function fixture(
  kind: 'card' | 'subscription' = 'card',
  pricing: { discountCents: number; couponCode: string | null } = {
    discountCents: 0,
    couponCode: null,
  },
) {
  const fake = createFakeRepo(),
    gw = createFakeGateway(),
    fulfillment = fakePurchaseFulfillment('original-studio')
  gw.setEnsureBuyerStatus(200, { userId: randomUUID(), created: false })
  const lead = await fake.repo.createLead()
  const snapshot = createPurchasedOfferSnapshot(
    {
      purchaseFulfillment: fulfillment,
      offerId: fulfillment.offerId,
      offerSlug: fulfillment.offerSlug,
      amountInCents: 9700 - pricing.discountCents,
      listPriceCents: 9700,
      discountCents: pricing.discountCents,
      couponCode: pricing.couponCode,
      currency: 'BRL',
      guaranteeDays: 7,
      ...(kind === 'subscription'
        ? {
            pricingMode: 'subscription' as const,
            billingIntervalMonths: 1,
            accessMode: 'billing_cycle' as const,
            accessDurationValue: null,
            accessDurationUnit: null,
          }
        : {
            pricingMode: 'one_time' as const,
            billingIntervalMonths: null,
            accessMode: 'fixed' as const,
            accessDurationValue: 6,
            accessDurationUnit: 'months' as const,
          }),
    },
    { termsVersion: 'accepted-before-http-test' },
  )
  const accepted = await fake.repo.reserveAcceptedPurchase({
    leadId: lead.id,
    idempotencyKey: `recovery-${randomUUID()}`,
    kind,
    requestHash: 'a'.repeat(64),
    context: {
      offerRef: fulfillment.offerSlug,
      nome: 'Pessoa Original',
      email: 'original@example.invalid',
      telefone: '11999990000',
      offerSnapshot: snapshot,
    },
  })
  await fake.repo.updateLead(lead.id, {
    email: 'edited@example.invalid',
    nome: 'Pessoa Editada',
    offerRef: 'edited-offer',
  })
  const reference = {
    version: 1 as const,
    id: accepted.id,
    hash: await purchasedOfferFingerprint(snapshot),
  }
  const paymentId = randomUUID()
  // Explicit controlled authority for these application tests. The generic gateway remains 503.
  let controlledNow = new Date('2027-02-01T12:00:00.000Z'),
    lastContent: string | undefined,
    eventId = randomUUID(),
    version = 0,
    lastCaptured: Awaited<ReturnType<typeof captureFinancialSourceSnapshot>> | null = null
  const hooks: string[] = []
  const finance: {
    facts: FinancialSourceFacts | null
    status: number
    reads: number
    peer: string | null
    initialRoleKnown: boolean
    beforeRead?: (read: number) => void | Promise<void>
    observation?: unknown
  } = { facts: null, status: 200, reads: 0, peer: 'funnel', initialRoleKnown: true }
  function proveCapture(
    id: string,
    subscriptionId: string | null = null,
    paidAt = '2026-11-30T10:00:00.000Z',
    period: { startsAt: string; endsAt: string } | null = null,
    amountInCents = 9700,
  ) {
    const source = subscriptionId
      ? { kind: 'subscription' as const, id: subscriptionId }
      : { kind: 'payment' as const, id }
    if (!finance.facts)
      finance.facts = {
        source,
        consumerId: 'funnel',
        status: subscriptionId ? 'ACTIVE' : 'PAID',
        billingIntervalMonths: subscriptionId ? 1 : null,
        renewalStoppedAt: null,
        purchaseContract: { ...reference },
        // The fixture's original creation identity, independent of the noticed/captured cycle id.
        ...(subscriptionId && finance.initialRoleKnown ? { initialPaymentId: paymentId } : {}),
        captures: [],
      }
    if (finance.facts.source.id !== source.id)
      throw new Error('Controlled truth cannot silently change its source')
    finance.facts.captures.push({
      paymentId: id,
      providerPaymentId: String(391 + finance.facts.captures.length),
      state: 'PAID',
      amountInCents: String(amountInCents),
      currency: 'BRL',
      paidAt,
      refundedAt: null,
      billingPeriod: period,
      ledgerConfirmed: true,
    })
  }
  if (kind === 'card') proveCapture(paymentId)
  gw.gateway.readCurrentFinancialSource = async ({ source }) => {
    finance.reads++
    await finance.beforeRead?.(finance.reads)
    if (finance.status !== 200)
      return { status: finance.status, body: { code: 'CONTROLLED_UNAVAILABLE' } }
    if (finance.observation !== undefined)
      return {
        status: 200,
        body: finance.observation,
        ...(finance.peer === null ? {} : { financialConsumerId: finance.peer }),
      }
    const facts = finance.facts
    if (!facts || facts.source.kind !== source.kind || facts.source.id !== source.id)
      return { status: 503, body: { code: 'CONTROLLED_SOURCE_NOT_READY' } }
    let captured = await captureFinancialSourceSnapshot(facts, {
      sourceVersion: version || 1,
      capturedAt: controlledNow.toISOString(),
    })
    if (captured.contentHash !== lastContent) {
      version++
      eventId = randomUUID()
      lastContent = captured.contentHash
      captured = await captureFinancialSourceSnapshot(facts, {
        sourceVersion: version,
        capturedAt: controlledNow.toISOString(),
      })
      lastCaptured = captured
    }
    if (!lastCaptured) throw new Error('Expected immutable controlled financial snapshot')
    captured = lastCaptured
    return {
      status: 200,
      ...(finance.peer === null ? {} : { financialConsumerId: finance.peer }),
      body: {
        version: 1,
        reference: {
          version: 1,
          eventId,
          source,
          consumerId: facts.consumerId,
          sourceVersion: version,
          snapshotHash: captured.snapshotHash,
        },
        snapshot: captured.snapshot,
        observedAt: controlledNow.toISOString(),
      },
    }
  }
  function request(overrides: Record<string, unknown> = {}, deliveryId = randomUUID()) {
    return new Request('http://localhost/api/webhooks/payments', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': token,
        'x-delivery-id': deliveryId,
      },
      body: JSON.stringify({
        event: 'payment.paid',
        data: {
          consumerId: 'funnel',
          paymentId,
          subscriptionId: null,
          paidAt: '2026-11-30T10:00:00.000Z',
          purchaseContract: reference,
          ...overrides,
        },
      }),
    })
  }
  const deps = {
    repo: fake.repo,
    internalToken: token,
    expectedConsumerId: 'funnel',
    readCurrentFinancialSource: gw.gateway.readCurrentFinancialSource,
    clock: () => controlledNow,
    deliverAcceptedPurchase: makeAcceptedPurchaseDelivery({
      repo: fake.repo,
      gateway: gw.gateway,
      clock: () => controlledNow,
      afterGrant: async () => {
        hooks.push('afterGrant')
      },
      sendWelcome: async () => {
        hooks.push('welcome')
      },
    }),
    fulfill: makeFulfill({ repo: fake.repo, gateway: gw.gateway }),
    grantMembers: makeGrantMembers({
      repo: fake.repo,
      gateway: gw.gateway,
      resolveOffer: () => {
        throw new Error('Must not re-read live catalog')
      },
    }),
  }
  return {
    ...fake,
    gw,
    lead,
    accepted,
    reference,
    paymentId,
    request,
    deps,
    finance,
    hooks,
    proveCapture,
    clock: () => controlledNow,
    setClock: (date: Date) => {
      controlledNow = date
    },
  }
}

test('resposta da cobrança perdida recupera contrato, contato e entrega pelo aviso financeiro', async () => {
  const f = await fixture(),
    deliveryId = randomUUID()
  const response = await handlePaymentWebhook(f.request({}, deliveryId), f.deps)
  expect(response.status).toBe(200)
  expect(f.gw.calls.ensureBuyer[0]?.input.email).toBe('original@example.invalid')
  expect(f.gw.calls.grant[0]?.input).toMatchObject({
    paymentId: f.paymentId,
    offerRef: 'original-studio',
    purchaseTermsVersion: 'accepted-before-http-test',
    purchaseFulfillment: f.accepted.context.offerSnapshot.purchaseFulfillment,
  })
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBe(f.paymentId)
  expect((await handlePaymentWebhook(f.request({}, deliveryId), f.deps)).status).toBe(200)
  expect(f.gw.calls.grant).toHaveLength(1)
})

test('aviso pago sem fonte financeira atual não cria comprador nem concede acesso', async () => {
  const f = await fixture(),
    deliveryId = randomUUID()
  // Remove the authority explicitly configured for the successful cases.
  f.finance.status = 503
  const response = await handlePaymentWebhook(f.request({}, deliveryId), f.deps)
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toBeNull()
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
  expect(response.status).toBe(503)
})

test.each([
  'pending',
  'refunded',
  'missing',
  'identity',
  'amount',
  'ledger',
  'time',
  'future',
  'review',
  'unavailable',
  'contract',
  'owner',
] as const)('primeira entrega recusa %s antes de Auth, recibo, concessão e boas-vindas', async (kind) => {
  const recurring = kind === 'missing' || kind === 'ledger',
    f = await fixture(recurring ? 'subscription' : 'card'),
    subscriptionId = recurring ? randomUUID() : null,
    period = { startsAt: '2026-11-30T10:00:00.000Z', endsAt: '2026-12-30T10:00:00.000Z' }
  if (subscriptionId)
    f.proveCapture(
      kind === 'missing' ? randomUUID() : f.paymentId,
      subscriptionId,
      period.startsAt,
      period,
    )
  const facts = f.finance.facts!,
    capture = facts.captures[0]!,
    deliveryId = randomUUID()
  if (kind === 'pending') {
    facts.status = 'PENDING'
    facts.captures = []
  }
  if (kind === 'refunded') {
    facts.status = 'REFUNDED'
    capture.state = 'REFUNDED'
    capture.refundedAt = f.clock().toISOString()
  }
  if (kind === 'identity') capture.providerPaymentId = null
  if (kind === 'amount') capture.amountInCents = '9699'
  if (kind === 'ledger') capture.ledgerConfirmed = false
  if (kind === 'time') capture.paidAt = null
  if (kind === 'future') capture.paidAt = '2027-03-01T12:00:00.000Z'
  if (kind === 'review')
    capture.providerReview = {
      version: 1,
      origin: 'AUTHENTICATED_PROVIDER_DETAIL',
      paymentId: f.paymentId,
      consumerId: 'funnel',
      provider: 'EFI',
      method: 'CREDIT_CARD',
      providerPaymentId: '391',
      txid: null,
      amountInCents: '9700',
      currency: 'BRL',
      occurrences: [
        {
          id: randomUUID(),
          reason: 'CONTESTED',
          observedAt: f.clock().toISOString(),
          resolution: null,
        },
      ],
    }
  if (kind === 'unavailable') {
    facts.unavailable = 'SOURCE_BYTES_LIMIT'
    facts.captures = []
  }
  if (kind === 'contract') facts.purchaseContract!.hash = 'f'.repeat(64)
  if (kind === 'owner') facts.consumerId = 'another-owner'
  const response = await handlePaymentWebhook(
    f.request(
      subscriptionId
        ? { subscriptionId, cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period } }
        : {},
      deliveryId,
    ),
    f.deps,
  )
  expect(response.status).toBe(kind === 'contract' ? 409 : kind === 'owner' ? 502 : 503)
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect(f.hooks).toEqual([])
  expect(f.finance.reads).toBe(kind === 'contract' || kind === 'owner' ? 1 : 2)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toBeNull()
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.membersGrantedAt).toBeNull()
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
})

test('estorno durante Auth exige uma segunda consulta real e impede a concessão posterior', async () => {
  const f = await fixture(),
    ensure = f.gw.gateway.ensureBuyer,
    deliveryId = randomUUID()
  f.gw.gateway.ensureBuyer = async (input) => {
    const response = await ensure(input),
      facts = f.finance.facts!
    facts.status = 'REFUNDED'
    facts.captures[0]!.state = 'REFUNDED'
    facts.captures[0]!.refundedAt = f.clock().toISOString()
    return response
  }
  expect((await handlePaymentWebhook(f.request({}, deliveryId), f.deps)).status).toBe(503)
  expect(f.finance.reads).toBe(3)
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).not.toBeNull()
  expect(f.gw.calls.grant).toHaveLength(0)
  expect(f.hooks).toEqual([])
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
  expect((await handlePaymentWebhook(f.request({}, deliveryId), f.deps)).status).toBe(503)
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
  expect(f.gw.calls.grant).toHaveLength(0)
})

test('consulta de correlação não substitui a conferência atual antes de Auth', async () => {
  const f = await fixture(),
    deliveryId = randomUUID()
  f.finance.beforeRead = (read) => {
    if (read !== 2) return
    f.finance.facts!.status = 'REFUNDED'
    f.finance.facts!.captures[0]!.state = 'REFUNDED'
    f.finance.facts!.captures[0]!.refundedAt = f.clock().toISOString()
  }
  expect((await handlePaymentWebhook(f.request({}, deliveryId), f.deps)).status).toBe(503)
  expect(f.finance.reads).toBe(2)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBe(f.paymentId)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toBeNull()
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect(f.hooks).toEqual([])
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
})

test('resposta financeira anterior não recebe prazo novo depois de uma espera no Auth', async () => {
  const f = await fixture(),
    read = f.gw.gateway.readCurrentFinancialSource,
    ensure = f.gw.gateway.ensureBuyer
  let first: unknown
  f.gw.gateway.readCurrentFinancialSource = async (input) => {
    const response = await read(input)
    if (first === undefined) first = response.body
    else return { status: 200, body: first }
    return response
  }
  f.gw.gateway.ensureBuyer = async (input) => {
    const response = await ensure(input)
    f.setClock(new Date(f.clock().getTime() + 15000))
    return response
  }
  const deliveryId = randomUUID()
  expect((await handlePaymentWebhook(f.request({}, deliveryId), f.deps)).status).toBe(502)
  expect(f.finance.reads).toBe(3)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect(f.hooks).toEqual([])
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
})

test('grant leva oferta, referência e instante efetivos; o aviso não redefine o começo do acesso', async () => {
  const f = await fixture()
  expect(
    (await handlePaymentWebhook(f.request({ paidAt: '2027-02-01T12:00:00.000Z' }), f.deps)).status,
  ).toBe(200)
  expect(f.finance.reads).toBe(3)
  expect(f.gw.calls.grant[0]?.input).toMatchObject({
    paidAt: '2026-11-30T10:00:00.000Z',
    financialPurchase: {
      version: 1,
      contractId: f.accepted.id,
      initialPaymentId: f.paymentId,
      commercial: f.accepted.context.offerSnapshot,
      reference: { consumerId: 'funnel', source: { kind: 'payment', id: f.paymentId } },
    },
  })
  expect((await f.repo.getLead(f.lead.id))?.paidAt?.toISOString()).toBe('2026-11-30T10:00:00.000Z')
})

test('aviso de outro consumidor ou contrato adulterado não vincula pagamento nem consome entrega', async () => {
  for (const overrides of [
    { consumerId: 'other-consumer' },
    { purchaseContract: { version: 1, id: randomUUID(), hash: 'a'.repeat(64) } },
    { purchaseContract: { version: 1, id: '', hash: 'a'.repeat(64) } },
    { purchaseContract: { version: 1, id: null, hash: 'a'.repeat(64) } },
    { purchaseContract: { version: 2, id: randomUUID(), hash: 'a'.repeat(64) } },
    { purchaseContract: null },
  ]) {
    const f = await fixture(),
      deliveryId = randomUUID()
    const response = await handlePaymentWebhook(f.request(overrides, deliveryId), f.deps)
    expect(response.status).not.toBe(200)
    expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
    expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBeNull()
    expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  }
})

test('compra independente usa seu comprador confirmado e não troca o dono do lead já pago', async () => {
  const f = await fixture(),
    previousPayment = randomUUID(),
    wrongOwner = randomUUID(),
    owner = randomUUID()
  await f.repo.setPayment(f.lead.id, previousPayment)
  await f.repo.markPaid(f.lead.id, new Date(), previousPayment)
  await f.repo.setBuyerRegistration(f.lead.id, wrongOwner, false, new Date())
  f.gw.setEnsureBuyerStatus(200, { userId: owner, created: false })
  expect((await handlePaymentWebhook(f.request(), f.deps)).status).toBe(200)
  expect(f.gw.calls.ensureBuyer[0]?.input.email).toBe('original@example.invalid')
  expect(f.gw.calls.grant[0]?.input).toMatchObject({ userId: owner, paymentId: f.paymentId })
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer?.accountId).toBe(owner)
  expect(await f.repo.getLead(f.lead.id)).toMatchObject({
    buyerUserId: wrongOwner,
    paymentId: previousPayment,
  })
})

test('renovação usa assinatura, conta, intervalo e entrega originais mesmo com lead alterado', async () => {
  const f = await fixture('subscription'),
    subscriptionId = randomUUID(),
    owner = randomUUID()
  f.gw.setEnsureBuyerStatus(200, { userId: owner, created: false })
  const couponPayments: string[] = [],
    deps = {
      ...f.deps,
      redeemCoupon: async (_code: string | null, paymentId: string) => {
        couponPayments.push(paymentId)
      },
    }
  const firstPeriod = { startsAt: '2026-11-30T10:00:00.000Z', endsAt: '2026-12-30T10:00:00.000Z' }
  f.proveCapture(f.paymentId, subscriptionId, firstPeriod.startsAt, firstPeriod)
  expect(
    (
      await handlePaymentWebhook(
        f.request({
          subscriptionId,
          cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period: firstPeriod },
        }),
        deps,
      )
    ).status,
  ).toBe(200)
  const first = await f.repo.acceptedPurchase(f.accepted.id)
  await f.repo.updateLead(f.lead.id, {
    subscriptionId: randomUUID(),
    subscriptionIntervalMonths: 12,
    buyerUserId: randomUUID(),
    email: 'other@example.invalid',
  })
  f.gw.setEnsureBuyerStatus(200, { userId: randomUUID(), created: false })
  const nextPayment = randomUUID(),
    period = { startsAt: firstPeriod.endsAt, endsAt: '2027-01-30T10:00:00.000Z' }
  f.proveCapture(nextPayment, subscriptionId, period.startsAt, period)
  expect(
    (
      await handlePaymentWebhook(
        f.request({
          paymentId: nextPayment,
          subscriptionId,
          paidAt: period.startsAt,
          cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period },
        }),
        deps,
      )
    ).status,
  ).toBe(200)
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
  expect(f.gw.calls.grant.at(-1)?.input).toMatchObject({
    userId: owner,
    paymentId: nextPayment,
    subscription: { subscriptionId, intervalMonths: 1, billingPeriod: period },
    purchaseFulfillment: f.accepted.context.offerSnapshot.purchaseFulfillment,
  })
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toEqual(first?.buyer)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBe(f.paymentId)
  expect((await f.repo.paymentContext(nextPayment))?.offerSnapshot).toEqual(
    f.accepted.context.offerSnapshot,
  )
  expect(couponPayments).toEqual([f.paymentId])
})

test('assinatura nova não inventa período; falha de concessão conserva comprador e permite reentrega', async () => {
  const f = await fixture('subscription'),
    subscriptionId = randomUUID(),
    deliveryId = randomUUID()
  expect(
    (await handlePaymentWebhook(f.request({ subscriptionId }, deliveryId), f.deps)).status,
  ).toBe(503)
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  const period = { startsAt: '2026-11-30T10:00:00.000Z', endsAt: '2026-12-30T10:00:00.000Z' },
    evidence = { subscriptionId, cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period } }
  f.proveCapture(f.paymentId, subscriptionId, period.startsAt, period)
  f.gw.setGrantStatus(503)
  expect((await handlePaymentWebhook(f.request(evidence, deliveryId), f.deps)).status).toBe(502)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.membersGrantedAt).toBeNull()
  const buyer = (await f.repo.acceptedPurchase(f.accepted.id))?.buyer
  f.gw.setGrantStatus(200)
  expect((await handlePaymentWebhook(f.request(evidence, deliveryId), f.deps)).status).toBe(200)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toEqual(buyer)
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
})

test('ciclo posterior chegando primeiro não se torna a captura inicial da assinatura', async () => {
  const f = await fixture('subscription'),
    subscriptionId = randomUUID(),
    laterPaymentId = randomUUID(),
    period = { startsAt: '2027-01-30T10:00:00.000Z', endsAt: '2027-02-28T10:00:00.000Z' }
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    subscriptionId,
  })
  f.finance.initialRoleKnown = false
  f.proveCapture(laterPaymentId, subscriptionId, period.startsAt, period)
  const deliveryId = randomUUID()
  const response = await handlePaymentWebhook(
    f.request({ paymentId: laterPaymentId, subscriptionId, paidAt: period.startsAt }, deliveryId),
    f.deps,
  )
  expect(response.status).toBe(503)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBeNull()
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toBeNull()
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
})

test('avulsa de outro contrato não ocupa a fonte imutável só por causa do aviso', async () => {
  const f = await fixture(),
    deliveryId = randomUUID()
  f.finance.facts!.purchaseContract!.id = randomUUID()
  expect((await handlePaymentWebhook(f.request({}, deliveryId), f.deps)).status).toBe(409)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBeNull()
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toBeNull()
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
})

test('composição real do webhook recupera a fonte pelo peer atestado sem depender do lead editado', async () => {
  const f = await fixture(),
    { store } = createFakeMemberCommerceStore(f)
  f.setClock(new Date())
  const request = f.request()
  request.headers.set(PAYMENTS_SOURCE_CONSUMER_HEADER, 'funnel')
  const response = await handleGatewayPaymentWebhook(request, {
    repo: f.repo,
    internalToken: token,
    ...makeCheckoutDelivery(
      {
        repo: f.repo,
        gateway: f.gw.gateway,
        env: {
          COMMUNITY_URL: 'https://adult.example.invalid',
          KIDS_COMMUNITY_URL: 'https://kids.example.invalid',
        },
        log: () => {},
        alert: () => {},
      },
      store,
    ),
  })
  expect(response.status).toBe(200)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBe(f.paymentId)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.membersGrantedAt).not.toBeNull()
  expect(f.gw.calls.ensureBuyer[0]?.input.email).toBe('original@example.invalid')
  expect(
    f.gw.calls.messages.map((message) => message.input.recipient.email).filter(Boolean),
  ).toEqual(['original@example.invalid'])
  expect(f.gw.calls.grant).toHaveLength(1)
})

test.each([
  'unavailable',
  'missing-peer',
  'wrong-peer',
  'contract',
  'unknown-role',
  'expired',
] as const)('recuperação não grava a inicial sem contexto e papel atuais: %s', async (failure) => {
  const f = await fixture('subscription'),
    subscriptionId = randomUUID(),
    laterPaymentId = randomUUID(),
    period = { startsAt: '2027-01-30T10:00:00.000Z', endsAt: '2027-02-28T10:00:00.000Z' },
    deliveryId = randomUUID(),
    coupons: string[] = []
  f.proveCapture(laterPaymentId, subscriptionId, period.startsAt, period)
  if (failure === 'unavailable') f.finance.status = 503
  if (failure === 'missing-peer') f.finance.peer = null
  if (failure === 'wrong-peer') f.finance.peer = 'other-peer'
  if (failure === 'contract') f.finance.facts!.purchaseContract!.hash = 'f'.repeat(64)
  if (failure === 'unknown-role') delete f.finance.facts!.initialPaymentId
  if (failure === 'expired') {
    f.finance.observation = (
      await f.gw.gateway.readCurrentFinancialSource({ source: f.finance.facts!.source })
    ).body
    f.setClock(new Date(f.clock().getTime() + 15000))
  }
  const response = await handlePaymentWebhook(
    f.request({ subscriptionId, paymentId: laterPaymentId, paidAt: period.startsAt }, deliveryId),
    {
      ...f.deps,
      redeemCoupon: async (_code, id) => {
        coupons.push(id)
      },
    },
  )
  expect(response.status).toBe(
    failure === 'contract'
      ? 409
      : failure === 'wrong-peer'
        ? 403
        : failure === 'expired'
          ? 502
          : 503,
  )
  const stored = (await f.repo.acceptedPurchase(f.accepted.id))!
  expect(stored.paymentId).toBeNull()
  expect(stored.subscriptionId).toBeNull()
  expect(stored.buyer).toBeNull()
  expect(stored.membersGrantedAt).toBeNull()
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect(f.hooks).toEqual([])
  expect(coupons).toEqual([])
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
})

test('falha ao registrar ciclo depois da inicial comprovada retoma sem promover o aviso', async () => {
  const f = await fixture('subscription'),
    subscriptionId = randomUUID(),
    laterPaymentId = randomUUID(),
    period = { startsAt: '2027-01-30T10:00:00.000Z', endsAt: '2027-02-28T10:00:00.000Z' },
    deliveryId = randomUUID(),
    original = f.repo.recordAcceptedCyclePayment
  f.proveCapture(laterPaymentId, subscriptionId, period.startsAt, period)
  f.repo.recordAcceptedCyclePayment = async () => {
    throw new Error('Controlled invoice failure')
  }
  let failure: unknown
  try {
    await handlePaymentWebhook(
      f.request({ subscriptionId, paymentId: laterPaymentId, paidAt: period.startsAt }, deliveryId),
      f.deps,
    )
  } catch (error) {
    failure = error
  }
  expect(failure).toBeInstanceOf(Error)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBe(f.paymentId)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toBeNull()
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  f.repo.recordAcceptedCyclePayment = original
  expect(
    (
      await handlePaymentWebhook(
        f.request(
          { subscriptionId, paymentId: laterPaymentId, paidAt: period.startsAt },
          deliveryId,
        ),
        f.deps,
      )
    ).status,
  ).toBe(200)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBe(f.paymentId)
  expect((await f.repo.paymentContext(laterPaymentId))?.couponCode).toBeNull()
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
})

test.each([
  0, 1000,
])('ciclo posterior primeiro usa a inicial comprovada, preço cheio e boas-vindas; desconto: %s', async (discountCents) => {
  const f = await fixture('subscription', {
      discountCents,
      couponCode: discountCents ? 'FIRST' : null,
    }),
    subscriptionId = randomUUID(),
    laterPaymentId = randomUUID(),
    period = { startsAt: '2027-01-30T10:00:00.000Z', endsAt: '2027-02-28T10:00:00.000Z' },
    coupons: string[] = []
  f.proveCapture(laterPaymentId, subscriptionId, period.startsAt, period)
  const deps = {
    ...f.deps,
    redeemCoupon: async (_code: string | null, paymentId: string) => {
      coupons.push(paymentId)
    },
  }
  expect(
    (
      await handlePaymentWebhook(
        f.request({ paymentId: laterPaymentId, subscriptionId, paidAt: period.startsAt }),
        deps,
      )
    ).status,
  ).toBe(200)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBe(f.paymentId)
  expect((await f.repo.paymentContext(laterPaymentId))?.couponCode).toBeNull()
  expect(f.gw.calls.grant[0]?.input).toMatchObject({
    paymentId: laterPaymentId,
    financialPurchase: { initialPaymentId: f.paymentId },
    subscription: { subscriptionId, intervalMonths: 1, billingPeriod: period },
  })
  expect(coupons).toEqual([])
  expect(f.hooks).toEqual(['afterGrant', 'welcome'])
  const initialPeriod = { startsAt: '2026-11-30T10:00:00.000Z', endsAt: '2026-12-30T10:00:00.000Z' }
  f.proveCapture(
    f.paymentId,
    subscriptionId,
    initialPeriod.startsAt,
    initialPeriod,
    9700 - discountCents,
  )
  const deliveryId = randomUUID(),
    notice = { subscriptionId, paidAt: initialPeriod.startsAt }
  expect((await handlePaymentWebhook(f.request(notice, deliveryId), deps)).status).toBe(200)
  expect((await handlePaymentWebhook(f.request(notice, deliveryId), deps)).status).toBe(200)
  expect(coupons).toEqual([f.paymentId])
  expect((await f.repo.paymentContext(f.paymentId))?.couponCode).toBe(
    discountCents ? 'FIRST' : null,
  )
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.paymentId).toBe(f.paymentId)
})

test('polling não cria comprador nem concede V2 sem autoridade financeira atual', async () => {
  const f = await fixture()
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    paymentId: f.paymentId,
  })
  await f.repo.markPaid(f.lead.id, f.clock(), f.paymentId)
  f.finance.status = 503
  await runPostPayment(f.lead.id, {
    ...f.deps,
    gateway: f.gw.gateway,
    resolveOffer: () => null,
  })
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toBeNull()
  expect(f.hooks).toEqual([])
})

test.each([
  'missing-peer',
  'wrong-peer',
  'pending',
  'refunded',
  'unavailable',
  'missing-port',
  'missing-invoice',
])('polling mantém entrega pendente com %s sem cair nos hooks legados', async (failure) => {
  const f = await fixture()
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    paymentId: f.paymentId,
  })
  await f.repo.markPaid(f.lead.id, f.clock(), f.paymentId)
  if (failure === 'missing-peer') f.finance.peer = null
  if (failure === 'wrong-peer') f.finance.peer = 'another-owner'
  if (failure === 'pending') {
    f.finance.facts!.status = 'PENDING'
    f.finance.facts!.captures = []
  }
  if (failure === 'refunded') {
    f.finance.facts!.captures[0]!.state = 'REFUNDED'
    f.finance.facts!.captures[0]!.refundedAt = f.clock().toISOString()
  }
  if (failure === 'unavailable') {
    f.finance.facts!.unavailable = 'CAPTURE_LIMIT'
    f.finance.facts!.captures = []
  }
  if (failure === 'missing-invoice') f.repo.acceptedPurchaseForPayment = async () => null
  const deps = {
    ...f.deps,
    gateway: f.gw.gateway,
    resolveOffer: () => null,
    ...(failure === 'missing-port' ? { deliverAcceptedPurchase: undefined } : {}),
  }
  await runPostPayment(f.lead.id, deps)
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toBeNull()
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.membersGrantedAt).toBeNull()
  expect(f.hooks).toEqual([])
})

test('polling fixa o peer da primeira consulta e recusa troca dele durante Auth', async () => {
  const f = await fixture()
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    paymentId: f.paymentId,
  })
  await f.repo.markPaid(f.lead.id, f.clock(), f.paymentId)
  f.finance.beforeRead = (read) => {
    if (read === 2) {
      f.finance.peer = 'another-owner'
      f.finance.facts!.consumerId = 'another-owner'
    }
  }
  await runPostPayment(f.lead.id, {
    ...f.deps,
    gateway: f.gw.gateway,
    resolveOffer: () => null,
  })
  expect(f.finance.reads).toBe(2)
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).not.toBeNull()
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.membersGrantedAt).toBeNull()
  expect(f.hooks).toEqual([])
})

test.each([
  false,
  true,
])('composição real do checkout preserva passos e retry após concessão, falha no passo: %s', async (failFirstHook) => {
  const f = await fixture(),
    { store } = createFakeMemberCommerceStore(f),
    order: string[] = []
  f.setClock(new Date())
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    paymentId: f.paymentId,
  })
  await f.repo.markPaid(f.lead.id, f.clock(), f.paymentId)
  const grant = f.gw.gateway.grantMembersAccess,
    markGranted = f.repo.markAcceptedPurchaseGranted
  f.gw.gateway.grantMembersAccess = async (input) => {
    order.push('grant')
    return grant(input)
  }
  let fail = failFirstHook
  store.institutionEnrollmentsForLead = async () => {
    order.push('institution')
    if (fail) throw new Error('Controlled downstream hook failure')
    return { enrollmentIds: [], productSku: null }
  }
  store.planChanges.completeForLead = async () => {
    order.push('plan')
    return null
  }
  f.repo.markAcceptedPurchaseGranted = async (input) => {
    order.push('receipt')
    return markGranted(input)
  }
  const deps = {
    repo: f.repo,
    gateway: f.gw.gateway,
    resolveOffer: () => null,
    ...makeCheckoutDelivery(
      {
        repo: f.repo,
        gateway: f.gw.gateway,
        env: {
          COMMUNITY_URL: 'https://adult.example.invalid',
          KIDS_COMMUNITY_URL: 'https://kids.example.invalid',
        },
        log: () => {},
        alert: () => {},
      },
      store,
    ),
  }
  await runPostPayment(f.lead.id, deps)
  if (failFirstHook) {
    expect(order).toEqual(['grant', 'institution', 'plan'])
    expect((await f.repo.acceptedPurchase(f.accepted.id))?.membersGrantedAt).toBeNull()
    expect(f.gw.calls.messages).toHaveLength(0)
    fail = false
    order.length = 0
    await runPostPayment(f.lead.id, deps)
  }
  expect(order).toEqual(['grant', 'institution', 'plan', 'receipt'])
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.membersGrantedAt).not.toBeNull()
  expect(f.gw.calls.messages.map((message) => message.input.channel)).toEqual(['email', 'whatsapp'])
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
  expect(f.finance.reads).toBe(failFirstHook ? 4 : 2)
  order.length = 0
  await runPostPayment(f.lead.id, deps)
  expect(order).toEqual([])
  expect(f.gw.calls.messages).toHaveLength(2)
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
})

test('confirmação síncrona usa entrega financeira e contato congelado mesmo com lead alterado', async () => {
  const f = await fixture()
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    paymentId: f.paymentId,
  })
  await f.repo.markPaid(f.lead.id, new Date(), f.paymentId)
  await runPostPayment(f.lead.id, {
    ...f.deps,
    gateway: f.gw.gateway,
    resolveOffer: () => null,
  })
  expect(f.gw.calls.ensureBuyer[0]?.input.email).toBe('original@example.invalid')
  expect(f.finance.reads).toBe(2)
  expect(f.hooks).toEqual(['afterGrant', 'welcome'])
  expect(f.gw.calls.grant[0]?.input).toMatchObject({
    financialPurchase: { contractId: f.accepted.id },
  })
})

test.each([
  false,
  true,
])('handler de polling exige autoridade além do status PAID, peer disponível: %s', async (hasPeer) => {
  const f = await fixture()
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    paymentId: f.paymentId,
  })
  f.gw.setStatus('PAID')
  f.finance.peer = hasPeer ? 'funnel' : null
  const deps = {
    ...f.deps,
    leadId: f.lead.id,
    gateway: f.gw.gateway,
    resolveOffer: () => null,
  }
  const response = await pixStatus(
    new Request(`http://funnel.example.invalid/api/checkout/${f.paymentId}`),
    f.paymentId,
    deps,
  )
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ status: 'PAID' })
  expect(f.gw.calls.ensureBuyer).toHaveLength(hasPeer ? 1 : 0)
  expect(f.gw.calls.grant).toHaveLength(hasPeer ? 1 : 0)
  expect(f.hooks).toEqual(hasPeer ? ['afterGrant', 'welcome'] : [])
})

test('fatura com contrato continua no caminho financeiro mesmo sem o espelho comercial legado', async () => {
  const f = await fixture()
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    paymentId: f.paymentId,
  })
  await f.repo.markPaid(f.lead.id, f.clock(), f.paymentId)
  f.finance.status = 503
  f.repo.paymentContext = async () => null
  await runPostPayment(f.lead.id, {
    ...f.deps,
    gateway: f.gw.gateway,
    resolveOffer: () => null,
  })
  expect(f.finance.reads).toBe(1)
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  expect(f.gw.calls.grant).toHaveLength(0)
  expect(f.hooks).toEqual([])
})

test('pós-pagamento usa a cobrança paga mesmo quando o ponteiro atual mudou para outra pendente', async () => {
  const f = await fixture()
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    paymentId: f.paymentId,
  })
  await f.repo.markPaid(f.lead.id, new Date(), f.paymentId)
  await f.repo.setPayment(f.lead.id, randomUUID())
  await runPostPayment(f.lead.id, {
    ...f.deps,
    gateway: f.gw.gateway,
    resolveOffer: () => {
      throw new Error('Must not requote')
    },
  })
  expect(f.gw.calls.grant[0]?.input).toMatchObject({ paymentId: f.paymentId })
  expect(f.gw.calls.ensureBuyer[0]?.input.email).toBe('original@example.invalid')
})

test('falha depois do recibo repete o espelho sem repetir concessão avulsa', async () => {
  const f = await fixture(),
    original = f.repo.updateLead,
    deliveryId = randomUUID()
  f.repo.updateLead = async () => {
    throw new Error('Injected mirror failure')
  }
  try {
    let failure: unknown
    try {
      await handlePaymentWebhook(f.request({}, deliveryId), f.deps)
    } catch (error) {
      failure = error
    }
    expect(failure).toBeInstanceOf(Error)
    expect((await f.repo.acceptedPurchase(f.accepted.id))?.membersGrantedAt).not.toBeNull()
    expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
    expect(f.gw.calls.grant).toHaveLength(1)
  } finally {
    f.repo.updateLead = original
  }
  expect((await handlePaymentWebhook(f.request({}, deliveryId), f.deps)).status).toBe(200)
  expect(f.gw.calls.grant).toHaveLength(1)
  expect((await f.repo.getLead(f.lead.id))?.buyerUserId).toBe(
    (await f.repo.acceptedPurchase(f.accepted.id))?.buyer?.accountId,
  )
})
