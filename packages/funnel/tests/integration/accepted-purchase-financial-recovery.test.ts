import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { FinancialSourceObservation } from '@sistemazero/core/commerce'
import {
  AcceptedPurchaseFinancialRecoveryError,
  makeAcceptedPurchaseFinancialRecovery,
} from '../../src/server/accepted-purchase-financial-recovery'
import { handleFinancialRecovery } from '../../src/server/financial-recovery-http'
import { createFakeRepo } from '../fakes/fake-db'
import { financialRecoveryFixture } from '../fakes/financial-recovery'

async function fixture(options: Parameters<typeof financialRecoveryFixture>[1] = {}) {
  const fake = createFakeRepo(),
    f = await financialRecoveryFixture(fake.repo, options),
    original = await f.observation()
  let current: unknown = original,
    calls = 0,
    clock = new Date(f.now.getTime() + 100)
  const deps = {
    repo: fake.repo,
    expectedConsumerId: f.facts.consumerId,
    clock: () => clock,
    gateway: {
      async observeFinancialSource() {
        calls++
        return { status: 200, body: current }
      },
    },
  }
  return {
    ...f,
    fake,
    deps,
    original,
    request: { reference: original.reference },
    recover: makeAcceptedPurchaseFinancialRecovery(deps),
    calls: () => calls,
    respond: (value: unknown) => {
      current = value
    },
    advance: (ms: number) => {
      clock = new Date(f.now.getTime() + ms)
    },
  }
}
async function rejection(run: () => Promise<unknown>) {
  try {
    await run()
  } catch (error) {
    return error
  }
  throw new Error('Expected original recovery rejection')
}

test.each([
  false,
  true,
])('a pending source may recover its original, without inventing paid coverage: subscription %s', async (subscription) => {
  const f = await fixture({ subscription }),
    before = structuredClone([...f.fake.acceptedPurchases])
  const result = await f.recover(f.request)
  expect(result).toEqual({
    version: 1,
    status: 'resolved',
    accountId: f.accountId,
    receipt: {
      version: 1,
      contractId: f.facts.purchaseContract.id,
      initialPaymentId: f.paymentId,
      reference: f.original.reference,
      commercial: f.commercial,
    },
  })
  expect([...f.fake.acceptedPurchases]).toEqual(before)
  expect(f.fake.processed.size).toBe(0)
  expect(JSON.stringify(result)).not.toContain('recovery@example.invalid')
  expect(JSON.stringify(result)).not.toContain('Synthetic buyer')
  expect(JSON.stringify(result)).not.toContain('observedAt')
})

test.each([
  'PAID',
  'REFUNDED',
])('original recovery preserves money truth %s without granting or marking it delivered', async (status) => {
  const f = await fixture()
  const observation = await f.observation(
    {
      status,
      captures: [
        {
          paymentId: f.paymentId,
          providerPaymentId: 'controlled-native-id',
          state: status,
          amountInCents: '9700',
          currency: 'BRL',
          paidAt: f.now.toISOString(),
          refundedAt: status === 'REFUNDED' ? f.now.toISOString() : null,
          billingPeriod: null,
          ledgerConfirmed: true,
        },
      ],
    },
    2,
  )
  f.respond(observation)
  expect(await f.recover(f.request)).toMatchObject({
    status: 'resolved',
    receipt: { reference: observation.reference },
  })
  expect(
    (await f.fake.repo.acceptedPurchase(f.facts.purchaseContract.id))?.membersGrantedAt,
  ).toBeNull()
})

test('an unconfirmed buyer stays pending; recovery never registers or binds a buyer', async () => {
  const f = await fixture({ bindBuyer: false }),
    before = structuredClone([...f.fake.acceptedPurchases])
  expect(await f.recover(f.request)).toEqual({
    version: 1,
    status: 'buyer-required',
    reference: f.original.reference,
  })
  expect([...f.fake.acceptedPurchases]).toEqual(before)
})

test('a source whose response was lost stays explicit, without rebinding from a notice', async () => {
  const f = await fixture({ bindSource: false }),
    before = structuredClone([...f.fake.acceptedPurchases])
  expect(await f.recover(f.request)).toEqual({
    version: 1,
    status: 'source-binding-required',
    reference: f.original.reference,
  })
  expect([...f.fake.acceptedPurchases]).toEqual(before)
})

test.each([
  'missing-contract',
  'historical-no-reference',
])('missing original authority remains explicit: %s', async (scenario) => {
  const f = await fixture()
  if (scenario === 'missing-contract') f.fake.acceptedPurchases.clear()
  else f.respond(await f.observation({ purchaseContract: null }, 2))
  expect(await f.recover(f.request)).toMatchObject({ status: 'original-required' })
})

test.each([
  {
    name: 'another contract hash',
    facts: {
      purchaseContract: {
        version: 1,
        id: '00000000-0000-4000-8000-000000000111',
        hash: 'b'.repeat(64),
      },
    },
  },
  {
    name: 'another initial payment',
    facts: { initialPaymentId: '00000000-0000-4000-8000-000000000112' },
  },
  { name: 'another interval', facts: { billingIntervalMonths: 2 } },
])('subscription recovery rejects a conflicting original: $name', async ({ name, facts }) => {
  const f = await fixture({ subscription: true })
  const overrides =
    name === 'another contract hash'
      ? { purchaseContract: { ...f.facts.purchaseContract, hash: 'b'.repeat(64) } }
      : facts
  f.respond(await f.observation(overrides, 2))
  expect(await rejection(() => f.recover(f.request))).toMatchObject({ status: 409 })
})

test('an old subscription without native initial identity is not guessed from a local receipt', async () => {
  const f = await fixture({ subscription: true })
  // Re-capture the actual body so this is valid evidence of a missing identity, not a hash failure.
  f.respond(await f.observation({ initialPaymentId: undefined }, 2))
  expect(await f.recover(f.request)).toMatchObject({ status: 'source-binding-required' })
})

test('original fields and bound owner are reread after the external observation', async () => {
  const f = await fixture(),
    actual = f.fake.repo.acceptedPurchase.bind(f.fake.repo)
  let reads = 0
  const recover = makeAcceptedPurchaseFinancialRecovery({
    ...f.deps,
    repo: {
      async acceptedPurchase(id) {
        reads++
        const stored = await actual(id)
        return stored && reads === 2
          ? { ...stored, buyer: { accountId: randomUUID(), created: false, registeredAt: f.now } }
          : stored
      },
    },
  })
  expect(await rejection(() => recover(f.request))).toMatchObject({ status: 409 })
  expect(reads).toBe(2)
})

test('waiting for the final original read cannot extend the money observation lease', async () => {
  const f = await fixture(),
    actual = f.fake.repo.acceptedPurchase.bind(f.fake.repo)
  const recover = makeAcceptedPurchaseFinancialRecovery({
    ...f.deps,
    repo: {
      async acceptedPurchase(id) {
        const stored = await actual(id)
        f.advance(15000)
        return stored
      },
    },
  })
  expect(await rejection(() => recover(f.request))).toMatchObject({ status: 503 })
})

test('forged ownership, malformed input and an already aborted call perform no network request', async () => {
  const f = await fixture(),
    controller = new AbortController()
  controller.abort()
  expect(await rejection(() => f.recover({ ...f.request, accountId: randomUUID() }))).toMatchObject(
    { status: 400 },
  )
  expect(
    await rejection(() =>
      f.recover({ reference: { ...f.request.reference, consumerId: 'another-consumer' } }),
    ),
  ).toMatchObject({ status: 403 })
  expect(await rejection(() => f.recover(f.request, { signal: controller.signal }))).toBeInstanceOf(
    AcceptedPurchaseFinancialRecoveryError,
  )
  expect(f.calls()).toBe(0)
})

test('unavailable capture history still locates the original owner, but an unverified body cannot', async () => {
  const f = await fixture()
  f.respond(await f.observation({ unavailable: 'CAPTURE_LIMIT' }, 2))
  expect(await f.recover(f.request)).toMatchObject({
    status: 'resolved',
    accountId: f.accountId,
    receipt: { reference: { sourceVersion: 2 } },
  })
  const corrupt: FinancialSourceObservation = structuredClone(f.original)
  corrupt.snapshot.facts.purchaseContract = null
  f.respond(corrupt)
  expect(await rejection(() => f.recover(f.request))).toMatchObject({ status: 502 })
})

function httpRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request('http://funnel.test.invalid/api/internal/financial-source-recovery', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-internal-token': 'controlled-recovery-token',
      'x-payments-source-consumer-id': 'controlled-financial-owner',
      ...headers,
    },
    body: JSON.stringify(body),
  })
}

test('private recovery requires the injected credential/context and never caches its response', async () => {
  const f = await fixture(),
    deps = { ...f.deps, internalToken: 'controlled-recovery-token' }
  const invalidHeaders: Record<string, string>[] = [
    { 'x-internal-token': '' },
    { 'x-internal-token': 'forged' },
    { 'x-payments-source-consumer-id': '' },
    { 'x-payments-source-consumer-id': 'wrong-owner' },
  ]
  for (const headers of invalidHeaders) {
    const response = await handleFinancialRecovery(httpRequest(f.request, headers), deps)
    expect([401, 403, 503]).toContain(response.status)
    expect(response.headers.get('cache-control')).toBe('no-store')
  }
  expect(f.calls()).toBe(0)
  const response = await handleFinancialRecovery(httpRequest(f.request), deps)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toMatchObject({ status: 'resolved', accountId: f.accountId })
})

test('private recovery limits actual streamed bytes before JSON and retires the producer', async () => {
  const f = await fixture()
  let canceled = false
  const request = new Request('http://funnel.test.invalid/api/internal/financial-source-recovery', {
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
  expect(
    (
      await handleFinancialRecovery(request, {
        ...f.deps,
        internalToken: 'controlled-recovery-token',
      })
    ).status,
  ).toBe(400)
  expect(canceled).toBe(true)
  expect(f.calls()).toBe(0)
})

test('private recovery redacts unknown failures rather than exposing original buyer data', async () => {
  const f = await fixture()
  const response = await handleFinancialRecovery(httpRequest(f.request), {
    ...f.deps,
    internalToken: 'controlled-recovery-token',
    gateway: {
      async observeFinancialSource() {
        throw new Error('private-customer@example.invalid provider-secret')
      },
    },
  })
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ error: { code: 'FINANCIAL_SOURCE_UNAVAILABLE' } })
})

test('abort during the original read cannot return a late successful contract', async () => {
  const f = await fixture(),
    actual = f.fake.repo.acceptedPurchase.bind(f.fake.repo),
    controller = new AbortController()
  const recover = makeAcceptedPurchaseFinancialRecovery({
    ...f.deps,
    repo: {
      async acceptedPurchase(id) {
        const stored = await actual(id)
        controller.abort()
        return stored
      },
    },
  })
  expect(await rejection(() => recover(f.request, { signal: controller.signal }))).toMatchObject({
    status: 503,
  })
})

test('the private financial owner is captured before an asynchronous response', async () => {
  const f = await fixture()
  const deps = {
    ...f.deps,
    gateway: {
      async observeFinancialSource() {
        deps.expectedConsumerId = 'different-owner-after-await'
        return { status: 200, body: f.original }
      },
    },
  }
  expect(await makeAcceptedPurchaseFinancialRecovery(deps)(f.request)).toMatchObject({
    status: 'resolved',
    accountId: f.accountId,
  })
})

test('changing the options object cannot detach an already captured cancellation signal', async () => {
  const f = await fixture(),
    original = new AbortController(),
    options = { signal: original.signal }
  const recover = makeAcceptedPurchaseFinancialRecovery({
    ...f.deps,
    gateway: {
      async observeFinancialSource() {
        options.signal = new AbortController().signal
        original.abort()
        return { status: 200, body: f.original }
      },
    },
  })
  expect(await rejection(() => recover(f.request, options))).toMatchObject({ status: 503 })
})
