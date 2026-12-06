import { expect, test } from 'bun:test'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { fakeForwarder } from '../helpers'

// Literal path used by the existing native creation-cleanup worker, not derived from the route.
const path = '/members/creations/tombstones/compact'
test('the scheduled tombstone call reaches Members only as member-shell HMAC', async () => {
  const keys = {
    'member-shell': 'shell-synthetic-compaction-key',
    members: 'members-synthetic-compaction-key',
  }
  const forwarded: {
    path: string
    consumer: string | null
    user: string | null
    bearer: string | null
  }[] = []
  const app = await createApplication(loadEnv({ TRUST_PROXY: 'true', TRUSTED_PROXY_HOPS: '1' }), {
    rawConfig: {
      services: config.services,
      routes: config.routes.filter((route) => route.pathPattern === path),
      consumers: Object.entries(keys).map(([id, hmacSecret]) => ({
        id,
        hmacSecret,
        allowedCidrs: ['203.0.113.0/24'],
      })),
    },
    forwarder: fakeForwarder((request) => {
      forwarded.push({
        path: request.path,
        consumer: request.headers.get('x-consumer-id'),
        user: request.headers.get('x-auth-user-id'),
        bearer: request.headers.get('authorization'),
      })
      return Response.json({ compacted: 0 })
    }),
  })
  const call = (consumer?: keyof typeof keys) => {
    const body = '{}',
      timestamp = Math.floor(Date.now() / 1000)
    return app.handle(
      new Request(`http://gateway.test${path}`, {
        method: 'POST',
        body,
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.40',
          'x-auth-user-id': 'caller-supplied',
          authorization: 'Bearer caller-supplied',
          ...(consumer
            ? {
                'x-consumer-id': consumer,
                'x-signature': `t=${timestamp},v1=${signHmac(keys[consumer], canonicalHmacMessage({ method: 'POST', path, body }), timestamp)}`,
              }
            : {}),
        },
      }),
    )
  }
  try {
    const ok = await call('member-shell')
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ compacted: 0 })
    expect(forwarded).toEqual([{ path, consumer: 'member-shell', user: null, bearer: null }])
    expect((await call()).status).toBe(401)
    expect((await call('members')).status).toBe(403)
    expect(forwarded).toHaveLength(1)
  } finally {
    await app.stop()
  }
})
