/** Trusted local session verdict double; actual gateway transport and document correlation. */
import { afterEach, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createGatewayModule } = await import('../src/server/gateway')
const { createSessionModule } = await import('../src/server/session')
const { createMembersClient } = await import('../src/server/clients')
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

function fixture() {
  const profileId = randomUUID(),
    user: SessionUser = {
      id: randomUUID(),
      regularSessionId: randomUUID(),
      sessionExpiresAt: new Date(Date.now() + 60_000).toISOString(),
      email: '',
      firstName: 'Titular',
      lastName: '',
      role: 'customer',
      status: 'active',
      app: 'familia',
    },
    incoming = new Headers({ 'x-learning-profile-id': profileId }),
    calls: Headers[] = [],
    session = Object.assign(
      createSessionModule(
        { accessCookie: 'selection-at', refreshCookie: 'selection-rt' },
        'palette',
      ),
      {
        getAccessToken: async () => 'verified-test-access',
        verifyAccessTokenLocally: async () => ({ ok: true as const, user }),
      },
    )
  globalThis.fetch = Object.assign(
    async (_input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      calls.push(new Headers(init?.headers))
      return Response.json({ ok: true })
    },
    { preconnect: realFetch.preconnect },
  )
  const gateway = createGatewayModule(session, {
    learningProfileSelection: true,
    requestHeaders: async () => incoming,
  })
  return { profileId, user, incoming, calls, session, gateway }
}

test('certificados seguem o sujeito selecionado e a emissão exige o SID original do documento', async () => {
  const f = fixture(),
    members = createMembersClient(f.gateway, { audience: 'adult' }),
    certificateId = randomUUID(),
    lessonId = randomUUID(),
    blockId = randomUUID()
  for (const read of [
    () => members.listOwnCertificates(),
    () => members.exportOwnCertificate(certificateId),
    () => members.getCertificateState(lessonId, blockId),
  ])
    expect((await read()).status).toBe(200)
  expect(f.calls).toHaveLength(3)
  for (const headers of f.calls) expect(headers.get('x-learning-profile-id')).toBe(f.profileId)
  expect((await members.issueCertificate(lessonId, blockId)).status).toBe(409)
  expect(f.calls).toHaveLength(3)
  f.incoming.set('x-sz-session', f.user.regularSessionId ?? '')
  expect((await members.issueCertificate(lessonId, blockId)).status).toBe(200)
  expect(f.calls).toHaveLength(4)
  expect(f.calls[3]?.get('x-learning-profile-id')).toBe(f.profileId)
})

test('selected learning intent cannot silently reach an account-only upstream method', async () => {
  const f = fixture()
  expect((await f.gateway.gatewayFetchReadonly('/members/courses')).status).toBe(403)
  expect(f.calls).toHaveLength(0)
  expect(
    (await f.gateway.gatewayFetchReadonly('/members/courses', { learningScope: 'current_subject' }))
      .status,
  ).toBe(200)
  expect(f.calls[0]?.get('x-learning-profile-id')).toBe(f.profileId)
  expect(f.calls[0]?.get('authorization')).toBe('Bearer verified-test-access')
})

test('explicit account operations retain the account without forwarding the selected learning subject', async () => {
  const f = fixture()
  expect(
    (await f.gateway.gatewayFetchReadonly('/auth/me/public-identity', { learningScope: 'account' }))
      .status,
  ).toBe(200)
  expect(f.calls[0]?.has('x-learning-profile-id')).toBe(false)
  expect(f.calls[0]?.get('authorization')).toBe('Bearer verified-test-access')
  const write = () =>
    f.gateway.gatewayFetch('/auth/me', { method: 'PATCH', body: {}, learningScope: 'account' })
  expect((await write()).status).toBe(409)
  f.incoming.set('x-sz-session', randomUUID())
  expect((await write()).status).toBe(409)
  expect(f.calls).toHaveLength(1)
  f.incoming.set('x-sz-session', f.user.regularSessionId ?? '')
  expect((await write()).status).toBe(200)
  expect(f.calls[1]?.has('x-learning-profile-id')).toBe(false)
})

test('selected writes require the original document SID and never send on malformed intent', async () => {
  const f = fixture(),
    write = () =>
      f.gateway.gatewayFetch('/members/lessons/completion', {
        method: 'POST',
        learningScope: 'current_subject',
        body: {},
      })
  expect((await write()).status).toBe(409)
  expect(
    (
      await f.gateway.gatewayFetchReadonly('/members/lessons/completion', {
        method: 'POST',
        learningScope: 'current_subject',
      })
    ).status,
  ).toBe(409)
  f.incoming.set('x-sz-session', randomUUID())
  expect((await write()).status).toBe(409)
  f.incoming.set('x-sz-session', f.user.regularSessionId ?? '')
  f.incoming.set('x-learning-profile-id', 'invalid')
  expect((await write()).status).toBe(400)
  expect(f.calls).toHaveLength(0)
  f.incoming.set('x-learning-profile-id', f.profileId)
  expect((await write()).status).toBe(200)
  expect(f.calls).toHaveLength(1)
})

test('missing intent stays on the account and a failed request scope never becomes a default', async () => {
  const f = fixture()
  f.incoming.delete('x-learning-profile-id')
  expect((await f.gateway.gatewayFetchReadonly('/members/courses')).status).toBe(200)
  expect(f.calls[0]?.has('x-learning-profile-id')).toBe(false)
  expect(
    (
      await f.gateway.gatewayFetchReadonly('/members/courses', {
        headers: { 'X-Learning-Profile-Id': f.profileId },
      })
    ).status,
  ).toBe(400)
  const unavailable = createGatewayModule(f.session, {
    learningProfileSelection: true,
    requestHeaders: async () => {
      throw new Error('Missing request scope')
    },
  })
  expect(
    (
      await unavailable.gatewayFetchReadonly('/members/courses', {
        learningScope: 'current_subject',
      })
    ).status,
  ).toBe(503)
  expect(f.calls).toHaveLength(1)
})

test('profile, support, school and switched document sessions cannot be promoted to a regular owner', async () => {
  const mutations: ((user: SessionUser) => void)[] = [
    (user) => {
      user.regularSessionId = undefined
    },
    (user) => {
      user.app = 'escola'
    },
    (user) => {
      user.act = { sub: randomUUID(), mode: 'readonly' }
    },
    (user) => {
      user.activeProfile = { accountId: randomUUID() }
    },
  ]
  for (const learningScope of ['current_subject', 'account'] as const)
    for (const mutate of mutations) {
      const f = fixture()
      mutate(f.user)
      expect(
        (await f.gateway.gatewayFetchReadonly('/members/courses', { learningScope })).status,
      ).toBe(403)
      expect(f.calls).toHaveLength(0)
    }
  const switched = fixture()
  switched.incoming.set('x-sz-session', switched.user.regularSessionId ?? '')
  switched.user.regularSessionId = randomUUID()
  expect(
    (
      await switched.gateway.gatewayFetchReadonly('/members/courses', {
        learningScope: 'current_subject',
      })
    ).status,
  ).toBe(409)
  expect(switched.calls).toHaveLength(0)
})
