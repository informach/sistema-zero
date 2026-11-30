import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { makeAcceptedPurchaseDelivery } from '../../src/server/accepted-purchase-delivery'
import { runPostPayment } from '../../src/server/checkout-fulfillment'
import { makeFulfill } from '../../src/server/fulfillment'
import { makeGrantMembers } from '../../src/server/members-grant'
import {
  createPurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from '../../src/server/purchased-offer-snapshot'
import { handlePaymentWebhook } from '../../src/server/webhook'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'
import { fakePurchaseFulfillment } from '../fakes/purchase-fulfillment'

const token = 'local-purchase-recovery-token'
test('versão financeira nova não é confirmada antes da conexão da inbox transacional de Members', async () => {
  const fake = createFakeRepo(),
    deliveryId = crypto.randomUUID()
  const request = () =>
    new Request('http://funnel.test.invalid/api/webhooks/payments', {
      method: 'POST',
      headers: { 'x-internal-token': token, 'x-delivery-id': deliveryId },
      body: JSON.stringify({
        event: 'entitlement_source.changed',
        data: { eventId: crypto.randomUUID() },
      }),
    })
  const deps = {
    repo: fake.repo,
    internalToken: token,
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
async function fixture(kind: 'card' | 'subscription' = 'card') {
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
      amountInCents: 9700,
      listPriceCents: 9700,
      discountCents: 0,
      couponCode: null,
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
  const reference = { version: 1, id: accepted.id, hash: await purchasedOfferFingerprint(snapshot) }
  const paymentId = randomUUID()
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
    deliverAcceptedPurchase: makeAcceptedPurchaseDelivery({ repo: fake.repo, gateway: gw.gateway }),
    fulfill: makeFulfill({ repo: fake.repo, gateway: gw.gateway }),
    grantMembers: makeGrantMembers({
      repo: fake.repo,
      gateway: gw.gateway,
      resolveOffer: () => {
        throw new Error('Must not re-read live catalog')
      },
    }),
  }
  return { ...fake, gw, lead, accepted, reference, paymentId, request, deps }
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
  ).toBe(502)
  expect(await f.repo.isWebhookProcessed(deliveryId)).toBe(false)
  expect(f.gw.calls.ensureBuyer).toHaveLength(0)
  const period = { startsAt: '2026-11-30T10:00:00.000Z', endsAt: '2026-12-30T10:00:00.000Z' },
    evidence = { subscriptionId, cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period } }
  f.gw.setGrantStatus(503)
  expect((await handlePaymentWebhook(f.request(evidence, deliveryId), f.deps)).status).toBe(502)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.membersGrantedAt).toBeNull()
  const buyer = (await f.repo.acceptedPurchase(f.accepted.id))?.buyer
  f.gw.setGrantStatus(200)
  expect((await handlePaymentWebhook(f.request(evidence, deliveryId), f.deps)).status).toBe(200)
  expect((await f.repo.acceptedPurchase(f.accepted.id))?.buyer).toEqual(buyer)
  expect(f.gw.calls.ensureBuyer).toHaveLength(1)
})

test('confirmação síncrona registra o contato congelado, mesmo se o lead mudou durante a cobrança', async () => {
  const f = await fixture()
  await f.repo.recordAcceptedPurchaseSource({
    id: f.accepted.id,
    leadId: f.lead.id,
    paymentId: f.paymentId,
  })
  await f.repo.markPaid(f.lead.id, new Date(), f.paymentId)
  const lead = (await f.repo.getLead(f.lead.id))!
  await f.deps.fulfill(lead)
  expect(f.gw.calls.ensureBuyer[0]?.input.email).toBe('original@example.invalid')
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
