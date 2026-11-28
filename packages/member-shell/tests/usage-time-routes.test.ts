import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))

const { createShellRoutes } = await import('../src/routes')

// Tempo de uso (Famílias e Escolas, lote 4): o batimento da criança e a leitura dos pais.

const SESSION = { getSession: async () => ({ id: 'conta-1' }) }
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

function routesWith(calls: unknown[]) {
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

  test('os pais leem o tempo só de um filho da conta', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
    const mine = await routes.parentChildUsage.GET(new Request('http://localhost'), ctx(ANA))
    expect(mine.status).toBe(200)
    const other = await routes.parentChildUsage.GET(new Request('http://localhost'), ctx(OUTRA))
    expect(other.status).toBe(404)
    expect(calls).toEqual([['usage', ANA]])
  })
})
