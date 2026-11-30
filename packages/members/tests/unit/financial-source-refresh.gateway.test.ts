import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  captureFinancialSourceSnapshot,
  type FinancialSourceObservation,
  type FinancialSourceRefreshRequest,
} from '@sistemazero/core/commerce'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { FinancialSourceUnavailableError } from '../../src/domain/entitlement/financial-source.errors'
import { FinancialSourceRefreshGateway } from '../../src/infrastructure/gateways/financial-source-refresh.gateway'

const secret = 'controlled-members-financial-refresh-secret'
const now = new Date('2026-11-30T18:00:00.000Z')
async function fixture() {
  const source = { kind: 'payment' as const, id: randomUUID() }
  const contractId = randomUUID()
  const captured = await captureFinancialSourceSnapshot(
    {
      source,
      consumerId: 'payments-gateway-owner',
      status: 'PENDING',
      billingIntervalMonths: null,
      renewalStoppedAt: null,
      purchaseContract: { version: 1, id: contractId, hash: 'a'.repeat(64) },
      captures: [],
    },
    { sourceVersion: 1, capturedAt: now.toISOString() },
  )
  const observation: FinancialSourceObservation = {
    version: 1,
    reference: {
      version: 1,
      eventId: randomUUID(),
      source,
      consumerId: 'payments-gateway-owner',
      sourceVersion: 1,
      snapshotHash: captured.snapshotHash,
    },
    snapshot: captured.snapshot,
    observedAt: now.toISOString(),
  }
  const request: FinancialSourceRefreshRequest = {
    accountId: randomUUID(),
    contractId,
    reference: observation.reference,
  }
  const context = { expectedConsumerId: 'payments-gateway-owner' }
  return { observation, request, context }
}
async function rejection(run: () => Promise<unknown>) {
  try {
    await run()
  } catch (error) {
    return error
  }
  throw new Error('Expected refresh rejection')
}
function gateway(
  fetchImpl: (input: string | URL, init?: RequestInit) => Promise<Response>,
  clock = () => new Date(now.getTime() + 100),
  timeoutMs = 1000,
) {
  return new FinancialSourceRefreshGateway({
    gatewayUrl: 'https://gateway.test.invalid',
    hmacSecret: secret,
    fetchImpl,
    clock,
    timeoutMs,
  })
}

test('Members signs its own edge request without impersonating the financial owner or exposing tokens', async () => {
  const f = await fixture()
  let captured: Request | undefined
  const client = gateway(async (input, init) => {
    captured = new Request(input, init)
    return Response.json(f.observation)
  })
  expect(await client.refresh(f.request, f.context)).toEqual(f.observation)
  if (!captured) throw new Error('Missing request')
  expect(captured.url).toBe('https://gateway.test.invalid/funnel/internal/financial-source-refresh')
  expect(captured.headers.get('x-consumer-id')).toBe('members')
  expect(captured.headers.has('x-internal-token')).toBe(false)
  expect(captured.headers.has('x-payments-source-consumer-id')).toBe(false)
  const body = await captured.text()
  expect(JSON.parse(body)).toEqual(f.request)
  expect(
    verifyHmacSignature({
      secret,
      body: canonicalHmacMessage({ method: 'POST', path: new URL(captured.url).pathname, body }),
      signatureHeader: captured.headers.get('x-signature') ?? '',
      nowSeconds: Math.floor(Date.now() / 1000),
      toleranceSeconds: 300,
    }).valid,
  ).toBe(true)
})

test('parent cancellation rejects an otherwise valid late observation and aborts the actual transport', async () => {
  const f = await fixture()
  const controller = new AbortController()
  let signal: AbortSignal | null | undefined
  const client = gateway(async (_input, init) => {
    signal = init?.signal
    controller.abort()
    return Response.json(f.observation)
  })
  expect(
    await rejection(() => client.refresh(f.request, { ...f.context, signal: controller.signal })),
  ).toBeInstanceOf(FinancialSourceUnavailableError)
  expect(signal?.aborted).toBe(true)
})

test('an already canceled parent starts no financial refresh network request', async () => {
  const f = await fixture()
  let calls = 0
  const controller = new AbortController()
  controller.abort()
  const client = gateway(async () => {
    calls++
    return Response.json(f.observation)
  })
  expect(
    await rejection(() => client.refresh(f.request, { ...f.context, signal: controller.signal })),
  ).toBeInstanceOf(FinancialSourceUnavailableError)
  expect(calls).toBe(0)
})

test('invalid request and divergent trusted owner are rejected before network I/O', async () => {
  const f = await fixture()
  const client = gateway(async () => {
    throw new Error('Invalid request reached the network')
  })
  for (const request of [f.request, { ...f.request, accountId: 'not-an-account' }]) {
    expect(
      await rejection(() => client.refresh(request, { expectedConsumerId: 'other-owner' })),
    ).toBeInstanceOf(FinancialSourceUnavailableError)
  }
})

test('response verification rejects altered body, equivocation and another contract even with a valid hash', async () => {
  const f = await fixture()
  const other = await captureFinancialSourceSnapshot(
    {
      ...f.observation.snapshot.facts,
      purchaseContract: { version: 1, id: randomUUID(), hash: 'b'.repeat(64) },
    },
    { sourceVersion: 2, capturedAt: now.toISOString() },
  )
  for (const observation of [
    {
      ...f.observation,
      snapshot: {
        ...f.observation.snapshot,
        facts: { ...f.observation.snapshot.facts, status: 'FAILED' },
      },
    },
    { ...f.observation, reference: { ...f.observation.reference, eventId: randomUUID() } },
    {
      ...f.observation,
      snapshot: other.snapshot,
      reference: {
        ...f.observation.reference,
        sourceVersion: 2,
        eventId: randomUUID(),
        snapshotHash: other.snapshotHash,
      },
    },
  ]) {
    expect(
      await rejection(() =>
        gateway(async () => Response.json(observation)).refresh(f.request, f.context),
      ),
    ).toBeInstanceOf(FinancialSourceUnavailableError)
  }
})

test('response keeps its original lease and cannot be renewed by the client clock', async () => {
  const f = await fixture()
  const reply = async () => Response.json(f.observation)
  expect(
    (await gateway(reply, () => new Date(now.getTime() + 14999)).refresh(f.request, f.context))
      .observedAt,
  ).toBe(now.toISOString())
  for (const offset of [15000, -1])
    expect(
      await rejection(() =>
        gateway(reply, () => new Date(now.getTime() + offset)).refresh(f.request, f.context),
      ),
    ).toBeInstanceOf(FinancialSourceUnavailableError)
})

test('unknown upstream errors and oversized streamed responses fail without exposing their body', async () => {
  const f = await fixture()
  const failures = [
    () => Response.json({ email: 'private@example.invalid' }, { status: 503 }),
    () => new Response('{'),
    () => new Response(new Uint8Array(2 * 1024 * 1024 + 4097)),
  ]
  for (const reply of failures) {
    const error = await rejection(() => gateway(async () => reply()).refresh(f.request, f.context))
    expect(error).toBeInstanceOf(FinancialSourceUnavailableError)
    expect(String(error)).not.toContain('private@example.invalid')
  }
})

test('non-cooperative fetch is bounded and a late response is actually retired', async () => {
  const f = await fixture()
  const pending = Promise.withResolvers<Response>()
  const retired = Promise.withResolvers<void>()
  const result = gateway(() => pending.promise, undefined, 20).refresh(f.request, f.context)
  expect(await rejection(() => result)).toBeInstanceOf(FinancialSourceUnavailableError)
  pending.resolve(
    new Response(
      new ReadableStream<Uint8Array>({
        cancel() {
          retired.resolve()
        },
      }),
    ),
  )
  await retired.promise
})

test('stalled body and stalled producer cancellation cannot exceed the deadline', async () => {
  const f = await fixture()
  let canceled = false
  const result = gateway(
    async () =>
      new Response(
        new ReadableStream<Uint8Array>({
          cancel() {
            canceled = true
            return new Promise<void>(() => {})
          },
        }),
      ),
    undefined,
    20,
  ).refresh(f.request, f.context)
  expect(await rejection(() => result)).toBeInstanceOf(FinancialSourceUnavailableError)
  expect(canceled).toBe(true)
})

test('configuration rejects URL credentials, redirects by path, insecure schemes and unbounded timeouts', () => {
  for (const gatewayUrl of [
    'https://user:secret@example.invalid',
    'https://example.invalid/path',
    'https://example.invalid?token=secret',
    'ftp://example.invalid',
  ])
    expect(() => new FinancialSourceRefreshGateway({ gatewayUrl, hmacSecret: secret })).toThrow()
  expect(
    () =>
      new FinancialSourceRefreshGateway({
        gatewayUrl: 'https://example.invalid',
        hmacSecret: secret,
        timeoutMs: 12001,
      }),
  ).toThrow()
})
