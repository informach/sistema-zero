import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import type { StaffAccessRightsRequest } from '@sistemazero/core/staff'
import { authorizeAccessRightsAdmin } from '../src/domain/access-rights/admin-authorization'
import { createStaffAccessRightsAuthorityHttpGateway } from '../src/infrastructure/gateways/staff-access-rights-authority-http.gateway'

const start = Date.parse('2026-12-01T12:00:00.000Z'),
  request: StaffAccessRightsRequest = {
    purpose: 'access_rights_admin',
    actor: { userId: randomUUID(), sessionId: randomUUID() },
    action: 'grant_manual',
  }
const proof = (patch: Record<string, unknown> = {}) => ({
  state: 'resolved',
  request,
  role: 'admin',
  userVersion: 2,
  checkedAt: new Date(start).toISOString(),
  validUntil: new Date(start + 2000).toISOString(),
  ...patch,
})

function fixture(body: unknown = proof(), status = 200, delay = 0) {
  let now = start,
    calls = 0
  const clock = () => new Date(now),
    gateway = createStaffAccessRightsAuthorityHttpGateway({
      baseUrl: 'http://auth.test',
      internalToken: 'synthetic-internal-rights-token',
      clock,
      fetchImpl: async (url, init) => {
        calls++
        expect(url.pathname).toBe('/auth/internal/staff-access-rights-authority')
        expect(JSON.parse(String(init?.body))).toEqual(request)
        expect(new Headers(init?.headers).get('authorization')).toBeNull()
        now += delay
        return new Response(JSON.stringify(body), { status })
      },
    })
  return {
    gateway,
    clock,
    advance: (ms: number) => {
      now += ms
    },
    calls: () => calls,
  }
}

test('autoridade de direitos usa finalidade própria e não renova prazo após resposta ou gravação', async () => {
  const f = fixture(proof(), 200, 500),
    window = await authorizeAccessRightsAdmin(f.gateway, request, f.clock)
  expect(window.deadline).toBe(start + 2000)
  expect(window.assertCurrent()).toBe(start + 500)
  f.advance(1500)
  expect(() => window.assertCurrent()).toThrow('Não conseguimos conferir')
  expect(f.calls()).toBe(1)
})

test('direitos fecham sem dependência, por falha HTTP ou evidência malformada', async () => {
  await expect(
    authorizeAccessRightsAdmin(undefined, request, () => new Date(start)),
  ).rejects.toMatchObject({ code: 'STAFF_AUTHORITY_UNAVAILABLE' })
  for (const [body, status] of [
    [proof(), 503],
    [{}, 200],
    [null, 200],
  ] as const) {
    const f = fixture(body, status)
    await expect(authorizeAccessRightsAdmin(f.gateway, request, f.clock)).rejects.toMatchObject({
      code: 'STAFF_AUTHORITY_UNAVAILABLE',
    })
  }
})

test('direitos rejeitam prova de outra finalidade, ação, pessoa ou sessão', async () => {
  for (const patch of [
    { request: { ...request, purpose: 'conversation' } },
    { request: { ...request, action: 'read' } },
    { request: { ...request, actor: { ...request.actor, userId: randomUUID() } } },
    { request: { ...request, actor: { ...request.actor, sessionId: randomUUID() } } },
  ]) {
    const f = fixture(proof(patch))
    await expect(authorizeAccessRightsAdmin(f.gateway, request, f.clock)).rejects.toMatchObject({
      code: 'STAFF_AUTHORITY_UNAVAILABLE',
    })
  }
})

test('direitos rejeitam prova vencida, futura, excessiva ou relógio voltando', async () => {
  for (const [patch, delay] of [
    [{}, 2000],
    [{ checkedAt: new Date(start + 100).toISOString() }, 0],
    [{ validUntil: new Date(start + 2001).toISOString() }, 0],
    [{}, -1],
  ] as const) {
    const f = fixture(proof(patch), 200, delay)
    await expect(authorizeAccessRightsAdmin(f.gateway, request, f.clock)).rejects.toMatchObject({
      code: 'STAFF_AUTHORITY_UNAVAILABLE',
    })
  }
})

test('equipe sem poder administrativo não recebe concessão mesmo com resposta indevida do produtor', async () => {
  const f = fixture(proof({ role: 'staff' }))
  await expect(authorizeAccessRightsAdmin(f.gateway, request, f.clock)).rejects.toMatchObject({
    code: 'STAFF_AUTHORITY_UNAVAILABLE',
  })
  await expect(
    authorizeAccessRightsAdmin(
      { read: async () => ({ state: 'denied', request }) },
      request,
      f.clock,
    ),
  ).rejects.toBeInstanceOf(ForbiddenError)
})
