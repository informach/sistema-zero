import { expect, test } from 'bun:test'
import { GUARDED_PROFILE_DISCOVERY_PATH } from '@sistemazero/core/family-identity/guarded-profile-discovery'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { fakeForwarder } from '../helpers'

test('profile discovery requires Members HMAC and never forwards caller identity', async () => {
  const route = config.routes.find((item) => item.id === 'auth-guarded-profile-discovery')!
  expect(route.pathPattern).toBe(GUARDED_PROFILE_DISCOVERY_PATH)
  expect(route.methods).toEqual(['POST'])
  expect(route.maxBodyBytes).toBe(4096)
  const keys = { members: 'synthetic-members-discovery-key', 'member-shell': 'synthetic-shell-key' }
  const seen: Array<{ consumer: string | null; user: string | null; bearer: string | null }> = []
  const app = await createApplication(loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }), {
    rawConfig: {
      services: config.services,
      routes: [route],
      consumers: Object.entries(keys).map(([id, hmacSecret]) => ({
        id,
        hmacSecret,
        allowedCidrs: ['203.0.113.0/24'],
      })),
    },
    forwarder: fakeForwarder((request) => {
      seen.push({
        consumer: request.headers.get('x-consumer-id'),
        user: request.headers.get('x-auth-user-id'),
        bearer: request.headers.get('authorization'),
      })
      return new Response(null, { status: 204 })
    }),
  })
  try {
    const call = (consumer?: keyof typeof keys) => {
      const body = '{}',
        timestamp = Math.floor(Date.now() / 1000)
      return app.handle(
        new Request(`http://gateway.test${route.pathPattern}`, {
          method: 'POST',
          body,
          headers: {
            'content-type': 'application/json',
            'x-forwarded-for': '203.0.113.40',
            'x-auth-user-id': 'forged-user',
            authorization: 'Bearer forged-token',
            ...(consumer
              ? {
                  'x-consumer-id': consumer,
                  'x-signature': `t=${timestamp},v1=${signHmac(keys[consumer], canonicalHmacMessage({ method: 'POST', path: route.pathPattern, body }), timestamp)}`,
                }
              : {}),
          },
        }),
      )
    }
    expect((await call()).status).toBe(401)
    expect((await call('member-shell')).status).toBe(403)
    expect(seen).toHaveLength(0)
    expect((await call('members')).status).toBe(204)
    expect(seen).toEqual([{ consumer: 'members', user: null, bearer: null }])
  } finally {
    await app.stop()
  }
})

test('discovery rate limit belongs to the parent, rather than the shared service', async () => {
  const route = config.routes.find((item) => item.id === 'auth-guarded-profile-discovery')!
  const secret = 'synthetic-discovery-rate-key'
  const app = await createApplication(loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }), {
    rawConfig: {
      services: config.services,
      routes: [{ ...route, rateLimit: { ...route.rateLimit, max: 1 } }],
      consumers: [{ id: 'members', hmacSecret: secret, allowedCidrs: ['203.0.113.0/24'] }],
    },
    forwarder: fakeForwarder(() => new Response(null, { status: 204 })),
  })
  try {
    const call = (userId: string) => {
      const body = JSON.stringify({ identity: { actor: { userId } } }),
        timestamp = Math.floor(Date.now() / 1000)
      const signature = signHmac(
        secret,
        canonicalHmacMessage({ method: 'POST', path: route.pathPattern, body }),
        timestamp,
      )
      return app.handle(
        new Request(`http://gateway.test${route.pathPattern}`, {
          method: 'POST',
          body,
          headers: {
            'content-type': 'application/json',
            'x-forwarded-for': '203.0.113.40',
            'x-consumer-id': 'members',
            'x-signature': `t=${timestamp},v1=${signature}`,
          },
        }),
      )
    }
    expect((await call('parent-a')).status).toBe(204)
    expect((await call('parent-a')).status).toBe(429)
    expect((await call('parent-b')).status).toBe(204)
  } finally {
    await app.stop()
  }
})
