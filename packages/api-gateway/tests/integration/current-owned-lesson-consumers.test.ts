import { expect, test } from 'bun:test'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { fakeForwarder } from '../helpers'

const operationIds = config.routes
  .filter((r) => r.id.startsWith('members-current-owned-lesson-'))
  .map((r) => r.id)

test('adult lesson draft operations accept only member-shell HMAC and discard caller identity', async () => {
  const keys = {
    members: 'members-synthetic-demo-private-key',
    'member-shell': 'shell-synthetic-demo-private-key',
    other: 'other-synthetic-demo-private-key',
  }
  const selected = config.routes.filter((route) => operationIds.includes(route.id))
  expect(selected).toHaveLength(8)
  const seen: Array<{ consumer: string | null; actor: string | null; bearer: string | null }> = []
  const app = await createApplication(loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }), {
    rawConfig: {
      services: config.services,
      routes: selected,
      consumers: Object.entries(keys).map(([id, hmacSecret]) => ({
        id,
        hmacSecret,
        allowedCidrs: ['203.0.113.0/24'],
      })),
    },
    forwarder: fakeForwarder((request) => {
      seen.push({
        consumer: request.headers.get('x-consumer-id'),
        actor: request.headers.get('x-auth-user-id'),
        bearer: request.headers.get('authorization'),
      })
      return new Response(null, { status: 204 })
    }),
  })
  try {
    for (const route of selected) {
      expect(route.methods).toEqual(['POST'])
      expect(route.maxBodyBytes).toBeGreaterThan(0)
      const owner = route.service === 'members' ? 'member-shell' : 'members'
      const body = '{}'
      const call = (consumer?: keyof typeof keys) => {
        const timestamp = Math.floor(Date.now() / 1000)
        const signature = consumer
          ? signHmac(
              keys[consumer],
              canonicalHmacMessage({ method: 'POST', path: route.pathPattern, body }),
              timestamp,
            )
          : null
        return app.handle(
          new Request(`http://gateway.test${route.pathPattern}`, {
            method: 'POST',
            body,
            headers: {
              'content-type': 'application/json',
              'x-forwarded-for': '203.0.113.40',
              'x-auth-user-id': 'caller-supplied-identity',
              authorization: 'Bearer caller-supplied',
              ...(consumer
                ? { 'x-consumer-id': consumer, 'x-signature': `t=${timestamp},v1=${signature}` }
                : {}),
            },
          }),
        )
      }
      const count = seen.length
      expect((await call()).status).toBe(401)
      expect((await call('other')).status).toBe(403)
      expect((await call(owner === 'members' ? 'member-shell' : 'members')).status).toBe(403)
      expect(seen).toHaveLength(count)
      expect((await call(owner)).status).toBe(204)
      expect(seen.at(-1)).toEqual({ consumer: owner, actor: null, bearer: null })
    }
  } finally {
    await app.stop()
  }
})

test('autosave quota belongs to the adult account, rather than the shared BFF', async () => {
  const route = config.routes.find((r) => r.id === 'members-current-owned-lesson-reserve')!
  const secret = 'synthetic-owned-lesson-rate-key'
  const app = await createApplication(loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }), {
    rawConfig: {
      services: config.services,
      routes: [{ ...route, rateLimit: { ...route.rateLimit, max: 1 } }],
      consumers: [{ id: 'member-shell', hmacSecret: secret, allowedCidrs: ['203.0.113.0/24'] }],
    },
    forwarder: fakeForwarder(() => new Response(null, { status: 204 })),
  })
  try {
    const call = (accountId: string) => {
      const body = JSON.stringify({ actor: { accountId } })
      const timestamp = Math.floor(Date.now() / 1000)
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
            'x-consumer-id': 'member-shell',
            'x-signature': `t=${timestamp},v1=${signature}`,
          },
        }),
      )
    }
    expect((await call('account-A')).status).toBe(204)
    expect((await call('account-A')).status).toBe(429)
    expect((await call('account-B')).status).toBe(204)
  } finally {
    await app.stop()
  }
})
