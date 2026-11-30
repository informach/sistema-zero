import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  captureFinancialSourceSnapshot,
  type FinancialSourceObservation,
} from '@sistemazero/core/commerce'
import {
  AcceptedPurchaseFinancialRefreshError,
  makeAcceptedPurchaseFinancialRefresh,
} from '../../src/server/accepted-purchase-financial-refresh'
import { handleFinancialRefresh } from '../../src/server/financial-refresh-http'
import {
  createPurchasedOfferSnapshot,
  purchasedOfferFingerprint,
} from '../../src/server/purchased-offer-snapshot'
import { createFakeRepo } from '../fakes/fake-db'
import { fakePurchaseFulfillment } from '../fakes/purchase-fulfillment'

// Application composition against the existing in-memory repository, not a Payments/Auth homologation.
async function fixture(subscription = false) {
  const fake = createFakeRepo()
  const lead = await fake.repo.createLead()
  const fulfillment = fakePurchaseFulfillment('financial-refresh-test')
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
      pricingMode: subscription ? 'subscription' : 'one_time',
      billingIntervalMonths: subscription ? 1 : null,
      accessMode: subscription ? 'billing_cycle' : 'fixed',
      accessDurationValue: subscription ? null : 6,
      accessDurationUnit: subscription ? null : 'months',
    },
    { termsVersion: 'original-financial-refresh-test' },
  )
  const stored = await fake.repo.reserveAcceptedPurchase({
    leadId: lead.id,
    idempotencyKey: `financial-refresh-${randomUUID()}`,
    requestHash: 'f'.repeat(64),
    kind: subscription ? 'subscription' : 'pix',
    context: {
      offerRef: snapshot.offerSlug,
      nome: 'Comprador original',
      email: 'original@example.invalid',
      offerSnapshot: snapshot,
    },
  })
  const paymentId = randomUUID(),
    subscriptionId = subscription ? randomUUID() : null
  await fake.repo.recordAcceptedPurchaseSource({
    id: stored.id,
    leadId: lead.id,
    paymentId,
    ...(subscriptionId ? { subscriptionId } : {}),
  })
  const accountId = randomUUID()
  await fake.repo.bindAcceptedPurchaseBuyer({ id: stored.id, accountId, created: false })
  const now = new Date('2026-11-30T18:00:00.000Z')
  const facts = {
    source: subscriptionId
      ? { kind: 'subscription' as const, id: subscriptionId }
      : { kind: 'payment' as const, id: paymentId },
    consumerId: 'gateway-payments-owner',
    status: subscription ? 'ACTIVE' : 'PAID',
    billingIntervalMonths: subscription ? 1 : null,
    renewalStoppedAt: null,
    purchaseContract: {
      version: 1,
      id: stored.id,
      hash: await purchasedOfferFingerprint(snapshot),
    },
    captures: subscription
      ? []
      : [
          {
            paymentId,
            providerPaymentId: 'controlled-provider-payment',
            state: 'PAID',
            amountInCents: '9700',
            currency: 'BRL',
            paidAt: now.toISOString(),
            refundedAt: null,
            billingPeriod: null,
            ledgerConfirmed: true,
          },
        ],
  }
  async function observation(overrides: Record<string, unknown> = {}, version = 1) {
    const captured = await captureFinancialSourceSnapshot(
      { ...facts, ...overrides },
      { sourceVersion: version, capturedAt: now.toISOString() },
    )
    return {
      version: 1,
      reference: {
        version: 1,
        eventId: randomUUID(),
        source: captured.snapshot.facts.source,
        consumerId: facts.consumerId,
        sourceVersion: version,
        snapshotHash: captured.snapshotHash,
      },
      snapshot: captured.snapshot,
      observedAt: now.toISOString(),
    } satisfies FinancialSourceObservation
  }
  const original = await observation()
  let current: unknown = original,
    status = 200,
    calls = 0
  let clock = new Date(now.getTime() + 100)
  const deps = {
    repo: fake.repo,
    expectedConsumerId: facts.consumerId,
    clock: () => clock,
    gateway: {
      async observeFinancialSource() {
        calls++
        return { status, body: current }
      },
    },
  }
  const refresh = makeAcceptedPurchaseFinancialRefresh(deps)
  const request = { accountId, contractId: stored.id, reference: original.reference }
  return {
    fake,
    stored,
    lead,
    facts,
    original,
    request,
    refresh,
    http: (request: Request, internalToken = 'controlled-financial-refresh-token') =>
      handleFinancialRefresh(request, { ...deps, internalToken }),
    observation,
    calls: () => calls,
    respond: (body: unknown, code = 200) => {
      current = body
      status = code
    },
    clock: (value: Date) => {
      clock = value
    },
  }
}
async function statusOf(run: () => Promise<unknown>) {
  try {
    await run()
  } catch (error) {
    if (error instanceof AcceptedPurchaseFinancialRefreshError) return error.status
    throw error
  }
  throw new Error('Expected refresh failure')
}

test('refresh uses the bound account and original contract despite edited lead pointers', async () => {
  const f = await fixture()
  await f.fake.repo.updateLead(f.lead.id, {
    buyerUserId: randomUUID(),
    paymentId: randomUUID(),
    offerRef: 'another-offer',
    email: 'edited@example.invalid',
  })
  expect(await f.refresh(f.request)).toEqual(f.original)
  expect(f.calls()).toBe(1)
  expect((await f.fake.repo.acceptedPurchase(f.stored.id))?.membersGrantedAt).toBeNull()
})

test('a canceled application refresh cannot start another money RPC', async () => {
  const f = await fixture()
  const controller = new AbortController()
  controller.abort()
  expect(await statusOf(() => f.refresh(f.request, { signal: controller.signal }))).toBe(503)
  expect(f.calls()).toBe(0)
})

test('HTTP cancellation during observation reaches the financial transport and cannot return a positive body', async () => {
  const f = await fixture()
  const controller = new AbortController()
  const request = new Request(httpRequest(f.request), { signal: controller.signal })
  let financialSignal: AbortSignal | undefined
  const response = await handleFinancialRefresh(request, {
    internalToken: 'controlled-financial-refresh-token',
    repo: f.fake.repo,
    clock: () => new Date(Date.parse(f.original.observedAt) + 100),
    gateway: {
      async observeFinancialSource(_reference, options) {
        financialSignal = options?.signal
        controller.abort()
        return { status: 200, body: f.original }
      },
    },
  })
  expect(response.status).toBe(503)
  expect(financialSignal?.aborted).toBe(true)
  expect(await response.json()).toEqual({ error: { code: 'FINANCIAL_SOURCE_REFRESH_FAILED' } })
  expect((await f.fake.repo.acceptedPurchase(f.stored.id))?.membersGrantedAt).toBeNull()
})

test('ownership, source kind, source id and consumer are checked before any money RPC', async () => {
  const f = await fixture()
  for (const request of [
    { ...f.request, accountId: randomUUID() },
    { ...f.request, contractId: randomUUID() },
    { ...f.request, reference: { ...f.request.reference, consumerId: 'attacker' } },
    {
      ...f.request,
      reference: { ...f.request.reference, source: { kind: 'payment', id: randomUUID() } },
    },
    {
      ...f.request,
      reference: {
        ...f.request.reference,
        source: { ...f.request.reference.source, kind: 'subscription' },
      },
    },
  ])
    expect([403, 409]).toContain(await statusOf(() => f.refresh(request)))
  expect(f.calls()).toBe(0)
})

test('unbound purchases cannot register an account through refresh', async () => {
  const f = await fixture()
  const row = f.fake.acceptedPurchases.get(f.stored.id)
  if (!row) throw new Error('Missing controlled row')
  row.buyer = null
  expect(await statusOf(() => f.refresh(f.request))).toBe(403)
  expect(f.calls()).toBe(0)
})

test('a newer refund is returned as current facts, never replaced by the old paid snapshot', async () => {
  const f = await fixture()
  const refund = await f.observation(
    {
      status: 'REFUNDED',
      captures: f.facts.captures.map((capture) => ({
        ...capture,
        state: 'REFUNDED',
        refundedAt: f.original.observedAt,
      })),
    },
    2,
  )
  f.respond(refund)
  expect((await f.refresh(f.request)).snapshot.facts.status).toBe('REFUNDED')
  expect((await f.fake.repo.acceptedPurchase(f.stored.id))?.membersGrantedAt).toBeNull()
})

test('owner-valid subscription refresh is bound to its parent and original billing interval', async () => {
  const f = await fixture(true)
  expect((await f.refresh(f.request)).snapshot.facts.source.kind).toBe('subscription')
  f.respond(await f.observation({ billingIntervalMonths: 12 }, 2))
  expect(await statusOf(() => f.refresh(f.request))).toBe(409)
})

test('a self-consistent different contract/hash is still rejected after response verification', async () => {
  const f = await fixture()
  for (const purchaseContract of [
    { ...f.facts.purchaseContract, id: randomUUID() },
    { ...f.facts.purchaseContract, hash: 'b'.repeat(64) },
    null,
  ]) {
    f.respond(await f.observation({ purchaseContract }, 2))
    expect(await statusOf(() => f.refresh(f.request))).toBe(409)
  }
})

test('tampered bodies, wrong consumers, rollback and same-version equivocation fail closed', async () => {
  const f = await fixture()
  const wrongSource = await f.observation(
    { source: { kind: 'payment', id: randomUUID() }, status: 'PENDING', captures: [] },
    2,
  )
  for (const response of [
    {
      ...f.original,
      snapshot: { ...f.original.snapshot, facts: { ...f.facts, status: 'FAILED', captures: [] } },
    },
    { ...f.original, reference: { ...f.original.reference, consumerId: 'other-consumer' } },
    await f.observation(),
    wrongSource,
  ]) {
    f.respond(response)
    expect(await statusOf(() => f.refresh(f.request))).toBe(502)
  }
  const newer = await f.observation({}, 2)
  f.respond(f.original)
  expect(await statusOf(() => f.refresh({ ...f.request, reference: newer.reference }))).toBe(502)
})

test('original observation expires exactly at fifteen seconds and future clocks are rejected', async () => {
  const f = await fixture()
  f.clock(new Date(Date.parse(f.original.observedAt) + 14999))
  expect((await f.refresh(f.request)).observedAt).toBe(f.original.observedAt)
  f.clock(new Date(Date.parse(f.original.observedAt) + 15000))
  expect(await statusOf(() => f.refresh(f.request))).toBe(502)
  f.clock(new Date(Date.parse(f.original.observedAt) - 1))
  expect(await statusOf(() => f.refresh(f.request))).toBe(502)
})

test('invalid input and unavailable authority cannot succeed from cached paid facts', async () => {
  const f = await fixture()
  expect(await statusOf(() => f.refresh({ ...f.request, extra: true }))).toBe(400)
  expect(f.calls()).toBe(0)
  f.respond(f.original, 503)
  expect(await statusOf(() => f.refresh(f.request))).toBe(503)
})

function httpRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request('http://funnel.test.invalid/api/internal/financial-source-refresh', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-internal-token': 'controlled-financial-refresh-token',
      'x-payments-source-consumer-id': 'gateway-payments-owner',
      ...headers,
    },
    body: JSON.stringify(body),
  })
}

test('private HTTP ingress requires token and attested financial identity, never body identity', async () => {
  const f = await fixture()
  const invalidHeaders: Record<string, string>[] = [
    { 'x-internal-token': '' },
    { 'x-internal-token': 'wrong' },
    { 'x-payments-source-consumer-id': '' },
    { 'x-payments-source-consumer-id': 'different-owner' },
  ]
  for (const headers of invalidHeaders) {
    const response = await f.http(httpRequest(f.request, headers))
    expect([401, 403, 503]).toContain(response.status)
    expect(response.headers.get('cache-control')).toBe('no-store')
  }
  expect((await f.http(httpRequest(f.request), '')).status).toBe(503)
  expect(f.calls()).toBe(0)
  const response = await f.http(httpRequest(f.request))
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual(f.original)
})

test('private HTTP ingress limits actual body bytes before JSON, including a false content-length', async () => {
  const f = await fixture()
  let canceled = false
  const request = new Request('http://funnel.test.invalid/api/internal/financial-source-refresh', {
    method: 'POST',
    headers: httpRequest(f.request, { 'content-length': '2' }).headers,
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(4097))
      },
      cancel() {
        canceled = true
      },
    }),
  })
  expect((await f.http(request)).status).toBe(400)
  expect(canceled).toBe(true)
  expect(f.calls()).toBe(0)
})

test('private HTTP ingress reports unavailable authority without exposing contract or buyer', async () => {
  const f = await fixture()
  f.respond(f.original, 503)
  const response = await f.http(httpRequest(f.request))
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ error: { code: 'FINANCIAL_SOURCE_REFRESH_FAILED' } })
  expect((await f.fake.repo.acceptedPurchase(f.stored.id))?.membersGrantedAt).toBeNull()
})
