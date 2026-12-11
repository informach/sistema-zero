import { describe, expect, test } from 'bun:test'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { createFamilyRenewalRoutes } from '../../src/server/family-renewal'

const sid = '11111111-1111-4111-8111-111111111111',
  userId = '22222222-2222-4222-8222-222222222222'
const adult: SessionUser = {
  id: userId,
  regularSessionId: sid,
  email: 'teste@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  status: 'active',
  role: 'customer',
}
const familyId = '33333333-3333-4333-8333-333333333333'
const target = {
  orderId: '44444444-4444-4444-8444-444444444444',
  chargeId: '55555555-5555-4555-8555-555555555555',
  subscriptionId: '66666666-6666-4666-8666-666666666666',
}
const command = {
  operationId: '77777777-7777-4777-8777-777777777777',
  familyId,
  target,
  confirmed: true,
}
const receipt = {
  operationId: command.operationId,
  familyId,
  target,
  state: 'requested',
  requestedAt: '2026-12-11T12:00:00.000Z',
  completedAt: null,
}
function request(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://familia.test/api/familia/conta/renovacao/cancelar', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://familia.test',
      'x-sz-session': sid,
      'x-sz-viewer': userId,
      ...headers,
    },
    body: JSON.stringify(body),
  })
}
function fixture(
  session: SessionUser | null = adult,
  result: { status: number; body: unknown } = { status: 200, body: receipt },
) {
  const calls: { action: string; body: unknown }[] = []
  const routes = createFamilyRenewalRoutes({
    getSession: async () => session,
    run: async (action, body, signal) => {
      signal.throwIfAborted()
      calls.push({ action, body })
      return result
    },
  })
  return { routes, calls }
}
describe('fronteira privada da renovação familiar', () => {
  test('contratos próprios usam somente a sessão e recusam escolha de comprador no corpo', async () => {
    const page = {
      items: [{ familyId, target, label: 'Contrato próprio', status: 'renewing', paidUntil: null }],
      nextCursor: null,
    }
    const f = fixture(adult, { status: 200, body: page })
    const response = await f.routes.owned.POST(request({}))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(page)
    expect(f.calls).toEqual([{ action: 'renewal-owned-contracts', body: { limit: 25 } }])
    expect((await f.routes.owned.POST(request({ accountId: userId }))).status).toBe(400)
    expect(f.calls.length).toBe(1)
    const absent = fixture(null)
    expect((await absent.routes.owned.POST(request({}))).status).toBe(401)
    expect(absent.calls.length).toBe(0)
  })
  test('o recibo precisa conservar a escolha do lembrete solicitado', async () => {
    const commandWithReminder = { ...command, reminderDays: 30 }
    const missing = fixture()
    expect((await missing.routes.cancel.POST(request(commandWithReminder))).status).toBe(503)
    const complete = fixture(adult, { status: 200, body: { ...receipt, reminderDays: 30 } })
    expect((await complete.routes.cancel.POST(request(commandWithReminder))).status).toBe(200)
  })
  test('própria conta customer confirma somente o alvo apresentado e recebe recibo privado', async () => {
    const f = fixture()
    const result = await f.routes.cancel.POST(request(command))
    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(await result.json()).toEqual(receipt)
    expect(f.calls).toEqual([{ action: 'renewal-cancel', body: command }])
  })
  test('sem sessão, sem SID, perfil, suporte e documento de outra aba são recusados antes do funil', async () => {
    const sessions: (SessionUser | null)[] = [
      null,
      { ...adult, regularSessionId: undefined },
      { ...adult, activeProfile: { accountId: userId, name: 'Perfil' } },
      { ...adult, act: { mode: 'write', sub: userId } },
    ]
    for (const session of sessions) {
      const f = fixture(session)
      expect((await f.routes.cancel.POST(request(command))).status >= 400).toBe(true)
      expect(f.calls.length).toBe(0)
    }
    const conflictingHeaders: Record<string, string>[] = [
      { 'x-sz-session': target.orderId },
      { 'x-sz-viewer': target.orderId },
    ]
    for (const headers of conflictingHeaders) {
      const f = fixture()
      expect((await f.routes.cancel.POST(request(command, headers))).status).toBe(409)
      expect(f.calls.length).toBe(0)
    }
  })
  test('origem cruzada, falta de confirmação e corpo excessivo não executam', async () => {
    for (const [body, headers, status] of [
      [command, { origin: 'https://outro.test' }, 403],
      [{ ...command, confirmed: false }, {}, 400],
      [{ ...command, actorId: userId }, {}, 400],
      [{ ...command, padding: 'x'.repeat(3000) }, {}, 413],
    ] as const) {
      const f = fixture()
      expect((await f.routes.cancel.POST(request(body, headers))).status).toBe(status)
      expect(f.calls.length).toBe(0)
    }
  })
  test('reautenticação não vira confirmação e recibo de outra família é indisponível', async () => {
    const reauth = createFamilyRenewalRoutes({
      getSession: async () => adult,
      run: async () => ({ status: 403, body: { error: { code: 'PARENT_REAUTH_REQUIRED' } } }),
    })
    const denied = await reauth.cancel.POST(request(command))
    expect(denied.status).toBe(403)
    expect(await denied.json()).toMatchObject({ error: { code: 'PARENT_REAUTH_REQUIRED' } })
    const wrong = fixture(adult, { status: 200, body: { ...receipt, familyId: target.orderId } })
    expect((await wrong.routes.cancel.POST(request(command))).status).toBe(503)
  })
})
