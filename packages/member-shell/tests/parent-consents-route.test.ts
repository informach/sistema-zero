import { describe, expect, test } from 'bun:test'
import type {
  ConsentDecision,
  ParentConsentOverview,
  ParentConsentReview,
  RecordConsentCommand,
} from '@sistemazero/core/consents'
import type { SessionUser } from '../src/lib/types'
import {
  createParentConsentOverviewRoute,
  createParentConsentRoutes,
} from '../src/routes/parent-consents'

const parentId = '22222222-aaaa-4222-8222-222222222222'
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const profileId = '44444444-aaaa-4444-8444-444444444444'
const policyId = '55555555-aaaa-4555-8555-555555555555'
const parent: SessionUser = {
  id: parentId,
  email: 'parent@example.test',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: sessionId,
}
const review: ParentConsentReview = {
  selection: { profileId, purpose: 'live_camera', context: { kind: 'platform' } },
  policy: {
    id: policyId,
    purpose: 'live_camera',
    contextKind: 'platform',
    policyVersion: '1',
    textVersion: '1',
    textSha256: 'a'.repeat(64),
    textBody: 'Texto integral da autorização.',
  },
  ownDecision: null,
  effective: { state: 'pending', reason: 'missing_consent' },
  custody: 'family_account',
  canAllow: true,
  reauthenticationRequired: false,
  blockedByGeneralDecision: false,
}
const command: RecordConsentCommand = {
  requestId: '66666666-aaaa-4666-8666-666666666666',
  profileId,
  purpose: 'live_camera',
  context: { kind: 'platform' },
  policyId,
  expectedSequence: 0,
  replacesDecisionId: null,
  decision: 'allow',
}
const receipt: ConsentDecision = {
  id: '77777777-aaaa-4777-8777-777777777777',
  profileId,
  userId: parentId,
  purpose: command.purpose,
  context: command.context,
  decision: command.decision,
  sequence: 1,
  guardianAuthorizationVersion: 1,
  authorityDecisionRef: '88888888-aaaa-4888-8888-888888888888',
  policyId,
  policyVersion: '1',
  textVersion: '1',
  textSha256: 'a'.repeat(64),
  replacesDecisionId: null,
  createdAt: '2026-11-30T12:00:00.000Z',
  expiresAt: null,
}
type Gateway = Parameters<typeof createParentConsentRoutes>[1]
function fixture(user: SessionUser | null = parent, initialBody: unknown = review, status = 200) {
  const calls: { path: string; options: Parameters<Gateway>[1] }[] = []
  const routes = createParentConsentRoutes(
    { getSession: async () => user },
    async (path, options) => {
      calls.push({ path, options })
      return { status, body: initialBody }
    },
  )
  return { routes, calls }
}
function request(
  body?: unknown,
  query = '?purpose=live_camera&contextKind=platform',
  headers: Record<string, string> = {},
) {
  return new Request(`https://kids.test/api/parents/children/${profileId}/consents${query}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'x-sz-session': sessionId, 'content-type': 'application/json', ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
const context = (id = profileId) => ({ params: Promise.resolve({ id }) })

describe('parent consent BFF', () => {
  test('requires actual parent context and forbids both support modes and hybrid profile sessions', async () => {
    for (const user of [
      null,
      { ...parent, regularSessionId: undefined },
      { ...parent, status: 'blocked' },
      {
        ...parent,
        kids: { kind: 'student' as const, sessionId, grantId: policyId, deviceId: profileId },
      },
      { ...parent, act: { sub: profileId, mode: 'readonly' as const } },
      { ...parent, act: { sub: profileId, mode: 'write' as const } },
      { ...parent, activeProfile: { accountId: parentId } },
    ]) {
      const { routes, calls } = fixture(user)
      expect((await routes.GET(request(), context())).status).toBe(user === null ? 401 : 403)
      expect((await routes.POST(request(command), context())).status).toBe(
        user === null ? 401 : 403,
      )
      expect(calls).toHaveLength(0)
    }
  })
  test('binds both methods to the session that opened the document', async () => {
    const { routes, calls } = fixture()
    for (const proof of ['', profileId]) {
      expect(
        (await routes.GET(request(undefined, undefined, { 'x-sz-session': proof }), context()))
          .status,
      ).toBe(409)
      expect(
        (await routes.POST(request(command, undefined, { 'x-sz-session': proof }), context()))
          .status,
      ).toBe(409)
    }
    expect(calls).toHaveLength(0)
  })
  test('forwards validated review selection without a financial-owner lookup', async () => {
    const { routes, calls } = fixture()
    const input = request()
    const result = await routes.GET(input, context())
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual(review)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(calls).toEqual([
      {
        path: `/auth/profiles/${profileId}/consents/review`,
        options: {
          signal: input.signal,
          query: { purpose: 'live_camera', contextKind: 'platform', contextId: undefined },
        },
      },
    ])
  })
  test('rejects absent or inconsistent selectors and invalid path IDs before transport', async () => {
    const { routes, calls } = fixture()
    for (const query of [
      '',
      '?contextKind=platform',
      '?purpose=live_camera',
      '?purpose=unknown&contextKind=platform',
      `?purpose=live_camera&contextKind=platform&contextId=${profileId}`,
      '?purpose=live_camera&contextKind=workshop_session',
      '?purpose=live_camera&contextKind=platform&userId=spoof',
    ])
      expect((await routes.GET(request(undefined, query), context())).status).toBe(400)
    expect((await routes.GET(request(), context('../auth'))).status).toBe(400)
    expect(calls).toHaveLength(0)
  })
  test('does not forward unexpected response fields or another profile/purpose/context', async () => {
    for (const body of [
      { ...review, authorEmail: 'private@example.test' },
      { ...review, selection: { ...review.selection, profileId: parentId } },
      {
        ...review,
        selection: { ...review.selection, purpose: 'live_recording' },
        policy: null,
        canAllow: false,
      },
      {
        ...review,
        selection: { ...review.selection, context: { kind: 'workshop_session', sessionId } },
        policy: null,
        canAllow: false,
      },
    ]) {
      const { routes } = fixture(parent, body)
      const result = await routes.GET(request(), context())
      expect(result.status).toBe(503)
      expect(await result.text()).not.toContain('private@example.test')
    }
  })
  test('preserves the command nonce and strips only the path-bound profile before Auth', async () => {
    const { routes, calls } = fixture(parent, receipt, 201)
    const first = await routes.POST(request(command), context())
    const second = await routes.POST(request(command), context())
    expect(first.status).toBe(201)
    expect(await first.json()).toEqual(receipt)
    expect(second.status).toBe(201)
    expect(calls[0]?.options.body).toEqual(calls[1]?.options.body)
    expect(calls[0]?.options.body).toEqual({
      requestId: command.requestId,
      purpose: command.purpose,
      context: command.context,
      policyId,
      expectedSequence: 0,
      replacesDecisionId: null,
      decision: 'allow',
    })
  })
  test('rejects actor injection, scope mismatch, malformed input and oversized input without writing', async () => {
    const { routes, calls } = fixture()
    for (const body of [
      { ...command, userId: parentId },
      { ...command, profileId: parentId },
      { ...command, decision: 'withdraw' },
      { ...command, expectedSequence: 1 },
      { ...command, requestId: 'a'.repeat(9_000) },
    ])
      expect((await routes.POST(request(body), context())).status).toBe(
        'requestId' in body && body.requestId.length > 9_000 - 1 ? 413 : 400,
      )
    const malformed = new Request(request().url, {
      method: 'POST',
      headers: { 'x-sz-session': sessionId },
      body: '{',
    })
    expect((await routes.POST(malformed, context())).status).toBe(400)
    expect(calls).toHaveLength(0)
  })
  test('blocks sibling-site and foreign-origin writes', async () => {
    const { routes, calls } = fixture()
    const foreignOrigins: Record<string, string>[] = [
      { 'sec-fetch-site': 'same-site' },
      { 'sec-fetch-site': 'cross-site' },
      { origin: 'https://evil.example.test' },
    ]
    for (const headers of foreignOrigins)
      expect((await routes.POST(request(command, undefined, headers), context())).status).toBe(403)
    expect(calls).toHaveLength(0)
  })
  test('checks receipt author, profile, policy, decision and sequence before confirming', async () => {
    for (const change of [
      { userId: profileId },
      { profileId: parentId },
      { purpose: 'live_recording' },
      { policyId: profileId },
      { decision: 'deny' },
      { sequence: 2 },
      { replacesDecisionId: profileId },
    ]) {
      const { routes } = fixture(parent, { ...receipt, ...change }, 201)
      expect((await routes.POST(request(command), context())).status).toBe(503)
    }
  })
  test('keeps reauthentication distinct from denied authority, missing backend and version conflicts', async () => {
    for (const [status, code, expectedStatus, expectedCode] of [
      [403, 'PARENT_REAUTH_REQUIRED', 403, 'PARENT_REAUTH_REQUIRED'],
      [403, 'FORBIDDEN', 403, 'FORBIDDEN'],
      [404, 'PROFILE_NOT_FOUND', 404, 'PROFILE_NOT_FOUND'],
      [404, 'NOT_FOUND', 503, 'SERVICE_UNAVAILABLE'],
      [409, 'CONSENT_VERSION_CONFLICT', 409, 'CONSENT_VERSION_CONFLICT'],
      [409, 'SESSION_CHANGED', 409, 'SESSION_CHANGED'],
    ] as const) {
      const { routes } = fixture(
        parent,
        { error: { code, message: 'internal@example.test' } },
        status,
      )
      const result = await routes.POST(request(command), context())
      expect(result.status).toBe(expectedStatus)
      expect(await result.json()).toMatchObject({ error: { code: expectedCode } })
    }
  })
  test('normalizes identity UUIDs without weakening document-session binding', async () => {
    const { routes } = fixture(
      {
        ...parent,
        id: parentId.toUpperCase(),
        regularSessionId: sessionId.toUpperCase(),
      },
      receipt,
      201,
    )
    expect(
      (
        await routes.POST(
          request({ ...command, profileId: profileId.toUpperCase() }),
          context(profileId.toUpperCase()),
        )
      ).status,
    ).toBe(201)
  })
})

describe('parent consent overview BFF (Mesa da família, lote 3)', () => {
  const overview: ParentConsentOverview = {
    profileId,
    items: [
      {
        purpose: 'live_camera',
        purposeLabel: 'Câmera na oficina',
        context: { kind: 'workshop_session', sessionId: policyId },
        contextName: null,
        state: 'denied',
        effective: { state: 'denied', reason: 'negative_decision' },
        policy: {
          id: policyId,
          policyVersion: '1',
          textVersion: '1',
          publishedAt: '2026-08-01T12:00:00.000Z',
        },
        lastDecision: {
          decision: 'deny',
          decidedAt: '2026-12-01T12:00:00.000Z',
          decidedBy: 'other_guardian',
          policyVersion: '1',
          textVersion: '1',
        },
        ownDecision: null,
        versionChanged: false,
        blockedByGeneralDecision: false,
      },
    ],
  }
  function setup(user: SessionUser | null = parent, body: unknown = overview, status = 200) {
    const calls: { path: string; options: unknown }[] = []
    const route = createParentConsentOverviewRoute(
      { getSession: async () => user },
      async (path, options) => {
        calls.push({ path, options })
        return { status, body }
      },
    )
    return { route, calls }
  }
  const get = (query = '', headers: Record<string, string> = {}) =>
    new Request(
      `https://familia.test/api/familia/children/${profileId}/consents/overview${query}`,
      {
        headers: { 'x-sz-session': sessionId, ...headers },
      },
    )

  test('forwards the parent read to Auth and returns only the requested child', async () => {
    const { route, calls } = setup()
    const input = get()
    const result = await route.GET(input, context())
    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(await result.json()).toEqual(overview)
    expect(calls).toEqual([
      {
        path: `/auth/profiles/${profileId}/consents/overview`,
        options: { signal: input.signal, timeoutMs: 10_000 },
      },
    ])
    const other = setup(parent, { ...overview, profileId: policyId })
    expect((await other.route.GET(get(), context())).status).toBe(503)
    const extra = setup(parent, { ...overview, userId: parentId })
    expect((await extra.route.GET(get(), context())).status).toBe(503)
  })
  test('requires the document session and a valid child id before transport', async () => {
    for (const [user, headers, id, status] of [
      [null, {}, profileId, 401],
      [{ ...parent, act: { sub: profileId, mode: 'readonly' as const } }, {}, profileId, 403],
      [parent, { 'x-sz-session': profileId }, profileId, 409],
      [parent, {}, 'nao-uuid', 400],
    ] as const) {
      const { route, calls } = setup(user)
      expect((await route.GET(get('', headers), context(id))).status).toBe(status)
      expect(calls).toHaveLength(0)
    }
    const { route, calls } = setup()
    expect((await route.GET(get('?contextKind=institution'), context())).status).toBe(400)
    expect(calls).toHaveLength(0)
  })
  test('keeps Auth refusals distinct from an unavailable source', async () => {
    for (const [status, expected] of [
      [401, 401],
      [403, 403],
      [404, 404],
      [500, 503],
    ] as const) {
      const { route } = setup(parent, { error: { code: 'PROFILE_NOT_FOUND' } }, status)
      expect((await route.GET(get(), context())).status).toBe(expected)
    }
    const thrown = createParentConsentOverviewRoute(
      { getSession: async () => parent },
      async () => {
        throw new Error('rede')
      },
    )
    const failed = await thrown.GET(get(), context())
    expect(failed.status).toBe(503)
    expect(await failed.json()).toEqual({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Não conseguimos confirmar as autorizações agora.',
      },
    })
  })
})
