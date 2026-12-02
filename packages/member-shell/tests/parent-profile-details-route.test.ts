import { describe, expect, test } from 'bun:test'
import type {
  EditParentProfileDetailsCommand,
  ParentProfileDetails,
  ParentProfileDetailsReceipt,
} from '@sistemazero/core/family-identity'
import type { SessionUser } from '../src/lib/types'
import { createParentProfileDetailsRoutes } from '../src/routes/parent-profile-details'

const parentId = '22222222-aaaa-4222-8222-222222222222'
const sessionId = '33333333-aaaa-4333-8333-333333333333'
const profileId = '44444444-aaaa-4444-8444-444444444444'
const requestId = '66666666-aaaa-4666-8666-666666666666'
const parent: SessionUser = {
  id: parentId,
  email: 'parent@example.test',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  kids: { kind: 'parent', sessionId, authenticatedAt: 1_800_000_000 },
}
const details: ParentProfileDetails = {
  profileId,
  detailsVersion: 3,
  guardianAuthorizationVersion: 2,
  fullName: 'Bia Souza',
  publicNickname: 'Bia',
  birthDate: '2016-04-10',
  avatarUrl: null,
  whatsapp: null,
  identityConfirmed: true,
}
const command: EditParentProfileDetailsCommand = {
  requestId,
  expectedDetailsVersion: 3,
  expectedGuardianVersion: 2,
  changes: { publicNickname: 'Bibi' },
}
const receipt: ParentProfileDetailsReceipt = { requestId, profileId, detailsVersion: 4 }

type Gateway = Parameters<typeof createParentProfileDetailsRoutes>[1]
function fixture(user: SessionUser | null = parent, body: unknown = details, status = 200) {
  const calls: { path: string; options: Parameters<Gateway>[1] }[] = []
  const routes = createParentProfileDetailsRoutes(
    { getSession: async () => user },
    async (path, options) => {
      calls.push({ path, options })
      return { status, body }
    },
  )
  return { routes, calls }
}
function request(body?: unknown, headers: Record<string, string> = {}) {
  return new Request(`https://kids.test/api/parents/children/${profileId}/cadastro`, {
    method: body === undefined ? 'GET' : 'PATCH',
    headers: { 'x-sz-session': sessionId, 'content-type': 'application/json', ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}
const context = (id = profileId) => ({ params: Promise.resolve({ id }) })

describe('canonical parent profile details BFF', () => {
  test('requires the guardian own document session; support and profile sessions never reach Auth', async () => {
    for (const user of [
      null,
      { ...parent, kids: undefined },
      { ...parent, act: { sub: profileId, mode: 'readonly' as const } },
      { ...parent, act: { sub: profileId, mode: 'write' as const } },
      { ...parent, activeProfile: { accountId: parentId } },
    ]) {
      const { routes, calls } = fixture(user)
      const expected = user === null ? 401 : 403
      expect((await routes.GET(request(), context())).status).toBe(expected)
      expect((await routes.PATCH(request(command), context())).status).toBe(expected)
      expect(calls).toHaveLength(0)
    }
    const { routes, calls } = fixture()
    expect(
      (await routes.GET(request(undefined, { 'x-sz-session': profileId }), context())).status,
    ).toBe(409)
    expect(calls).toHaveLength(0)
  })

  test('reads the canonical record of that exact profile, private and uncached', async () => {
    const { routes, calls } = fixture()
    const input = request()
    const result = await routes.GET(input, context())
    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(await result.json()).toEqual(details)
    expect(calls).toEqual([
      { path: `/auth/parents/profiles/${profileId}/details`, options: { signal: input.signal } },
    ])
    expect((await routes.GET(request(), context('../me'))).status).toBe(400)
  })

  test('only a positive, correlated legacy proof opens the temporary legacy editor', async () => {
    const proof = { kind: 'legacy_profile', profileId }
    const positive = fixture(parent, proof)
    const response = await positive.routes.GET(request(), context())
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(proof)
    const wrongTarget = fixture(parent, { ...proof, profileId: parentId })
    expect((await wrongTarget.routes.GET(request(), context())).status).toBe(503)
  })

  test('known missing authority stays unavailable; route/infrastructure 404 never proves legacy', async () => {
    const known = fixture(parent, { error: { code: 'PROFILE_NOT_FOUND', message: 'x' } }, 404)
    const denied = await known.routes.GET(request(), context())
    expect(denied.status).toBe(404)
    expect((await denied.json()).error.code).toBe('PROFILE_NOT_FOUND')
    for (const body of [
      { error: 'NOT_FOUND' },
      { error: { code: 'NOT_FOUND' } },
      'missing route',
    ]) {
      const { routes } = fixture(parent, body, 404)
      const result = await routes.GET(request(), context())
      expect(result.status).toBe(503)
      expect((await result.json()).error.code).toBe('SERVICE_UNAVAILABLE')
    }
  })

  test('rejects a response for another profile or with extra fields', async () => {
    for (const body of [
      { ...details, profileId: parentId },
      { ...details, email: 'private@example.test' },
    ]) {
      const { routes } = fixture(parent, body)
      const result = await routes.GET(request(), context())
      expect(result.status).toBe(503)
      expect(await result.text()).not.toContain('private@example.test')
    }
  })

  test('forwards the strict command with versions and nonce and checks the correlated receipt', async () => {
    const { routes, calls } = fixture(parent, receipt)
    const result = await routes.PATCH(request(command), context())
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual(receipt)
    expect(calls[0]?.path).toBe(`/auth/parents/profiles/${profileId}/details`)
    expect(calls[0]?.options.method).toBe('PATCH')
    expect(calls[0]?.options.body).toEqual(command)
  })

  test('refuses extra fields, empty changes, cross-origin and oversized bodies before Auth', async () => {
    const { routes, calls } = fixture(parent, receipt)
    for (const body of [
      { ...command, profileId },
      { ...command, changes: {} },
      { ...command, changes: { voiceInputEnabled: true } },
      { ...command, requestId: 'x' },
    ])
      expect((await routes.PATCH(request(body), context())).status).toBe(400)
    expect(
      (
        await routes.PATCH(
          request(command, { origin: 'https://evil.test', 'sec-fetch-site': 'cross-site' }),
          context(),
        )
      ).status,
    ).toBe(403)
    expect(
      (await routes.PATCH(request({ ...command, changes: { name: 'a'.repeat(9000) } }), context()))
        .status,
    ).toBe(413)
    expect(calls).toHaveLength(0)
  })

  test('rejects receipts that do not belong to this command', async () => {
    for (const body of [
      { ...receipt, requestId: sessionId },
      { ...receipt, profileId: parentId },
      { ...receipt, detailsVersion: 3 },
      { ...receipt, extra: true },
    ]) {
      const { routes } = fixture(parent, body)
      expect((await routes.PATCH(request(command), context())).status).toBe(503)
    }
  })

  test('maps reauthentication and version conflicts without leaking upstream text', async () => {
    const cases: [number, string, number][] = [
      [403, 'PARENT_REAUTH_REQUIRED', 403],
      [409, 'PROFILE_DETAILS_VERSION_CONFLICT', 409],
      [409, 'GUARDIAN_VERSION_CONFLICT', 409],
      [409, 'PROFILE_DETAILS_REQUEST_CONFLICT', 409],
      [409, 'SESSION_CHANGED', 409],
      [400, 'PROFILE_AGE_RESTRICTED', 400],
      [404, 'PROFILE_NOT_FOUND', 404],
    ]
    for (const [status, code, expected] of cases) {
      const { routes } = fixture(parent, { error: { code, message: 'interno' } }, status)
      const result = await routes.PATCH(request(command), context())
      expect(result.status).toBe(expected)
      expect((await result.json()).error.code).toBe(code)
    }
    const { routes } = fixture(parent, { error: { code: 'X', message: 'stack trace' } }, 500)
    const result = await routes.PATCH(request(command), context())
    expect(result.status).toBe(503)
    expect(await result.text()).not.toContain('stack trace')
  })
})
