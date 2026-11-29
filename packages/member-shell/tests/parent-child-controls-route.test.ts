import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))

const { createShellRoutes } = await import('../src/routes')

// Chaves dos pais de UM filho (Famílias e Escolas, lote 2): só perfis da própria conta, pedido
// conferido pela régua do core antes de ir ao members.

const SESSION = { getSession: async () => ({ id: 'conta-1' }) }
const ANA = '11111111-1111-4111-8111-111111111111'
const OUTRA = '33333333-3333-4333-8333-333333333333'

function routesWith(calls: unknown[]) {
  return createShellRoutes({
    session: SESSION,
    profiles: {
      list: async () => ({ status: 200, body: { profiles: [{ id: ANA, name: 'Ana' }] } }),
    },
    members: {
      getChildControls: async (id: string) => {
        calls.push(['get', id])
        return { status: 200, body: { controls: { aiChat: true } } }
      },
      setChildControls: async (id: string, patch: unknown) => {
        calls.push(['set', id, patch])
        return { status: 200, body: { controls: { aiChat: false } } }
      },
    },
  } as never)
}

function ctx(id: string) {
  return { params: Promise.resolve({ id }) }
}

function put(body: unknown) {
  return new Request('http://localhost/api/parents/children/x/controls', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('chaves dos pais (shell.routes.parentChildControls)', () => {
  test('lê e grava as chaves de um filho da conta', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    const read = await routes.parentChildControls.GET(new Request('http://localhost'), ctx(ANA))
    expect(read.status).toBe(200)
    const saved = await routes.parentChildControls.PUT(put({ aiChat: false }), ctx(ANA))
    expect(saved.status).toBe(200)
    expect(await saved.json()).toEqual({ controls: { aiChat: false } })
    expect(calls).toEqual([
      ['get', ANA],
      ['set', ANA, { aiChat: false }],
    ])
  })

  test('perfil fora da conta responde 404 sem chamar o members', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    const read = await routes.parentChildControls.GET(new Request('http://localhost'), ctx(OUTRA))
    expect(read.status).toBe(404)
    const saved = await routes.parentChildControls.PUT(put({ aiChat: false }), ctx(OUTRA))
    expect(saved.status).toBe(404)
    expect(calls).toEqual([])
  })

  test('pedido fora da régua é recusado antes de qualquer chamada', async () => {
    const calls: unknown[] = []
    const routes = routesWith(calls)
    for (const body of [{}, { aiChat: 'nao' }, { outra: true }, { dailyLimitMinutes: 61 }]) {
      const res = await routes.parentChildControls.PUT(put(body), ctx(ANA))
      expect(res.status).toBe(400)
    }
    expect(calls).toEqual([])
  })
})
