import { expect, test } from 'bun:test'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import config from '../../gateway.config'
import { createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { fakeForwarder } from '../helpers'

const operationIds = [
  'auth-activity-demo-retention-recipient',
  'messaging-intent-status',
  'members-activity-demo-private-claim',
  'members-activity-demo-private-confirm',
  'members-activity-demo-private-fail',
  'members-activity-attempt-objects-claim',
  'members-activity-attempt-objects-confirm',
  'members-activity-attempt-objects-fail',
  'hub-learner-attachment-cleanups-claim',
  'hub-learner-attachment-cleanups-complete',
  'hub-learner-attachment-cleanups-fail',
  'hub-attachment-object-cleanups-claim',
  'hub-attachment-object-cleanups-complete',
  'hub-attachment-object-cleanups-fail',
]

test('private demo operations accept only their named native HMAC consumer and discard caller identity', async () => {
  const keys = {
    members: 'members-synthetic-demo-private-key',
    'member-shell': 'shell-synthetic-demo-private-key',
    other: 'other-synthetic-demo-private-key',
  }
  const selected = config.routes.filter((route) => operationIds.includes(route.id))
  expect(selected).toHaveLength(14)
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
      const owner =
        route.service === 'members' || route.service === 'hub' ? 'member-shell' : 'members'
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
