import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))

const { createShellRoutes } = await import('../src/routes')

// Tempo de uso (Famílias e Escolas, lote 4): o batimento da criança e a leitura dos pais.

const SID = '22222222-2222-4222-8222-222222222222'
const SESSION = {
  getSession: async () => ({
    id: '11111111-1111-4111-8111-111111111111',
    status: 'active',
    kids: { kind: 'parent', sessionId: SID },
  }),
}
const ANA = '11111111-1111-4111-8111-111111111111'
const OUTRA = '33333333-3333-4333-8333-333333333333'
const STATUS = {
  todaySeconds: 60,
  limitMinutes: 30,
  remainingSeconds: 1740,
  warn: false,
  blocked: false,
  counted: true,
}

function routesWith(calls: unknown[], authorizeOther = false) {
  return createShellRoutes({
    session: SESSION,
    profiles: {
      list: async () => ({ status: 200, body: { profiles: [{ id: ANA, name: 'Ana' }] } }),
    },
    members: {
      usageHeartbeat: async (action: string, tabId: string) => {
        calls.push(['beat', action, tabId])
        return { status: 200, body: STATUS }
      },
      getChildUsage: async (id: string) => {
        calls.push(['usage', id])
        if (id === OUTRA && !authorizeOther)
          return { status: 404, body: { error: { code: 'PROFILE_NOT_FOUND' } } }
        return { status: 200, body: { usage: { todaySeconds: 60 } } }
      },
    },
  } as never)
}

function post(body: unknown) {
  return new Request('http://localhost/api/usage/heartbeat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('tempo de uso no BFF', () => {
  test('o batimento repassa a ação e devolve o estado do members', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    for (const action of ['beat', 'pause']) {
      const res = await routes.usageHeartbeat.POST(post({ action, tabId: 'aba-1' }))
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual(STATUS)
    }
    expect(calls).toEqual([
      ['beat', 'beat', 'aba-1'],
      ['beat', 'pause', 'aba-1'],
    ])
  })

  test('ação fora da lista é recusada antes de ir ao members', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    for (const body of [
      {},
      { action: 'parar', tabId: 'aba-1' },
      { action: 'beat' },
      { action: 'beat', tabId: 'aba 1' },
      null,
    ]) {
      expect((await routes.usageHeartbeat.POST(post(body))).status).toBe(400)
    }
    expect(calls).toEqual([])
  })

  test('leitura do tempo segue guarda atual e permite acompanhante fora da lista financeira', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
    const mine = await routes.parentChildUsage.GET(
      new Request('http://localhost', { headers: { 'x-sz-session': SID } }),
      ctx(ANA),
    )
    expect(mine.status).toBe(200)
    const other = await routes.parentChildUsage.GET(
      new Request('http://localhost', { headers: { 'x-sz-session': SID } }),
      ctx(OUTRA),
    )
    expect(other.status).toBe(404)
    expect(calls).toEqual([
      ['usage', ANA],
      ['usage', OUTRA],
    ])
    expect(
      (
        await routesWith(calls, true).parentChildUsage.GET(
          new Request('http://localhost', { headers: { 'x-sz-session': SID } }),
          ctx(OUTRA),
        )
      ).status,
    ).toBe(200)
  })
})
