import { expect, test } from 'bun:test'
import { PAYMENTS_SOURCE_CONSUMER_HEADER } from '@sistemazero/core/commerce'
import { signHmac } from '@sistemazero/core/security'
import config from '../../../api-gateway/gateway.config'
import { createApplication } from '../../../api-gateway/src/composition-root'
import { loadEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { fakeForwarder } from '../../../api-gateway/tests/helpers'
import { handleGatewayPaymentWebhook } from '../../src/server/webhook'
import { createFakeRepo } from '../fakes/fake-db'

test('verified payment webhook attests the upstream owner, strips spoofing, and reaches Funnel recovery', async () => {
  const route = config.routes.find((candidate) => candidate.id === 'webhooks-payments')
  if (!route) throw new Error('Real webhook route missing')
  const verify = route.transforms?.find(
    (transform) => typeof transform !== 'string' && transform.type === 'verify-webhook',
  )
  if (!verify || typeof verify === 'string')
    throw new Error('Real webhook signature verifier missing')
  expect(verify.options).toMatchObject({ consumerIdEnvVar: 'GATEWAY_CONSUMER_ID' })
  const secretKey = 'MP_TEST_PAYMENTS_WEBHOOK_SECRET',
    ownerKey = 'MP_TEST_PAYMENTS_WEBHOOK_OWNER'
  const previousSecret = process.env[secretKey],
    previousOwner = process.env[ownerKey]
  const secret = 'local-financial-owner-webhook-secret',
    owner = 'actual-upstream-owner-not-funnel',
    token = 'local-funnel-ingress-token'
  process.env[secretKey] = secret
  process.env[ownerKey] = owner
  const fake = createFakeRepo(),
    seenOwners: (string | null)[] = []
  let reads = 0
  fake.repo.acceptedPurchase = async () => {
    reads++
    return null
  }
  const app = await createApplication(loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }), {
    rawConfig: {
      services: {
        funnel: {
          name: 'funnel',
          upstreamGroups: { default: [{ url: 'http://funnel.test.invalid', id: 'test' }] },
        },
      },
      consumers: [],
      routes: [
        {
          ...route,
          transforms: route.transforms?.map((transform) => {
            if (typeof transform === 'string') return transform
            if (transform.type === 'verify-webhook')
              return {
                ...transform,
                options: {
                  ...transform.options,
                  secretEnvVar: secretKey,
                  consumerIdEnvVar: ownerKey,
                },
              }
            if (transform.type === 'header-inject')
              return { ...transform, options: { headers: { 'x-internal-token': token } } }
            return transform
          }),
        },
      ],
    },
    forwarder: fakeForwarder(async (upstream) => {
      seenOwners.push(upstream.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER))
      return handleGatewayPaymentWebhook(
        new Request(`http://funnel.test.invalid${upstream.path}`, {
          method: upstream.method,
          headers: upstream.headers,
          body: upstream.body,
        }),
        { repo: fake.repo, internalToken: token, fulfill: async () => {} },
      )
    }),
  })
  const call = (consumerId: string, valid = true) => {
    const body = JSON.stringify({
      event: 'payment.paid',
      data: {
        paymentId: crypto.randomUUID(),
        consumerId,
        paidAt: '2026-11-30T10:00:00.000Z',
        purchaseContract: { version: 1, id: crypto.randomUUID(), hash: 'a'.repeat(64) },
      },
    })
    const at = Math.floor(Date.now() / 1000)
    return app.handle(
      new Request('http://gateway.test.invalid/webhooks/payments', {
        method: 'POST',
        body,
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.40',
          'x-signature': `t=${at},v1=${signHmac(secret, valid ? body : '{}', at)}`,
          [PAYMENTS_SOURCE_CONSUMER_HEADER]: consumerId,
          'x-internal-token': token,
        },
      }),
    )
  }
  try {
    expect((await call(owner, false)).status).toBe(401)
    expect(seenOwners).toEqual([])
    expect(reads).toBe(0)
    expect((await call('forged-owner')).status).toBe(403)
    expect(seenOwners).toEqual([owner])
    expect(reads).toBe(0)
    // Missing contract retries with 502, proving owner validation reached the
    // real recovery reader. This fixture does not simulate a successful grant.
    expect((await call(owner)).status).toBe(502)
    expect(reads).toBe(1)
    const direct = await handleGatewayPaymentWebhook(
      new Request('http://funnel.test.invalid/api/webhooks/payments', {
        method: 'POST',
        headers: { [PAYMENTS_SOURCE_CONSUMER_HEADER]: owner },
        body: '{}',
      }),
      { repo: fake.repo, internalToken: token, fulfill: async () => {} },
    )
    expect(direct.status).toBe(401)
  } finally {
    await app.stop()
    if (previousSecret === undefined) delete process.env[secretKey]
    else process.env[secretKey] = previousSecret
    if (previousOwner === undefined) delete process.env[ownerKey]
    else process.env[ownerKey] = previousOwner
  }
})
