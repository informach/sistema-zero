import { beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Multiplayer na escola (23/12/2026): as mutações das salas de jogo da turma pelo BFF do Escola
 * (`/api/escola/turmas/:id/salas-de-jogo/*`). A sessão e a borda são dublês: aqui se prova quem a
 * tela deixa chamar, o motivo obrigatório e os campos que vão ao serviço das escolas.
 */
const ESCOLA = '11111111-1111-4111-8111-111111111111'
const PESSOA = '22222222-2222-4222-8222-222222222222'
const TURMA = '33333333-3333-4333-8333-333333333333'
const SALA = '44444444-4444-4444-8444-444444444444'
const ALUNO = '55555555-5555-4555-8555-555555555555'

type Verdict = { ok: true; user: unknown } | { ok: false; expired?: boolean; unavailable?: boolean }
let verdict: Verdict
const calls: Array<{ path: string; opts: Record<string, unknown> }> = []

function user(role: string, app = 'escola') {
  return {
    id: PESSOA,
    app,
    firstName: 'Renata',
    institutions: [{ i: ESCOLA, k: 'escola', r: role }],
  }
}

const shellMock = {
  shell: {
    session: {
      getAccessToken: async () => 'access',
      getRefreshToken: async () => 'refresh',
      verifyAccessTokenLocally: async () => verdict,
      setSessionCookies: async () => {},
    },
    gateway: {
      refreshSession: async () => ({ state: 'invalid' }),
      tryRefresh: async () => null,
      gatewayFetch: async (path: string, opts: Record<string, unknown>) => {
        calls.push({ path, opts })
        return { status: 200, body: { ok: true } }
      },
    },
  },
}
mock.module('server-only', () => ({}))
mock.module('@/server/shell-context', () => shellMock)
mock.module('../src/server/shell-context', () => shellMock)
mock.module('@sistemazero/member-shell/lib/env', () => ({
  getEnv: () => ({ GATEWAY_URL: 'http://borda.local' }),
}))
const { dispatchSpaceRoute } = await import('../src/server/space-routes')

function pedido(method: string, body?: unknown) {
  return new Request('http://escola.local/api/escola/x', {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

beforeEach(() => {
  verdict = { ok: true, user: user('professor') }
  calls.length = 0
})

const espaco = `/institutions/space/${ESCOLA}/school/classes/${TURMA}/game-rooms`

describe('as salas de jogo da turma pelo BFF do Escola', () => {
  test('encerrar: sem motivo é 400 e nada vai ao serviço; o motivo vai pela régua do Core', async () => {
    const caminho = ['turmas', TURMA, 'salas-de-jogo', SALA, 'encerrar']
    for (const corpo of [
      {},
      { reason: 'castigo' },
      { reason: 'other' },
      { reason: 'other', text: '   ' },
      { reason: 'other', text: 'x'.repeat(201) },
    ])
      expect((await dispatchSpaceRoute(pedido('POST', corpo), caminho)).status).toBe(400)
    expect(calls).toEqual([])
    const ok = await dispatchSpaceRoute(
      pedido('POST', { reason: 'other-activity', classId: 'outra', actor: 'eu' }),
      caminho,
    )
    expect(ok.status).toBe(200)
    expect(calls.map((call) => [call.path, call.opts.method, call.opts.body])).toEqual([
      [`${espaco}/${SALA}/close`, 'POST', { reason: 'other-activity' }],
    ])
  })

  test('tirar: "Outro motivo" leva o texto limpo; o aluno vai no caminho', async () => {
    verdict = { ok: true, user: user('coordenacao') }
    const res = await dispatchSpaceRoute(
      pedido('POST', { reason: 'other', text: '  Briga no recreio  ' }),
      ['turmas', TURMA, 'salas-de-jogo', SALA, 'alunos', ALUNO, 'tirar'],
    )
    expect(res.status).toBe(200)
    expect(calls.map((call) => [call.path, call.opts.body])).toEqual([
      [`${espaco}/${SALA}/players/${ALUNO}/remove`, { reason: 'other', text: 'Briga no recreio' }],
    ])
  })

  test('o combinado liga e desliga; a gestão não age em nada disso', async () => {
    const combinado = ['turmas', TURMA, 'salas-de-jogo']
    expect((await dispatchSpaceRoute(pedido('PUT', { enabled: false }), combinado)).status).toBe(
      200,
    )
    expect(calls.map((call) => [call.path, call.opts.method, call.opts.body])).toEqual([
      [`${espaco}/switch`, 'PUT', { enabled: false }],
    ])
    expect((await dispatchSpaceRoute(pedido('PUT', { enabled: 'sim' }), combinado)).status).toBe(
      400,
    )
    calls.length = 0
    verdict = { ok: true, user: user('gestao') }
    expect((await dispatchSpaceRoute(pedido('PUT', { enabled: true }), combinado)).status).toBe(403)
    expect(
      (
        await dispatchSpaceRoute(pedido('POST', { reason: 'room-behavior' }), [
          ...combinado,
          SALA,
          'encerrar',
        ])
      ).status,
    ).toBe(403)
    expect(
      (
        await dispatchSpaceRoute(pedido('POST', { reason: 'room-behavior' }), [
          ...combinado,
          SALA,
          'alunos',
          ALUNO,
          'tirar',
        ])
      ).status,
    ).toBe(403)
    expect(calls).toEqual([])
  })
})
