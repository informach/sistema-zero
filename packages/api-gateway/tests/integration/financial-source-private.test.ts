import { expect, test } from 'bun:test'
import { PAYMENTS_SOURCE_CONSUMER_HEADER } from '@sistemazero/core/commerce'
import { canonicalHmacMessage, signHmac, verifyHmacSignature } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { fakeForwarder } from '../helpers'

test.each([
  'payments-financial-source-observe',
  'payments-financial-source-current',
])('financial source read %s accepts only Funnel HMAC and resigns as the actual Payments owner', async (routeId) => {
  const route = config.routes.find((candidate) => candidate.id === routeId)
  if (!route) throw new Error('Private financial read route missing')
  const path = route.pathPattern,
    secret = 'local-funnel-financial-source-secret',
    owner = 'actual-payments-owner-not-funnel',
    upstreamSecret = 'local-payments-owner-source-secret',
    token = 'local-source-internal-token'
  let forwards = 0
  const app = await createApplication(
    loadEnv({
      TRUST_PROXY: 'true',
      TRUSTED_PROXY_HOPS: '1',
      GATEWAY_CONSUMER_ID: owner,
      GATEWAY_HMAC_SECRET: upstreamSecret,
    }),
    {
      rawConfig: {
        services: {
          payments: {
            name: 'payments',
            upstreamGroups: { default: [{ id: 'test', url: 'http://payments.test.invalid' }] },
          },
        },
        routes: [
          {
            ...route,
            transforms: [
              { type: 'header-inject', options: { headers: { 'x-internal-token': token } } },
            ],
          },
        ],
        consumers: [
          { id: 'funnel', hmacSecret: secret },
          { id: 'other', hmacSecret: secret },
        ],
      },
      forwarder: fakeForwarder(async (upstream) => {
        forwards++
        const body = await new Response(upstream.body).text()
        expect(upstream.headers.get('x-consumer-id')).toBe(owner)
        expect(upstream.headers.get('x-internal-token')).toBe(token)
        expect(upstream.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER)).toBeNull()
        expect(
          verifyHmacSignature({
            secret: upstreamSecret,
            body: canonicalHmacMessage({ method: 'POST', path, body }),
            signatureHeader: upstream.headers.get('x-signature') ?? undefined,
            nowSeconds: Math.floor(Date.now() / 1000),
            toleranceSeconds: 300,
          }).valid,
        ).toBe(true)
        return Response.json(
          { forwarded: true, consumerId: 'forged-body-owner' },
          { headers: { [PAYMENTS_SOURCE_CONSUMER_HEADER]: owner } },
        )
      }),
    },
  )
  const call = (consumerId?: string, signedPath = path, body = '{}') => {
    const at = Math.floor(Date.now() / 1000)
    return app.handle(
      new Request(`http://gateway.test.invalid${path}`, {
        method: 'POST',
        body,
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.40',
          'x-internal-token': 'forged-token',
          [PAYMENTS_SOURCE_CONSUMER_HEADER]: 'forged-request-owner',
          ...(consumerId
            ? {
                'x-consumer-id': consumerId,
                'x-signature': `t=${at},v1=${signHmac(secret, canonicalHmacMessage({ method: 'POST', path: signedPath, body }), at)}`,
              }
            : {}),
        },
      }),
    )
  }
  try {
    expect((await call()).status).toBe(401)
    expect((await call('other')).status).toBe(403)
    expect((await call('funnel', '/payments')).status).toBe(401)
    expect((await call('funnel', path, 'x'.repeat(4097))).status).toBe(413)
    expect((await call('funnel', path, JSON.stringify({ text: 'é'.repeat(2048) }))).status).toBe(
      413,
    )
    let canceled = false,
      pulls = 0
    const bounded = await app.handle(
      new Request(`http://gateway.test.invalid${path}`, {
        method: 'POST',
        headers: {
          'x-consumer-id': 'funnel',
          'x-signature': 'intentionally-invalid',
          'x-forwarded-for': '203.0.113.40',
        },
        body: new ReadableStream<Uint8Array>({
          pull(controller) {
            pulls++
            controller.enqueue(new Uint8Array(2048))
          },
          cancel() {
            canceled = true
          },
        }),
      }),
    )
    expect(bounded.status).toBe(413)
    expect(canceled).toBe(true)
    expect(pulls).toBeLessThanOrEqual(4)
    expect(forwards).toBe(0)
    const response = await call('funnel')
    expect(response.status).toBe(200)
    expect(response.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER)).toBe(owner)
    expect(forwards).toBe(1)
    expect((await call('funnel', path, JSON.stringify({ text: 'Ação 🧡' }))).status).toBe(200)
    expect((await call('funnel', path, 'x'.repeat(4096))).status).toBe(200)
    expect(forwards).toBe(3)
  } finally {
    await app.stop()
  }
})
