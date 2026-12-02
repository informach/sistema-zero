import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  FinancialSourceRecoveryRequest,
  FinancialSourceRecoveryResult,
} from '@sistemazero/core/commerce'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { FinancialSourceUnavailableError } from '../../src/domain/entitlement/financial-source.errors'
import { FinancialSourceRecoveryGateway } from '../../src/infrastructure/gateways/financial-source-recovery.gateway'

const secret = 'controlled-members-original-recovery-secret'
const request: FinancialSourceRecoveryRequest = {
  reference: {
    version: 1,
    eventId: randomUUID(),
    source: { kind: 'payment', id: randomUUID() },
    consumerId: 'actual-money-owner',
    sourceVersion: 1,
    snapshotHash: 'a'.repeat(64),
  },
}
const result = {
  version: 1,
  status: 'buyer-required',
  reference: request.reference,
} satisfies FinancialSourceRecoveryResult
const context = { expectedConsumerId: 'actual-money-owner' }
const client = (
  fetchImpl: (url: string | URL, init?: RequestInit) => Promise<Response>,
  timeoutMs = 1000,
) =>
  new FinancialSourceRecoveryGateway({
    gatewayUrl: 'https://gateway.test.invalid',
    hmacSecret: secret,
    fetchImpl,
    timeoutMs,
  })
async function rejection(run: () => Promise<unknown>) {
  try {
    await run()
  } catch (error) {
    return error
  }
  throw new Error('Expected original recovery failure')
}

test('Members signs the original lookup under its own identity without choosing a buyer or sending an internal token', async () => {
  const gateway = client(async (url, init) => {
    const headers = new Headers(init?.headers),
      body = String(init?.body),
      path = new URL(url).pathname
    expect(path).toBe('/funnel/internal/financial-source-recovery')
    expect(JSON.parse(body)).toEqual(request)
    expect(headers.get('x-consumer-id')).toBe('members')
    expect(headers.has('x-internal-token')).toBe(false)
    expect(headers.has('x-payments-source-consumer-id')).toBe(false)
    expect(
      verifyHmacSignature({
        secret,
        body: canonicalHmacMessage({ method: 'POST', path, body }),
        signatureHeader: headers.get('x-signature') ?? '',
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid,
    ).toBe(true)
    expect(init?.cache).toBe('no-store')
    expect(init?.redirect).toBe('error')
    return Response.json(result)
  })
  expect(await gateway.recover(request, context)).toEqual(result)
})

test.each([
  { ...result, accountId: randomUUID() },
  { ...result, version: 2 },
  { ...result, reference: { ...request.reference, consumerId: 'another-owner' } },
  { ...result, reference: { ...request.reference, source: { kind: 'payment', id: randomUUID() } } },
  { ...result, reference: { ...request.reference, eventId: randomUUID() } },
])('strict response verification prevents retargeting and invented original fields: %p', async (body) => {
  expect(
    await rejection(() => client(async () => Response.json(body)).recover(request, context)),
  ).toBeInstanceOf(FinancialSourceUnavailableError)
})

test('already aborted and wrong-consumer requests never start transport', async () => {
  let calls = 0
  const gateway = client(async () => {
      calls++
      return Response.json(result)
    }),
    controller = new AbortController()
  controller.abort()
  expect(
    await rejection(() => gateway.recover(request, { ...context, signal: controller.signal })),
  ).toBeInstanceOf(FinancialSourceUnavailableError)
  expect(
    await rejection(() => gateway.recover(request, { expectedConsumerId: 'different-owner' })),
  ).toBeInstanceOf(FinancialSourceUnavailableError)
  expect(calls).toBe(0)
})

test('late success after cancellation cannot return a recovered contract', async () => {
  const controller = new AbortController()
  const gateway = client(async () => {
    controller.abort()
    return Response.json(result)
  })
  expect(
    await rejection(() => gateway.recover(request, { ...context, signal: controller.signal })),
  ).toBeInstanceOf(FinancialSourceUnavailableError)
})

test('the response is bounded in bytes even with a false content-length', async () => {
  let canceled = false
  const gateway = client(
    async () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array(80 * 1024))
          },
          cancel() {
            canceled = true
          },
        }),
        { headers: { 'content-length': '2' } },
      ),
  )
  expect(await rejection(() => gateway.recover(request, context))).toBeInstanceOf(
    FinancialSourceUnavailableError,
  )
  expect(canceled).toBe(true)
})

test('unavailable upstream details never become a response or money permission', async () => {
  expect(
    await rejection(() =>
      client(async () => Response.json({ secret: 'do-not-expose' }, { status: 503 })).recover(
        request,
        context,
      ),
    ),
  ).toBeInstanceOf(FinancialSourceUnavailableError)
})
