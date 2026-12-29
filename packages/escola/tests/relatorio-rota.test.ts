import { beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Revisão da A2, G12: a rota que baixa o relatório (`GET /api/escola/relatorios`). A recusa do
 * serviço (401, 403, 404) volta com o próprio status e uma frase em português, e não vira o 502 de
 * "fora do ar". A sessão e a borda são dublês.
 */
const ESCOLA = '11111111-1111-4111-8111-111111111111'
const TURMA = '44444444-4444-4444-8444-000000000001'
let unitReply: { status: number; body: unknown }
const shellMock = {
  shell: {
    session: {
      getAccessToken: async () => 'access',
      getRefreshToken: async () => 'refresh',
      verifyAccessTokenLocally: async () => ({
        ok: true,
        user: {
          id: '22222222-2222-4222-8222-222222222222',
          app: 'escola',
          institutions: [{ i: ESCOLA, k: 'escola', r: 'gestao' }],
        },
      }),
    },
    gateway: {
      refreshSession: async () => ({ state: 'invalid' }),
      gatewayFetch: async (path: string) => {
        if (path === `/institutions/space/${ESCOLA}/school`) return unitReply
        if (path.endsWith('/classes'))
          return { status: 200, body: { classes: [{ id: TURMA, name: '4º A', students: 24 }] } }
        if (path.endsWith('/activities'))
          return { status: 200, body: { items: [], nextCursor: null } }
        return { status: 404, body: null }
      },
    },
  },
}
mock.module('server-only', () => ({}))
mock.module('@/server/shell-context', () => shellMock)
mock.module('../src/server/shell-context', () => shellMock)
const { GET } = await import('../src/app/api/escola/relatorios/route')

const pedido = () =>
  new Request(
    `http://escola.local/api/escola/relatorios?turma=${TURMA}&de=2027-02-01&ate=2027-03-10&formato=csv`,
  )

beforeEach(() => {
  unitReply = { status: 200, body: { school: { institution: { name: 'Escola Ipê Amarelo' } } } }
})

describe('revisão da A2: a recusa do relatório para baixar', () => {
  test('401, 403 e 404 do serviço voltam com o status e a frase de cada um', async () => {
    const casos: Array<[number, string, string]> = [
      [401, 'UNAUTHORIZED', 'A sua sessão terminou.'],
      [403, 'FORBIDDEN', 'Os relatórios são da gestão e da coordenação desta escola.'],
      [404, 'SCHOOL_NOT_FOUND', 'A escola ou a turma não foi encontrada.'],
    ]
    for (const [status, code, frase] of casos) {
      unitReply = { status, body: { error: { code: 'X', message: 'Erro interno' } } }
      const res = await GET(pedido())
      expect(res.status).toBe(status)
      expect(res.headers.get('cache-control')).toBe('private, no-store')
      const body = await res.json()
      expect(body.error.code).toBe(code)
      expect(body.error.message.startsWith(frase)).toBe(true)
    }
  })

  test('o serviço fora do ar continua 502; com tudo certo, a planilha sai', async () => {
    unitReply = { status: 503, body: null }
    const fora = await GET(pedido())
    expect(fora.status).toBe(502)
    expect((await fora.json()).error.code).toBe('UPSTREAM_ERROR')
    unitReply = { status: 200, body: { school: { institution: { name: 'Escola Ipê Amarelo' } } } }
    const ok = await GET(pedido())
    expect(ok.status).toBe(200)
    expect(ok.headers.get('content-type')).toBe('text/csv; charset=utf-8')
  })
})
