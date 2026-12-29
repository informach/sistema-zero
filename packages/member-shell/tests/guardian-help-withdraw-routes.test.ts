import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'

/**
 * Mesa da família, lote 6: o responsável cancela o pedido JÁ ENTREGUE à equipe
 * (`createGuardianHelpRoutes().withdraw`) e lê os campos novos (opcionais) do resumo da conversa
 * da criança. Sem eles (members antigo), a lista continua passando.
 */
mock.module('server-only', () => ({}))
const { createGuardianHelpRoutes } = await import('../src/routes/support-routing')

const PROFILE = randomUUID()
const THREAD = randomUUID()
const parent = {
  id: '22222222-aaaa-4222-8222-222222222222',
  status: 'active',
  regularSessionId: '33333333-aaaa-4333-8333-333333333333',
}
const sessionOf = (user: unknown) => ({ getSession: async () => user as never })
const summary = {
  id: THREAD,
  title: 'O contador não para',
  contextType: 'lesson_section',
  owner: { kind: 'platform' },
  workflowStatus: 'resolved',
  lastMessageAt: '2026-12-14T13:00:00.000Z',
  createdAt: '2026-12-14T13:00:00.000Z',
  lastMessagePreview: 'O contador não para',
  lastMessageRole: 'student',
  courseTitle: 'Desafio do Primeiro Jogo',
  lessonId: randomUUID(),
  lessonLabel: 'aula 3',
  lastMessageSequence: 1,
  withdrawable: false,
}
const expected = { lastMessageSequence: 1, workflowStatus: 'waiting_teacher' }
type Call = { path: string; method: string; body: unknown }
const post = (body: unknown, threadId: string = THREAD) =>
  [
    new Request(
      `http://familia.test/api/familia/children/${PROFILE}/recados/${threadId}/cancelar`,
      {
        method: 'POST',
        body: typeof body === 'string' ? body : JSON.stringify(body),
      },
    ),
    { params: Promise.resolve({ id: PROFILE, threadId }) },
  ] as const

describe('cancelar o pedido entregue (withdraw)', () => {
  test('manda só o estado que o responsável viu e devolve o resumo remontado', async () => {
    const calls: Call[] = []
    const routes = createGuardianHelpRoutes({
      session: sessionOf(parent),
      gateway: async (path, options) => {
        calls.push({ path, method: options.method, body: options.body })
        return { status: 200, body: summary }
      },
    })
    const response = await routes.withdraw.POST(...post({ expected }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(summary)
    expect(calls).toEqual([
      {
        path: `/members/parents/children/${PROFILE}/conversations/${THREAD}/withdraw`,
        method: 'POST',
        body: { expected },
      },
    ])
  })

  test('corpo fora do contrato não sai do BFF', async () => {
    const calls: string[] = []
    const routes = createGuardianHelpRoutes({
      session: sessionOf(parent),
      gateway: async (path) => {
        calls.push(path)
        return { status: 200, body: summary }
      },
    })
    for (const body of [
      '{',
      {},
      { expected: { lastMessageSequence: -1, workflowStatus: 'waiting_teacher' } },
      { expected, profileId: PROFILE },
    ])
      expect((await routes.withdraw.POST(...post(body))).status).toBe(400)
    expect((await routes.withdraw.POST(...post({ expected }, 'nao-e-uuid'))).status).toBe(400)
    expect(calls).toEqual([])
  })

  test('409 do Members chega com o código; resposta de outra conversa vira indisponível', async () => {
    const conflict = createGuardianHelpRoutes({
      session: sessionOf(parent),
      gateway: async () => ({
        status: 409,
        body: {
          error: {
            code: 'HELP_VERSION_CONFLICT',
            message: 'O pedido mudou enquanto você olhava. Atualize e tente de novo.',
          },
        },
      }),
    })
    const refused = await conflict.withdraw.POST(...post({ expected }))
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { error: { code: string } }).error.code).toBe(
      'HELP_VERSION_CONFLICT',
    )
    const other = createGuardianHelpRoutes({
      session: sessionOf(parent),
      gateway: async () => ({ status: 200, body: { ...summary, id: randomUUID() } }),
    })
    expect((await other.withdraw.POST(...post({ expected }))).status).toBe(503)
  })

  test('sessão de suporte só lê e a criança nunca cancela', async () => {
    const calls: string[] = []
    const gateway = async (path: string) => {
      calls.push(path)
      return { status: 200, body: summary }
    }
    const support = createGuardianHelpRoutes({
      session: sessionOf({ ...parent, act: { mode: 'readonly' } }),
      gateway,
    })
    expect((await support.withdraw.POST(...post({ expected }))).status).toBe(403)
    const child = createGuardianHelpRoutes({
      session: sessionOf({
        status: 'active',
        kids: { kind: 'student' },
        activeProfile: { id: PROFILE },
      }),
      gateway,
    })
    expect((await child.withdraw.POST(...post({ expected }))).status).toBe(403)
    expect(calls).toEqual([])
  })
})

describe('resumo da conversa da criança (campos novos opcionais)', () => {
  test('com e sem os campos do lote 6 a lista passa; campo estranho não', async () => {
    const old = {
      id: THREAD,
      title: null,
      contextType: 'general',
      owner: null,
      workflowStatus: 'waiting_teacher',
      lastMessageAt: '2026-12-14T13:00:00.000Z',
      createdAt: '2026-12-14T13:00:00.000Z',
    }
    for (const [conversations, status] of [
      [[summary, old], 200],
      [[{ ...old, unknown: true }], 503],
    ] as const) {
      const routes = createGuardianHelpRoutes({
        session: sessionOf(parent),
        gateway: async () => ({ status: 200, body: { conversations, hasMore: false } }),
      })
      const response = await routes.conversations.GET(
        new Request(`http://familia.test/api/familia/children/${PROFILE}/recados`),
        { params: Promise.resolve({ id: PROFILE }) },
      )
      expect(response.status).toBe(status)
    }
  })
})
