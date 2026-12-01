import { describe, expect, test } from 'bun:test'
import {
  FINANCIAL_SOURCE_MAX_BYTES,
  type FinancialSourceReference,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { InvalidAuthorityResponseError, readBoundedJsonResponse } from '@sistemazero/core/http'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { createGatewayClient } from '../../src/lib/gateway-client'

const secret = 'financial-source-transport-boundary'
const reference: FinancialSourceReference = {
  version: 1,
  eventId: '10000000-0000-4000-8000-000000000001',
  source: { kind: 'payment', id: '20000000-0000-4000-8000-000000000002' },
  consumerId: 'payments-gateway-owner',
  sourceVersion: 2,
  snapshotHash: 'a'.repeat(64),
}
function client(reply: (request: Request) => Promise<Response> | Response, timeoutMs = 1000) {
  const fetchImpl: typeof fetch = Object.assign(
    async (input: string | URL | Request, init?: RequestInit) => reply(new Request(input, init)),
    { preconnect: () => {} },
  )
  return createGatewayClient({
    baseUrl: 'https://gateway.example',
    consumerId: 'funnel-edge-identity',
    hmacSecret: secret,
    timeoutMs,
    fetchImpl,
  })
}
async function rejection(run: () => Promise<unknown>) {
  try {
    await run()
  } catch (error) {
    return error
  }
  throw new Error('Expected rejection')
}

describe('financial authority HTTP transport', () => {
  test('current lookup keeps its authenticated response peer separate from body-selected identity', async () => {
    const gateway = client(() =>
      Response.json(
        { consumerId: 'forged-body-owner' },
        { headers: { [PAYMENTS_SOURCE_CONSUMER_HEADER]: 'actual-payments-peer' } },
      ),
    )
    const result = await gateway.readCurrentFinancialSource({ source: reference.source })
    expect(result.status).toBe(200)
    expect(result.financialConsumerId).toBe('actual-payments-peer')
    expect(result.body).toEqual({ consumerId: 'forged-body-owner' })
    const missing = await client(() =>
      Response.json({ consumerId: 'forged-body-owner' }),
    ).readCurrentFinancialSource({ source: reference.source })
    expect(missing).not.toHaveProperty('financialConsumerId')
    const ordinary = await gateway.getPayment(reference.source.id)
    expect(ordinary).not.toHaveProperty('financialConsumerId')
  })
  test('invalid response peer context cancels its body without waiting for a cooperative cancellation', async () => {
    for (const peer of ['', 'a'.repeat(1025)]) {
      let canceled = false
      const result = await client(
        () =>
          new Response(
            new ReadableStream<Uint8Array>({
              cancel() {
                canceled = true
                return new Promise<void>(() => {})
              },
            }),
            { headers: { [PAYMENTS_SOURCE_CONSUMER_HEADER]: peer } },
          ),
        50,
      ).readCurrentFinancialSource({ source: reference.source })
      expect(result.status).toBe(502)
      expect(result).not.toHaveProperty('financialConsumerId')
      expect(canceled).toBe(true)
    }
  })
  test('current lookup signs only the actual source with its own edge identity and rejects body-selected owners', async () => {
    let captured: Request | undefined
    let calls = 0
    const gateway = client((request) => {
      calls++
      captured = request
      return Response.json({ controlled: 'transport only' })
    })
    expect((await gateway.readCurrentFinancialSource({ source: reference.source })).status).toBe(
      200,
    )
    if (!captured) throw new Error('Missing request')
    const body = await captured.text()
    expect(JSON.parse(body)).toEqual({ source: reference.source })
    expect(captured.url).toBe(
      'https://gateway.example/payments/internal/entitlement-sources/current',
    )
    expect(captured.headers.get('x-consumer-id')).toBe('funnel-edge-identity')
    expect(
      verifyHmacSignature({
        secret,
        body: canonicalHmacMessage({ method: 'POST', path: new URL(captured.url).pathname, body }),
        signatureHeader: captured.headers.get('x-signature') ?? '',
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid,
    ).toBe(true)
    expect(
      (await gateway.readCurrentFinancialSource({ source: { ...reference.source, id: 'invalid' } }))
        .status,
    ).toBe(400)
    const forgedOwner = { source: reference.source, consumerId: 'forged-owner' }
    expect((await gateway.readCurrentFinancialSource(forgedOwner)).status).toBe(400)
    expect(calls).toBe(1)
  })

  test('current lookup enforces the same body budget, deadline and parent cancellation', async () => {
    const controller = new AbortController()
    controller.abort()
    let started = false
    expect(
      (
        await client(() => {
          started = true
          return Response.json({})
        }).readCurrentFinancialSource({ source: reference.source }, { signal: controller.signal })
      ).status,
    ).toBe(502)
    expect(started).toBe(false)
    let canceled = false
    const stalled = await client(
      () =>
        new Response(
          new ReadableStream<Uint8Array>({
            cancel() {
              canceled = true
              return new Promise<void>(() => {})
            },
          }),
        ),
      20,
    ).readCurrentFinancialSource({ source: reference.source })
    expect(stalled.status).toBe(504)
    expect(canceled).toBe(true)
    expect(
      (
        await client(
          () => new Response(new Uint8Array(FINANCIAL_SOURCE_MAX_BYTES + 4097)),
        ).readCurrentFinancialSource({ source: reference.source })
      ).status,
    ).toBe(502)
  })

  test('financial authority reads never follow redirects to a different receiver', async () => {
    let forwarded = 0
    const receiver = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch() {
        forwarded++
        return Response.json({})
      },
    })
    const gatewayNode = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch() {
        return Response.redirect(new URL('/unexpected', receiver.url), 307)
      },
    })
    try {
      const gateway = createGatewayClient({
        baseUrl: gatewayNode.url.origin,
        consumerId: 'funnel',
        hmacSecret: secret,
        timeoutMs: 1000,
      })
      expect((await gateway.readCurrentFinancialSource({ source: reference.source })).status).toBe(
        502,
      )
      expect((await gateway.observeFinancialSource(reference)).status).toBe(502)
      expect(forwarded).toBe(0)
    } finally {
      await gatewayNode.stop(true)
      await receiver.stop(true)
    }
  })

  test('a canceled parent retires non-cooperative fetch without waiting for the local timeout', async () => {
    const pending = Promise.withResolvers<Response>()
    const entered = Promise.withResolvers<void>()
    const retired = Promise.withResolvers<void>()
    const controller = new AbortController()
    let upstream: AbortSignal | undefined
    const gateway = client((request) => {
      upstream = request.signal
      entered.resolve()
      return pending.promise
    })
    const operation = gateway.observeFinancialSource(reference, { signal: controller.signal })
    await entered.promise
    controller.abort(new DOMException('caller canceled', 'AbortError'))
    // Observe the requested cancellation before resolving a transport that ignores it.
    expect(upstream?.aborted).toBe(true)
    const result = await operation
    expect(result.status).toBe(502)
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

  test('an already canceled financial read does not start the network', async () => {
    let calls = 0
    const gateway = client(() => {
      calls++
      return Response.json({})
    })
    const controller = new AbortController()
    controller.abort()
    expect(
      (await gateway.observeFinancialSource(reference, { signal: controller.signal })).status,
    ).toBe(502)
    expect(calls).toBe(0)
  })

  test('signs the existing route with its own edge identity, never the referenced consumer', async () => {
    let captured: Request | undefined
    const gateway = client((request) => {
      captured = request
      return Response.json({ observation: 'transport-does-not-claim-authority' })
    })
    const result = await gateway.observeFinancialSource(reference)
    expect(result.status).toBe(200)
    if (!captured) throw new Error('Missing request')
    const rawBody = await captured.text()
    expect(JSON.parse(rawBody)).toEqual(reference)
    expect(captured.headers.get('x-consumer-id')).toBe('funnel-edge-identity')
    expect(captured.headers.has('x-payments-source-consumer-id')).toBe(false)
    expect(captured.headers.has('idempotency-key')).toBe(false)
    expect(captured.url).toBe(
      'https://gateway.example/payments/internal/entitlement-sources/observe',
    )
    expect(
      verifyHmacSignature({
        secret,
        body: canonicalHmacMessage({
          method: 'POST',
          path: new URL(captured.url).pathname,
          body: rawBody,
        }),
        signatureHeader: captured.headers.get('x-signature') ?? '',
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 300,
      }).valid,
    ).toBe(true)
  })

  test('rejects invalid or oversized UTF-8 references before network I/O', async () => {
    const gateway = client(() => {
      throw new Error('Invalid reference reached the network')
    })
    expect((await gateway.observeFinancialSource({ ...reference, sourceVersion: 0 })).status).toBe(
      400,
    )
    expect(
      (await gateway.observeFinancialSource({ ...reference, consumerId: '\u0000'.repeat(1024) }))
        .status,
    ).toBe(400)
  })

  test('preserves explicit upstream failures and maps broken JSON to a closed response', async () => {
    const unavailable = await client(() =>
      Response.json({ code: 'FINANCIAL_SOURCE_UNAVAILABLE' }, { status: 503 }),
    ).observeFinancialSource(reference)
    expect(unavailable.status).toBe(503)
    const invalid = await client(() => new Response('{')).observeFinancialSource(reference)
    expect(invalid).toMatchObject({
      status: 502,
      body: { error: { code: 'FINANCIAL_SOURCE_INVALID_RESPONSE' } },
    })
  })

  test('rejects a declared oversize before reading and cancels the response', async () => {
    let canceled = false
    const response = new Response(
      new ReadableStream<Uint8Array>({
        cancel() {
          canceled = true
        },
      }),
      { headers: { 'content-length': String(FINANCIAL_SOURCE_MAX_BYTES + 4097) } },
    )
    const result = await client(() => response).observeFinancialSource(reference)
    expect(result.status).toBe(502)
    expect(canceled).toBe(true)
  })

  test('enforces actual streamed bytes even with a false small content-length', async () => {
    let canceled = false
    const result = await client(
      () =>
        new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(new Uint8Array(FINANCIAL_SOURCE_MAX_BYTES + 4097))
            },
            cancel() {
              canceled = true
            },
          }),
          { headers: { 'content-length': '2' } },
        ),
    ).observeFinancialSource(reference)
    expect(result).toMatchObject({
      status: 502,
      body: { error: { code: 'FINANCIAL_SOURCE_INVALID_RESPONSE' } },
    })
    expect(canceled).toBe(true)
  })

  test('the deadline includes a stalled response body and does not await stalled cancellation', async () => {
    let canceled = false
    const result = await client(
      () =>
        new Response(
          new ReadableStream<Uint8Array>({
            cancel() {
              canceled = true
              return new Promise<void>(() => {})
            },
          }),
        ),
      20,
    ).observeFinancialSource(reference)
    expect(result).toMatchObject({
      status: 504,
      body: { error: { code: 'GATEWAY_TIMEOUT' } },
    })
    expect(canceled).toBe(true)
  })

  test('decodes split multibyte UTF-8 at exactly the byte budget', async () => {
    const bytes = new TextEncoder().encode('{"text":"ação 🧩"}')
    const response = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          for (const byte of bytes) controller.enqueue(new Uint8Array([byte]))
          controller.close()
        },
      }),
    )
    expect(
      await readBoundedJsonResponse(response, bytes.length, new AbortController().signal),
    ).toEqual({
      text: 'ação 🧩',
    })
  })

  test('rejects malformed UTF-8 instead of repairing a changed authority body', async () => {
    const response = new Response(new Uint8Array([123, 34, 120, 34, 58, 34, 255, 34, 125]))
    expect(
      await rejection(() => readBoundedJsonResponse(response, 100, new AbortController().signal)),
    ).toBeInstanceOf(InvalidAuthorityResponseError)
  })

  test('accepts an already aborted signal without touching a body', async () => {
    const controller = new AbortController()
    const reason = new DOMException('deadline', 'TimeoutError')
    controller.abort(reason)
    expect(
      await rejection(() => readBoundedJsonResponse(new Response('{}'), 100, controller.signal)),
    ).toBe(reason)
  })
})
