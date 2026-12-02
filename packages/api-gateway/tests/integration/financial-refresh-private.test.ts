import { expect, test } from 'bun:test'
import { PAYMENTS_SOURCE_CONSUMER_HEADER } from '@sistemazero/core/commerce'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { financialRecoveryRoute } from '../../src/infrastructure/config/financial-recovery-route'
import { financialRefreshRoute } from '../../src/infrastructure/config/financial-refresh-route'
import { fakeForwarder } from '../helpers'

test.each([
  financialRefreshRoute,
  financialRecoveryRoute,
])('only Members may access each private financial route; Gateway overwrites financial identity: %p', async (makeRoute) => {
  const owner = 'real-payments-consumer',
    token = 'controlled-funnel-token'
  const route = makeRoute({ funnelInternalToken: token, paymentsConsumerId: owner })
  const registered = config.routes.find((candidate) => candidate.id === route.id)
  expect(registered?.pathPattern).toBe(route.pathPattern)
  expect(registered?.auth).toEqual(route.auth)
  const secret = 'controlled-members-financial-refresh-secret'
  const path = route.pathPattern
  let forwards = 0
  const app = await createApplication(loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }), {
    rawConfig: {
      services: {
        funnel: {
          name: 'funnel',
          upstreamGroups: { default: [{ url: 'http://funnel.test.invalid' }] },
        },
      },
      routes: [route],
      consumers: [
        { id: 'members', hmacSecret: secret },
        { id: 'funnel', hmacSecret: secret },
        { id: 'other', hmacSecret: secret },
      ],
    },
    forwarder: fakeForwarder(async (upstream) => {
      forwards++
      expect(upstream.path).toBe(path.replace('/funnel/', '/api/'))
      expect(upstream.headers.get('x-internal-token')).toBe(token)
      expect(upstream.headers.get(PAYMENTS_SOURCE_CONSUMER_HEADER)).toBe(owner)
      return Response.json({ financialObservation: 'controlled-upstream-response' })
    }),
  })
  function call(consumer?: string, body = '{}', signedPath = path) {
    const timestamp = Math.floor(Date.now() / 1000)
    return app.handle(
      new Request(`http://gateway.test.invalid${path}`, {
        method: 'POST',
        body,
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.40',
          'x-internal-token': 'forged-token',
          [PAYMENTS_SOURCE_CONSUMER_HEADER]: 'forged-consumer',
          ...(consumer
            ? {
                'x-consumer-id': consumer,
                'x-signature': `t=${timestamp},v1=${signHmac(secret, canonicalHmacMessage({ method: 'POST', path: signedPath, body }), timestamp)}`,
              }
            : {}),
        },
      }),
    )
  }
  try {
    expect((await call()).status).toBe(401)
    expect((await call('other')).status).toBe(403)
    expect((await call('funnel')).status).toBe(403)
    expect((await call('members', '{}', '/payments')).status).toBe(401)
    expect((await call('members', 'x'.repeat(4097))).status).toBe(413)
    expect(forwards).toBe(0)
    expect((await call('members')).status).toBe(200)
    expect(forwards).toBe(1)
    // It does not expand the separate Payments route to Members.
    const payments = config.routes.find(
      (candidate) => candidate.id === 'payments-financial-source-observe',
    )
    expect(payments?.auth).toMatchObject({ strategies: ['hmac'], allowedConsumers: ['funnel'] })
  } finally {
    await app.stop()
  }
})
