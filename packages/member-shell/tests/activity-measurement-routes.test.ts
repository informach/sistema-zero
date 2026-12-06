import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createActivityPlayerRoutes } = await import('../src/routes/activity-player')

const attemptId = randomUUID(),
  stepId = randomUUID()
const student = (act?: unknown): SessionUser =>
  ({
    id: randomUUID(),
    email: 'fixture@example.invalid',
    firstName: 'Fixture',
    lastName: '',
    role: 'customer',
    status: 'active',
    kids: {
      kind: 'student',
      sessionId: randomUUID(),
      deviceId: randomUUID(),
      grantId: randomUUID(),
    },
    activeProfile: { accountId: randomUUID() },
    ...(act ? { act } : {}),
  }) as SessionUser
const storage = {
  read: async (): Promise<never> => {
    throw new Error('sem bucket na medição')
  },
  create: async (): Promise<never> => {
    throw new Error('sem bucket na medição')
  },
}

function routesWith(user: SessionUser | null, reply: { status: number; body: unknown }) {
  const calls: { path: string; method: string | undefined; body: unknown }[] = []
  const routes = createActivityPlayerRoutes({
    session: { getSession: async () => user },
    storage,
    gateway: async (path, options) => {
      calls.push({ path, method: options.method, body: options.body })
      return reply
    },
  })
  const post = (body: unknown, id: string = attemptId) =>
    routes.action.POST(
      new Request(`http://fixture/api/bibliotecas/tentativas/${id}/measurements`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ attemptId: id, action: 'measurements' }) },
    )
  return { calls, post }
}

const items = [
  { kind: 'round', afterCompletion: false, stepId, correct: true, firstTry: true },
  { kind: 'time', afterCompletion: false, stepId, seconds: 30 },
]

describe('medição agregada do Jogo de Treino no BFF', () => {
  test('repassa o corpo conferido e devolve o recibo', async () => {
    const { calls, post } = routesWith(student(), { status: 200, body: { recorded: 2 } })
    const response = await post({ items })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ recorded: 2 })
    expect(calls).toEqual([
      {
        path: `/members/activity-attempts/${attemptId}/measurements`,
        method: 'POST',
        body: { items },
      },
    ])
  })

  test('corpo fora do contrato não chega ao Members', async () => {
    for (const body of [
      { items: [] },
      { items: [{ kind: 'time', afterCompletion: false, stepId, seconds: 4000 }] },
      { items, profileId: randomUUID() },
      {
        items: [{ kind: 'round', afterCompletion: false, stepId, correct: false, firstTry: true }],
      },
    ]) {
      const { calls, post } = routesWith(student(), { status: 200, body: { recorded: 1 } })
      const response = await post(body)
      expect(response.status).toBe(400)
      expect(calls.length).toBe(0)
    }
  })

  test('sem sessão da criança, suporte e id torto são recusados sem rede', async () => {
    const anonymous = routesWith(null, { status: 200, body: { recorded: 2 } })
    expect((await anonymous.post({ items })).status).toBe(401)
    const support = routesWith(student({ sub: randomUUID() }), {
      status: 200,
      body: { recorded: 2 },
    })
    expect((await support.post({ items })).status).toBe(403)
    const crooked = routesWith(student(), { status: 200, body: { recorded: 2 } })
    expect((await crooked.post({ items }, 'nao-e-uuid')).status).toBe(404)
    expect([anonymous, support, crooked].every((route) => route.calls.length === 0)).toBe(true)
  })

  test('resposta fora do contrato vira indisponível', async () => {
    const { post } = routesWith(student(), { status: 200, body: { recorded: 'muitas' } })
    expect((await post({ items })).status).toBe(503)
  })
})
