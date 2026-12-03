import { expect, test } from 'bun:test'
import {
  FINANCIAL_PURCHASE_GRANT_MAX_BYTES,
  FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS,
  FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES,
  FINANCIAL_SOURCE_NOTIFICATION_TIMEOUT_MS,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { canonicalHmacMessage, signHmac, verifyHmacSignature } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import {
  financialGrantRoute,
  financialNotificationRoute,
} from '../../src/infrastructure/config/financial-grant-route'
import { fakeForwarder } from '../helpers'

test.each([
  {
    build: financialGrantRoute,
    bytes: FINANCIAL_PURCHASE_GRANT_MAX_BYTES,
    timeout: FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS,
  },
  {
    build: financialNotificationRoute,
    bytes: FINANCIAL_SOURCE_NOTIFICATION_MAX_BYTES,
    timeout: FINANCIAL_SOURCE_NOTIFICATION_TIMEOUT_MS,
  },
])('financial ingress accepts only Funnel and attests the actual financial owner before resigning exact bytes: %j', async ({
  build,
  bytes,
  timeout,
}) => {
  const owner = 'actual-payments-owner',
    secret = 'controlled-funnel-grant-secret',
    upstreamSecret = 'controlled-upstream-grant-secret',
    token = 'controlled-members-internal-token',
    route = build({ membersInternalToken: token, paymentsConsumerId: owner }),
    path = route.pathPattern,
    deliveryId = `grant:${crypto.randomUUID()}:${crypto.randomUUID()}`
  const registered = config.routes.find((candidate) => candidate.id === route.id)
  expect(registered?.auth).toEqual(route.auth)
  expect(registered?.maxBodyBytes).toBe(bytes)
  expect(registered?.timeoutMs).toBe(timeout)
  let forwards = 0,
    expectedBody = '{}'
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
          members: {
            name: 'members',
            upstreamGroups: { default: [{ url: 'http://members.test.invalid' }] },
          },
        },
        routes: [route],
        consumers: ['funnel', 'members', 'referrals', 'institutions', 'other'].map((id) => ({
          id,
          hmacSecret: secret,
        })),
      },
      forwarder: fakeForwarder(async (upstream) => {
        forwards++
        const body = await new Response(upstream.body).text()
        expect(body).toBe(expectedBody)
        expect(upstream.headers.get('x-internal-token')).toBe(token)
        expect(upstream.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER)).toBe(owner)
        expect(upstream.headers.get('x-consumer-id')).toBe(owner)
        expect(upstream.headers.get('x-delivery-id')).toBe(deliveryId)
        expect(
          verifyHmacSignature({
            secret: upstreamSecret,
            body: canonicalHmacMessage({ method: 'POST', path, body, deliveryId }),
            signatureHeader: upstream.headers.get('x-signature') ?? undefined,
            nowSeconds: Math.floor(Date.now() / 1000),
            toleranceSeconds: 300,
          }).valid,
        ).toBe(true)
        return Response.json({ ok: true })
      }),
    },
  )
  function call(consumer?: string, body = expectedBody, signedPath = path, sentId = deliveryId) {
    const timestamp = Math.floor(Date.now() / 1000)
    return app.handle(
      new Request(`http://gateway.test.invalid${path}`, {
        method: 'POST',
        body,
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.40',
          'x-internal-token': 'forged-token',
          [PAYMENTS_SOURCE_CONSUMER_HEADER]: 'forged-owner',
          'x-delivery-id': sentId,
          ...(consumer
            ? {
                'x-consumer-id': consumer,
                'x-signature': `t=${timestamp},v1=${signHmac(secret, canonicalHmacMessage({ method: 'POST', path: signedPath, body, deliveryId }), timestamp)}`,
              }
            : {}),
        },
      }),
    )
  }
  try {
    expect((await call()).status).toBe(401)
    for (const consumer of ['members', 'referrals', 'institutions', 'other'])
      expect((await call(consumer)).status).toBe(403)
    expect((await call('funnel', '{}', '/members/webhooks/grant-manual')).status).toBe(401)
    expect((await call('funnel', '{}', path, 'changed-delivery-id')).status).toBe(401)
    expect((await call('funnel', 'x'.repeat(bytes + 1))).status).toBe(413)
    expect((await call('funnel', 'é'.repeat(bytes / 2 + 1))).status).toBe(413)
    expect(forwards).toBe(0)
    expectedBody = JSON.stringify({ message: 'Ação 🧡', financialPurchase: { version: 1 } })
    expect((await call('funnel')).status).toBe(200)
    expectedBody = `${' '.repeat(bytes - 2)}{}`
    expect((await call('funnel')).status).toBe(200)
    expect(forwards).toBe(2)
    expect(
      config.routes.find((candidate) => candidate.id === 'members-webhook-grant-manual')?.auth,
    ).toMatchObject({ allowedConsumers: ['referrals', 'institutions'] })
  } finally {
    await app.stop()
  }
})
