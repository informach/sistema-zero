import { expect, test } from 'bun:test'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { fakeForwarder } from '../helpers'

test('contrato privado exige HMAC do funil e o preview público continua separado', async () => {
  const routes = config.routes.filter((route) =>
    ['catalog-purchase-quote', 'catalog-offer-quote'].includes(route.id),
  )
  const secret = 'test-only-private-purchase-quote-secret',
    seen: string[] = []
  const app = await createApplication(loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }), {
    rawConfig: {
      services: {
        catalog: {
          name: 'catalog',
          upstreamGroups: { default: [{ url: 'http://catalog.test.invalid', id: 'test' }] },
        },
      },
      routes,
      consumers: [
        { id: 'funnel', hmacSecret: secret },
        { id: 'other-service', hmacSecret: secret },
      ],
    },
    // This fixture proves the real gateway auth/routing boundary, not a successful purchase.
    forwarder: fakeForwarder((request) => {
      seen.push(request.path)
      return Response.json({ forwarded: true })
    }),
  })
  const path = '/catalog/internal/offers/studio/purchase-quote'
  const call = (consumer?: string, body = '{}', signPath = path) => {
    const at = Math.floor(Date.now() / 1000),
      signature = signHmac(
        secret,
        canonicalHmacMessage({ method: 'POST', path: signPath, body }),
        at,
      )
    return app.handle(
      new Request(`http://gateway.test.invalid${path}`, {
        method: 'POST',
        body,
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.40',
          'x-internal-token': 'forged-browser-token',
          ...(consumer
            ? { 'x-consumer-id': consumer, 'x-signature': `t=${at},v1=${signature}` }
            : {}),
        },
      }),
    )
  }
  try {
    expect(routes).toHaveLength(2)
    expect((await call()).status).toBe(401)
    expect((await call('other-service')).status).toBe(403)
    expect((await call('funnel', '{}', '/catalog/offers/studio/quote')).status).toBe(401)
    expect(seen).toHaveLength(0)
    expect((await call('funnel')).status).toBe(200)
    expect(seen).toEqual([path])
    const preview = await app.handle(
      new Request('http://gateway.test.invalid/catalog/offers/studio/quote', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.41' },
        body: '{}',
      }),
    )
    expect(preview.status).toBe(200)
    expect(seen.at(-1)).toBe('/catalog/offers/studio/quote')
  } finally {
    await app.stop()
  }
})
