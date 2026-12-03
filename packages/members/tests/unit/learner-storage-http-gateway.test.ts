import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import type {
  LearnerStorageScope,
  LearnerStorageScopeRequest,
} from '@sistemazero/core/learning-identity'
import { ResolveLearnerExecutionService } from '../../src/application/learning/resolve-learner-execution.service'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { createLearnerStorageHttpGateway } from '../../src/infrastructure/gateways/learner-storage-http.gateway'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'

const at = Date.parse('2026-12-01T00:00:00Z')
const actor: LearnerStorageScopeRequest = {
  userId: randomUUID(),
  profileId: randomUUID(),
  sessionId: randomUUID(),
}
const scope: Extract<LearnerStorageScope, { state: 'resolved' }> = {
  state: 'resolved',
  actor,
  verifiedActor: {
    kind: 'learner',
    actorId: actor.userId,
    sessionId: actor.sessionId,
    effectiveProfileId: actor.profileId,
    familyId: randomUUID(),
    supportCaseId: null,
    authorizationVersion: 2,
  },
  identity: {
    kind: 'learner_profile',
    profileId: actor.profileId,
    creatorAccountSnapshotId: randomUUID(),
  },
  authorizationVersion: 2,
  checkedAt: new Date(at).toISOString(),
  validUntil: new Date(at + 2000).toISOString(),
}
function harness(
  body: unknown = scope,
  status = 200,
  token: string | undefined = 'private',
  clock: () => Date = () => new Date(at),
) {
  const requests: { url: string; body: unknown; headers: Headers }[] = []
  const fetchImpl: typeof fetch = Object.assign(
    async (input: string | URL | Request, init?: RequestInit) => {
      requests.push({
        url: String(input),
        body: JSON.parse(String(init?.body)),
        headers: new Headers(init?.headers),
      })
      return Response.json(body, { status })
    },
    { preconnect() {} },
  )
  const authority = createLearnerStorageHttpGateway({
    baseUrl: 'http://auth.test/ignored',
    internalToken: token,
    fetchImpl,
    clock,
  })
  return { authority, requests, resolver: new ResolveLearnerExecutionService(authority) }
}

test('a foreign verified actor is unavailable even when the storage profile and request triple match', async () => {
  const h = harness({ ...scope, verifiedActor: { ...scope.verifiedActor, actorId: randomUUID() } })
  await expect(h.authority.read(actor)).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})
test('storage consumer sends only current student IDs and retains distinct creator provenance', async () => {
  const h = harness()
  expect(await h.resolver.resolve(actor)).toEqual(scope)
  expect(h.requests[0]?.body).toEqual(actor)
  expect(h.requests[0]?.url).toBe('http://auth.test/auth/internal/learner-storage')
  expect(Array.from(h.requests[0]?.headers.keys() ?? []).sort()).toEqual([
    'content-type',
    'x-internal-token',
  ])
  expect(h.requests[0]?.headers.get('x-internal-token')).toBe('private')
  expect(scope.identity.creatorAccountSnapshotId).not.toBe(actor.userId)
})
test('storage denial stays distinct from unavailable dependency and contains no provenance', async () => {
  const h = harness({ state: 'denied', actor })
  expect(await h.authority.read(actor)).toEqual({ state: 'denied', actor })
  await expect(h.resolver.resolve(actor)).rejects.toBeInstanceOf(ForbiddenError)
})
test.each(['', ' '])('missing storage credential performs no request', async (token) => {
  const h = harness(scope, 200, token)
  await expect(h.authority.read(actor)).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  expect(h.requests).toHaveLength(0)
})
test('invalid initial clock performs no identity request', async () => {
  const h = harness(scope, 200, 'private', () => new Date(NaN))
  await expect(h.authority.read(actor)).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
  expect(h.requests).toHaveLength(0)
})
test.each([
  'userId',
  'profileId',
  'sessionId',
] as const)('storage response for another %s is unavailable', async (field) => {
  const foreignActor = { ...actor, [field]: randomUUID() }
  const foreign = {
    ...scope,
    actor: foreignActor,
    identity: { ...scope.identity, profileId: foreignActor.profileId },
  }
  await expect(harness(foreign).authority.read(actor)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})
test.each([
  {
    ...scope,
    checkedAt: new Date(at + 1000).toISOString(),
    validUntil: new Date(at + 2000).toISOString(),
  },
  {
    ...scope,
    checkedAt: new Date(at - 1000).toISOString(),
    validUntil: new Date(at).toISOString(),
  },
  { ...scope, extra: true },
  { state: 'denied', actor: { ...actor, sessionId: randomUUID() } },
  { state: 'denied', actor, identity: scope.identity },
] as const)('storage consumer rejects stale, foreign or malformed snapshots', async (body) => {
  await expect(harness(body).authority.read(actor)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})
test.each([
  201, 202, 401, 403, 404, 500,
])('storage HTTP %s is dependency failure, never permission denial', async (status) => {
  await expect(harness(scope, status).authority.read(actor)).rejects.toBeInstanceOf(
    LearningIdentityUnavailableError,
  )
})
test.each([
  NaN,
  at - 1,
])('invalid or receding final clock cannot restore scope validity', async (end) => {
  let calls = 0
  const h = harness(
    {
      ...scope,
      checkedAt: new Date(at - 1000).toISOString(),
      validUntil: new Date(at + 1000).toISOString(),
    },
    200,
    'private',
    () => new Date(++calls === 1 ? at : end),
  )
  await expect(h.authority.read(actor)).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})
test('service queuing does not impose an artificial two-second limit on the whole RPC', async () => {
  let calls = 0
  const fresh = {
    ...scope,
    checkedAt: new Date(at + 7000).toISOString(),
    validUntil: new Date(at + 9000).toISOString(),
  }
  expect(
    await harness(
      fresh,
      200,
      'private',
      () => new Date(++calls === 1 ? at : at + 7100),
    ).authority.read(actor),
  ).toEqual(fresh)
})
test.each([
  'network',
  'json',
] as const)('storage %s failure is resumable unavailability with sanitized error', async (kind) => {
  const fetchImpl: typeof fetch = Object.assign(
    async () => {
      if (kind === 'network') throw new Error('private upstream diagnostic')
      return new Response('not json')
    },
    { preconnect() {} },
  )
  const h = createLearnerStorageHttpGateway({
    baseUrl: 'http://auth.test',
    internalToken: 'private',
    clock: () => new Date(at),
    fetchImpl,
  })
  await expect(h.read(actor)).rejects.toBeInstanceOf(LearningIdentityUnavailableError)
})
test('storage dependency failure maps to 503 without creating a missing-plan response', () => {
  const result = buildErrorResponse({
    code: 'UNKNOWN',
    error: new LearningIdentityUnavailableError(),
    logger: { debug() {}, info() {}, warn() {}, error() {} },
  })
  expect(result.status).toBe(503)
  expect(result.body).toMatchObject({ error: { code: 'LEARNING_IDENTITY_UNAVAILABLE' } })
})
