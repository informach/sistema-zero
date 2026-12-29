import { expect, test } from 'bun:test'
import { OwnParentSessionScopeSchema } from '@sistemazero/core/account-session'
import { GuardedProfilePageSchema, type VerifiedActor } from '@sistemazero/core/family-identity'
import {
  GUARDED_PROFILE_DISCOVERY_PATH,
  GuardedProfileDiscoveryResponseSchema,
} from '@sistemazero/core/family-identity/guarded-profile-discovery'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { DiscoverGuardedProfilesService } from '../../src/application/internal/discover-guarded-profiles.service'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { guardedProfileDiscoveryRoutes } from '../../src/interfaces/http/routes/guarded-profile-discovery.routes'

const userId = '11111111-1111-4111-8111-111111111111'
const sessionId = '22222222-2222-4222-8222-222222222222'
const profileId = '33333333-3333-4333-8333-333333333333'
const base = Date.parse('2026-12-05T17:00:00Z')
const request = {
  identity: { purpose: 'own_parent_session' as const, actor: { userId, sessionId } },
  page: { limit: 25, after: null },
  jwtExpiresAt: new Date(base + 60000).toISOString(),
}
const actor: VerifiedActor = {
  actorId: userId,
  sessionId,
  familyId: null,
  kind: 'adult',
  effectiveProfileId: null,
  supportCaseId: null,
  authorizationVersion: 1,
}
function fixture(
  options: { denied?: boolean; outage?: boolean; afterRead?: number; wrongActor?: boolean } = {},
) {
  let now = base,
    mono = 0,
    reads = 0,
    sessions = 0
  const scope = OwnParentSessionScopeSchema.parse(
    options.denied
      ? { state: 'denied', request: request.identity }
      : {
          state: 'resolved',
          request: request.identity,
          accountId: userId,
          authorizationVersion: 1,
          checkedAt: new Date(base).toISOString(),
          validUntil: new Date(base + 2000).toISOString(),
        },
  )
  const service = new DiscoverGuardedProfilesService({
    own: { execute: async () => scope },
    guardians: {
      resolveParentSession: async (id, sid) => {
        sessions++
        expect([id, sid]).toEqual([userId, sessionId])
        return {
          actor: options.wrongActor ? { ...actor, actorId: profileId } : actor,
          recentAuthentication: false,
        }
      },
      listGuardedProfiles: async (current, page) => {
        reads++
        expect(current).toEqual(actor)
        expect(page).toEqual(request.page)
        if (options.outage) throw new Error('private-profile-name SQL failure')
        if (options.afterRead) {
          now += options.afterRead
          mono += options.afterRead
        }
        return GuardedProfilePageSchema.parse({
          profiles: [
            {
              profileId,
              label: 'private-profile-name',
              avatarUrl: null,
              admission: 'ready',
              custodyKind: 'family_account',
              guardian: {
                role: 'companion',
                permissions: ['manage_consents'],
                authorizationVersion: 1,
              },
            },
          ],
          nextCursor: profileId,
        })
      },
    },
    clock: () => now,
    monotonic: () => mono,
  })
  return { service, counts: () => ({ reads, sessions }) }
}

test('discovery reuses own-parent source and native directory, returning only IDs and exact cursor', async () => {
  const f = fixture(),
    reply = GuardedProfileDiscoveryResponseSchema.parse(await f.service.execute(request))
  expect(reply.state).toBe('resolved')
  if (reply.state !== 'resolved') throw Error('Missing source')
  expect(reply.request).toEqual(request)
  expect(reply.profileIds).toEqual([profileId])
  expect(reply.nextCursor).toBe(profileId)
  expect(JSON.stringify(reply)).not.toContain('private-profile-name')
})
test('denial is not an empty directory and performs no directory or actor read', async () => {
  const f = fixture({ denied: true })
  expect(await f.service.execute(request)).toEqual({ state: 'denied', request })
  expect(f.counts()).toEqual({ reads: 0, sessions: 0 })
})
test.each([
  { outage: true },
  { afterRead: 2000 },
  { wrongActor: true },
])('source integrity/outage/original expiry fails closed: %j', async (options) => {
  const f = fixture(options)
  await expect(f.service.execute(request)).rejects.toMatchObject({
    code: 'GUARDED_PROFILE_DISCOVERY_UNAVAILABLE',
  })
})
test('JWT earlier than the source deadline is not renewed by directory reads', async () => {
  const f = fixture({ afterRead: 500 })
  await expect(
    f.service.execute({ ...request, jwtExpiresAt: new Date(base + 400).toISOString() }),
  ).rejects.toMatchObject({ code: 'GUARDED_PROFILE_DISCOVERY_UNAVAILABLE' })
})
test('private source refuses human headers, query and other consumers before consulting identity', async () => {
  const f = fixture(),
    app = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = mapped.status
        return mapped.body
      })
      .use(
        guardedProfileDiscoveryRoutes({
          service: f.service,
          internalToken: 'synthetic-discovery-token',
        }),
      )
      .get('/public', () => 'public')
  const send = (headers: Record<string, string> = {}, query = '') =>
    app.handle(
      new Request(`http://auth${GUARDED_PROFILE_DISCOVERY_PATH}${query}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-consumer-id': 'members',
          'x-internal-token': 'synthetic-discovery-token',
          ...headers,
        },
        body: JSON.stringify(request),
      }),
    )
  expect((await send({ authorization: 'Bearer synthetic' })).status).toBe(401)
  expect((await send({ 'x-auth-user-id': userId })).status).toBe(401)
  expect((await send({ 'x-consumer-id': 'member-shell' })).status).toBe(401)
  expect((await send({}, `?after=${profileId}`)).status).toBe(400)
  expect(f.counts()).toEqual({ reads: 0, sessions: 0 })
  const reply = await send()
  expect(reply.status).toBe(200)
  expect(reply.headers.get('cache-control')).toBe('private, no-store')
  expect(
    (await app.handle(new Request('http://auth/public'))).headers.get('cache-control'),
  ).toBeNull()
})
