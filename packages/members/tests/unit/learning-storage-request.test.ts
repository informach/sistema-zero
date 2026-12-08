import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import {
  type LearnerStorageScopeRequest,
  type LearningStorageContext,
  ResolvedLearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import type { PalettePreference } from '@sistemazero/core/palette'
import { Elysia } from 'elysia'
import { LearningPreferencesService } from '../../src/application/profile-preferences/learning-preferences.service'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { createLearningStorageRequest } from '../../src/interfaces/http/learning-storage-request'
import { learningPreferencesRoutes } from '../../src/interfaces/http/routes/learning-preferences.routes'

const base = Date.parse('2026-12-01T00:00:00Z'),
  creator = randomUUID(),
  familyId = randomUUID()
const actor: LearnerStorageScopeRequest = {
  userId: randomUUID(),
  profileId: randomUUID(),
  sessionId: randomUUID(),
}
function resolved(
  input: LearnerStorageScopeRequest,
  time: number,
  origin = creator,
  supportCaseId: string | null = null,
) {
  return ResolvedLearnerStorageScopeSchema.parse({
    state: 'resolved',
    actor: input,
    verifiedActor: {
      kind: 'learner',
      actorId: input.userId,
      sessionId: input.sessionId,
      effectiveProfileId: input.profileId,
      familyId,
      supportCaseId,
      authorizationVersion: 1,
    },
    identity: {
      kind: 'learner_profile',
      profileId: input.profileId,
      creatorAccountSnapshotId: origin,
    },
    authorizationVersion: 1,
    checkedAt: new Date(time).toISOString(),
    validUntil: new Date(time + 2000).toISOString(),
  })
}
function studentHeaders(): Record<string, string | undefined> {
  return {
    'x-internal-token': 'members-private',
    'x-auth-user-id': actor.profileId,
    'x-auth-account-id': actor.userId,
    'x-auth-user-role': 'customer',
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'student',
    'x-auth-kids-session-id': actor.sessionId,
  }
}
function harness() {
  let time = base,
    implementation = async (input: LearnerStorageScopeRequest) => resolved(input, time)
  const calls: LearnerStorageScopeRequest[] = [],
    headers = studentHeaders(),
    clock = () => new Date(time)
  const learner = {
    async resolve(input: LearnerStorageScopeRequest) {
      calls.push(input)
      return implementation(input)
    },
  }
  return {
    headers,
    calls,
    learner,
    clock,
    setTime: (value: number) => {
      time = value
    },
    setImplementation: (value: typeof implementation) => {
      implementation = value
    },
    request: (input = headers) =>
      createLearningStorageRequest({
        headers: input,
        internalToken: 'members-private',
        learner,
        clock,
      }),
  }
}

test('one request deduplicates concurrent identity lookup and captures the original headers', async () => {
  const h = harness(),
    gate = Promise.withResolvers<void>()
  h.setImplementation(async (input) => {
    await gate.promise
    return resolved(input, base)
  })
  const request = h.request(),
    first = request.resolve(),
    second = request.resolve()
  h.headers['x-auth-user-id'] = randomUUID()
  h.headers['x-auth-account-id'] = randomUUID()
  expect(first).toBe(second)
  expect(h.calls).toEqual([actor])
  gate.resolve()
  const context = await first
  expect(context).toMatchObject({
    kind: 'learner_profile',
    scope: { actor, identity: { creatorAccountSnapshotId: creator } },
  })
  expect(await request.resolve()).toEqual(context)
  expect(h.calls).toHaveLength(1)
})
test('long operation renews expired proof while preserving the exact storage identity', async () => {
  const h = harness(),
    request = h.request(),
    first = await request.resolve()
  h.setTime(base + 2100)
  const second = await request.resolve()
  expect(h.calls).toHaveLength(2)
  if (first.kind !== 'learner_profile' || second.kind !== 'learner_profile')
    throw new Error('Contexto ausente.')
  expect(second.scope.identity).toEqual(first.scope.identity)
  expect(second.scope.actor).toEqual(first.scope.actor)
  expect(second.scope.checkedAt).toBe(new Date(base + 2100).toISOString())
})
test('new request always queries current identity rather than sharing a global cache', async () => {
  const h = harness()
  await h.request().resolve()
  h.setImplementation(async () => {
    throw new ForbiddenError('revoked')
  })
  await expect(h.request().resolve()).rejects.toBeInstanceOf(ForbiddenError)
  expect(h.calls).toHaveLength(2)
})

test('revocation during a long request prevents renewal and remains terminal for that request', async () => {
  const h = harness(),
    request = h.request()
  await request.resolve()
  h.setTime(base + 2000)
  h.setImplementation(async () => {
    throw new ForbiddenError('revoked')
  })
  await expect(request.resolve()).rejects.toBeInstanceOf(ForbiddenError)
  h.setImplementation(async (input) => resolved(input, base + 2000))
  await expect(request.resolve()).rejects.toBeInstanceOf(ForbiddenError)
  expect(h.calls).toHaveLength(2)
})

test.each([
  'expired',
  'future',
  'rollback',
] as const)('proof that becomes %s during the private lookup cannot reach persistence', async (failure) => {
  const h = harness(),
    gate = Promise.withResolvers<void>()
  h.setImplementation(async (input) => {
    await gate.promise
    return resolved(input, failure === 'future' ? base + 1 : base)
  })
  const pending = h.request().resolve()
  if (failure === 'expired') h.setTime(base + 2000)
  if (failure === 'rollback') h.setTime(base - 1)
  gate.resolve()
  await expect(pending).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  expect(h.calls).toHaveLength(1)
})
test('refresh cannot replace creator provenance or silently change namespace', async () => {
  const h = harness(),
    request = h.request()
  await request.resolve()
  h.setTime(base + 2100)
  h.setImplementation(async (input) => resolved(input, base + 2100, randomUUID()))
  await expect(request.resolve()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  await expect(request.resolve()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  expect(h.calls).toHaveLength(2)
})

test('refresh cannot silently transfer the request into another custody family', async () => {
  const h = harness(),
    request = h.request()
  await request.resolve()
  h.setTime(base + 2100)
  h.setImplementation(async (input) => {
    const current = resolved(input, base + 2100)
    return ResolvedLearnerStorageScopeSchema.parse({
      ...current,
      verifiedActor: { ...current.verifiedActor, familyId: randomUUID() },
    })
  })
  await expect(request.resolve()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  expect(h.calls).toHaveLength(2)
})
test('current student with profile UUID equal to authorizer remains a learner namespace', async () => {
  const h = harness(),
    headers = { ...h.headers, 'x-auth-user-id': actor.userId }
  expect(await h.request(headers).resolve()).toMatchObject({
    kind: 'learner_profile',
    scope: { identity: { profileId: actor.userId } },
  })
  expect(h.calls[0]).toMatchObject({ profileId: actor.userId, userId: actor.userId })
})
test('own adult native preferences never fabricate a child or proof', async () => {
  const h = harness(),
    accountId = randomUUID()
  const headers: Record<string, string | undefined> = {
    'x-internal-token': 'members-private',
    'x-auth-user-id': accountId,
    'x-auth-user-status': 'active',
  }
  expect(await h.request(headers).resolve()).toEqual({ kind: 'adult_account', accountId })
  expect(h.calls).toHaveLength(0)
})
test('the old Kids parent context no longer reaches the adult account', async () => {
  const h = harness()
  const headers: Record<string, string | undefined> = {
    'x-internal-token': 'members-private',
    'x-auth-user-id': randomUUID(),
    'x-auth-user-status': 'active',
    'x-auth-kids-context': 'parent',
    'x-auth-kids-session-id': randomUUID(),
  }
  await expect(h.request(headers).resolve()).rejects.toBeInstanceOf(UnauthorizedError)
  expect(h.calls).toHaveLength(0)
})
test.each([
  { 'x-auth-account-id': undefined },
  { 'x-auth-account-id': '' },
  { 'x-auth-kids-session-id': undefined },
  { 'x-auth-kids-session-id': 'invalid' },
  { 'x-auth-kids-context': 'invalid' },
] as const)('incomplete or contradictory student context never falls back to account ownership', async (patch) => {
  const h = harness()
  await expect(h.request({ ...h.headers, ...patch }).resolve()).rejects.toBeInstanceOf(
    UnauthorizedError,
  )
  expect(h.calls).toHaveLength(0)
})
test.each([
  { 'x-auth-kids-context': undefined },
  { 'x-auth-kids-context': 'parent' },
] as const)('profile headers cannot be reclassified as an adult account', async (patch) => {
  const h = harness()
  await expect(h.request({ ...h.headers, ...patch }).resolve()).rejects.toBeInstanceOf(
    UnauthorizedError,
  )
  expect(h.calls).toHaveLength(0)
})
test.each([
  { 'x-auth-user-status': 'blocked' },
  { 'x-auth-user-status': undefined },
  { 'x-auth-impersonator-id': randomUUID() },
  { 'x-auth-impersonation-mode': 'readonly' },
] as const)('inactive or unsupported session cannot trigger the private identity read', async (patch) => {
  const h = harness()
  await expect(h.request({ ...h.headers, ...patch }).resolve()).rejects.toBeInstanceOf(
    ForbiddenError,
  )
  expect(h.calls).toHaveLength(0)
})
test.each([
  undefined,
  '',
  'wrong',
])('missing or wrong internal caller credential %s fails before identity lookup', async (provided) => {
  const h = harness()
  await expect(
    h.request({ ...h.headers, 'x-internal-token': provided }).resolve(),
  ).rejects.toBeInstanceOf(UnauthorizedError)
  expect(h.calls).toHaveLength(0)
})
test('missing configured caller token is rejected even in development', async () => {
  const h = harness(),
    request = createLearningStorageRequest({
      headers: h.headers,
      internalToken: undefined,
      learner: h.learner,
      clock: h.clock,
    })
  await expect(request.resolve()).rejects.toBeInstanceOf(UnauthorizedError)
  expect(h.calls).toHaveLength(0)
})
test.each([NaN, base - 1])('invalid or receding clock aborts proof refresh', async (time) => {
  const h = harness(),
    request = h.request()
  await request.resolve()
  h.setTime(time)
  await expect(request.resolve()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  expect(h.calls).toHaveLength(1)
})
test('foreign response cannot replace captured SID even when its own schema is consistent', async () => {
  const h = harness()
  h.setImplementation(async (input) => resolved({ ...input, sessionId: randomUUID() }, base))
  await expect(h.request().resolve()).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})
test('UUID case is normalized before matching the private scope', async () => {
  const h = harness()
  await h
    .request({
      ...h.headers,
      'x-auth-user-id': actor.profileId.toUpperCase(),
      'x-auth-account-id': actor.userId.toUpperCase(),
      'x-auth-kids-session-id': actor.sessionId.toUpperCase(),
    })
    .resolve()
  expect(h.calls).toEqual([actor])
})

test('prepared HTTP endpoints derive subject from headers, reject injected context and preserve namespaces', async () => {
  const h = harness(),
    data = new Map<string, PalettePreference>()
  const key = (c: LearningStorageContext) =>
    c.kind === 'adult_account' ? `account:${c.accountId}` : `profile:${c.scope.identity.profileId}`
  const preferences = new LearningPreferencesService({
    async getPalette(c) {
      return data.get(key(c)) ?? null
    },
    async setPalette(c, value) {
      data.set(key(c), value)
    },
  })
  const app = new Elysia({ prefix: '/members' })
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({
        code,
        error,
        logger: { debug() {}, info() {}, warn() {}, error() {} },
      })
      set.status = result.status
      return result.body
    })
    .use(
      learningPreferencesRoutes({
        preferences,
        learner: h.learner,
        internalToken: 'members-private',
        clock: h.clock,
      }),
    )
  const request = (method: string, headers: Record<string, string | undefined>, body?: unknown) =>
    new Request('http://members.test/members/preferences', {
      method,
      headers: Object.fromEntries(
        Object.entries({ ...headers, 'content-type': 'application/json' }).filter(
          (entry): entry is [string, string] => entry[1] !== undefined,
        ),
      ),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  expect((await app.handle(request('PUT', h.headers, { palette: 'green' }))).status).toBe(200)
  const adultHeaders = {
    'x-internal-token': 'members-private',
    'x-auth-user-id': actor.profileId,
    'x-auth-user-status': 'active',
  }
  expect((await app.handle(request('PUT', adultHeaders, { palette: 'pink' }))).status).toBe(200)
  const childResponse = await app.handle(request('GET', h.headers)),
    adultResponse = await app.handle(request('GET', adultHeaders))
  expect(await childResponse.json()).toEqual({ palette: 'green' })
  expect(await adultResponse.json()).toEqual({ palette: 'pink' })
  expect(childResponse.headers.get('cache-control')).toBe('private, no-store')
  expect(
    (
      await app.handle(
        request('PUT', h.headers, {
          palette: 'orange',
          subjectKind: 'adult_account',
          accountId: randomUUID(),
        }),
      )
    ).status,
  ).toBe(400)
  expect(
    (await app.handle(request('PUT', h.headers, { palette: 'unavailable-color' }))).status,
  ).toBe(400)
  expect(
    (await app.handle(request('GET', { ...h.headers, 'x-internal-token': 'wrong' }))).status,
  ).toBe(401)
  expect(data.get(`profile:${actor.profileId}`)).toBe('green')
})

test('suporte na área da criança: só a sessão kids.support em leitura, com o caso reconhecido pelo Auth', async () => {
  const h = harness()
  const support = {
    ...studentHeaders(),
    'x-auth-kids-context': 'support',
    'x-auth-impersonator-id': randomUUID(),
  }
  h.setImplementation(async (input) => resolved(input, base, creator, input.sessionId))
  const context = await h.request(support).resolve()
  expect(context).toMatchObject({ kind: 'learner_profile', scope: { actor } })
  // Sem o ator, ou com o ator em escrita, recusa.
  const { 'x-auth-impersonator-id': _actor, ...noActor } = support
  await expect(h.request(noActor).resolve()).rejects.toBeInstanceOf(UnauthorizedError)
  await expect(
    h.request({ ...support, 'x-auth-impersonation-mode': 'write' }).resolve(),
  ).rejects.toBeInstanceOf(ForbiddenError)
  // O Auth precisa reconhecer o caso de suporte; o aluno com caso de suporte também é recusado.
  h.setImplementation(async (input) => resolved(input, base))
  await expect(h.request(support).resolve()).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  h.setImplementation(async (input) => resolved(input, base, creator, input.sessionId))
  await expect(h.request(studentHeaders()).resolve()).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
  // Outra sessão de suporte (sem kids.support) continua recusada.
  await expect(
    h.request({ ...studentHeaders(), 'x-auth-impersonator-id': randomUUID() }).resolve(),
  ).rejects.toBeInstanceOf(ForbiddenError)
})
