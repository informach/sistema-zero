import { beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * As leituras dos Recados (`server/recados.ts`, Mesa da família, lote 6), num processo próprio
 * (`recados-server.test.ts`: os dublês dos módulos do servidor não vazam para o resto da suíte).
 * Prova que as fontes são lidas juntas, que cada uma falha sozinha (o aviso é só da parte dela),
 * que só entram as crianças com `communicate`, que o "N novos" é só do adulto, que a rota de
 * "Carregar mais" lê o cursor composto e que a conversa da criança respeita a guarda.
 */
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const LIA = '77777777-aaaa-4777-8777-777777777777'
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const falhar = new Set<string>()
let sessao: Record<string, unknown> | null = { id: MARIANA, email: 'm@exemplo.test' }
let diretorioOk = true
const rotas: string[] = []
const adultos: (string | null)[] = []
let conversaStatus = 200

const thread = (n: number, when: string, unread = false) => ({
  id: id(n),
  subject: { kind: 'account', accountId: MARIANA },
  audience: 'adult',
  contextType: 'lesson_section',
  contextRef: null,
  courseId: null,
  lessonId: null,
  title: `Adulto ${n}`,
  workflowStatus: 'waiting_student',
  lastMessageSequence: 1,
  lastMessageAt: when,
  createdAt: when,
  unread,
  lastMessagePreview: 'Oi',
  lastMessageRole: 'teacher',
  messageCount: 1,
})
const conversa = (n: number, when: string) => ({
  id: id(n),
  title: `Criança ${n}`,
  contextType: 'general',
  owner: { kind: 'platform' },
  workflowStatus: 'waiting_teacher',
  lastMessageAt: when,
  createdAt: when,
  withdrawable: true,
  lastMessageSequence: 0,
})
const pedido = (n: number, profileId: string, state: string) => ({
  id: id(n),
  profileId,
  purpose: 'general_help',
  originKind: 'general',
  title: 'Pedido',
  state,
  pendingReason: state === 'route_pending' ? 'principal_required' : null,
  body: 'Me ajuda',
  conversationId: null,
  version: 1,
  createdAt: '2026-12-15T10:00:00.000Z',
  updatedAt: '2026-12-15T10:00:00.000Z',
})

mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({
  headers: async () => new Headers({ host: 'familia.test', 'x-forwarded-proto': 'https' }),
}))
mock.module('@/server/session', () => ({ getSession: async () => sessao }))
const realParentSession = await import('@sistemazero/member-shell/lib/parent-session')
mock.module('@sistemazero/member-shell/lib/parent-session', () => ({
  ...realParentSession,
  parentSessionOf: () => ({ carrier: 'regular' }),
}))
mock.module('@/server/parent-learner-directory', () => ({
  readParentLearnerDirectory: async () =>
    diretorioOk
      ? {
          kind: 'ok',
          value: [
            { kind: 'legacy_profile', profile: { id: THEO, name: 'Theo' } },
            {
              kind: 'guarded_profile',
              profile: {
                profileId: SOFIA,
                label: 'Sofia',
                guardian: { role: 'secondary', permissions: ['read_progress', 'communicate'] },
              },
            },
            {
              kind: 'guarded_profile',
              profile: {
                profileId: LIA,
                label: 'Lia',
                guardian: { role: 'secondary', permissions: ['read_progress'] },
              },
            },
          ],
        }
      : { kind: 'unavailable' },
  readParentLearner: async () => null,
}))
mock.module('@/server/family-children', () => ({
  readFrameChildren: async () => ({
    temCrianca: true,
    criancas: [
      { id: THEO, name: 'Theo', band: 'explorador' },
      { id: SOFIA, name: 'Sofia', band: null },
    ],
  }),
}))
mock.module('@/server/home', () => ({
  homeRequest: async () =>
    new Request('https://familia.test/', { headers: { 'x-sz-session': 's1' } }),
}))
mock.module('@/server/members', () => ({
  listTeacherThreadsReadonly: async () =>
    falhar.has('adulto')
      ? { status: 503, body: null }
      : {
          status: 200,
          body: {
            threads: [thread(1, '2026-12-16T10:00:00.000Z', true)],
            nextCursor: 'c-adulto',
          },
        },
  getTeacherThreadsUnreadReadonly: async () =>
    falhar.has('novos') ? { status: 503, body: null } : { status: 200, body: { count: 1 } },
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {
      listTeacherThreads: async (params: { before?: string }) => {
        adultos.push(params.before ?? null)
        return {
          status: 200,
          body: { threads: [thread(9, '2026-12-01T10:00:00.000Z')], nextCursor: null },
        }
      },
    },
  },
}))
mock.module('@/server/pending-decisions', () => ({
  lerRota: async (_request: Request, _handler: unknown, child: { id: string }, caminho: string) => {
    rotas.push(`${child.id}:${caminho}`)
    if (falhar.has(`${child.id}:${caminho.split('?')[0]}`)) return null
    if (caminho.startsWith('recados'))
      return child.id === THEO
        ? {
            conversations: caminho.includes('page=1')
              ? [conversa(21, '2026-11-20T10:00:00.000Z')]
              : [conversa(20, '2026-12-14T10:00:00.000Z')],
            hasMore: !caminho.includes('page=1'),
          }
        : { conversations: [conversa(30, '2026-12-12T10:00:00.000Z')], hasMore: false }
    if (caminho === 'pedidos-de-ajuda')
      return {
        requests:
          child.id === SOFIA
            ? [pedido(40, SOFIA, 'route_pending'), pedido(41, SOFIA, 'delivered')]
            : [],
      }
    return null
  },
}))
mock.module('@/server/support-routing', () => ({
  guardianHelp: {
    conversations: { GET: async () => null },
    requests: { GET: async () => null },
    conversation: {
      GET: async (_request: Request, context: { params: Promise<{ threadId: string }> }) => {
        const { threadId } = await context.params
        if (conversaStatus !== 200) return Response.json({}, { status: conversaStatus })
        return Response.json({
          conversation: { ...conversa(20, '2026-12-14T10:00:00.000Z'), id: threadId },
          messages: [
            {
              id: id(50),
              authorRole: 'student',
              authorName: null,
              body: 'Me ajuda',
              spoken: true,
              createdAt: '2026-12-14T10:00:00.000Z',
            },
          ],
          hasMore: false,
          nextCursor: null,
        })
      },
    },
  },
}))

const { readRecados, recadosMais, readConversaDaCrianca } = await import('@/server/recados')
const { codificarPedido } = await import('@/lib/recados')

beforeEach(() => {
  falhar.clear()
  sessao = { id: MARIANA, email: 'm@exemplo.test' }
  diretorioOk = true
  rotas.length = 0
  adultos.length = 0
  conversaStatus = 200
})

const chaves = (
  itens: readonly {
    kind: string
    thread?: { id: string }
    conversa?: { id: string }
    pedido?: { id: string }
  }[],
) => itens.map((item) => `${item.kind}:${(item.thread ?? item.conversa ?? item.pedido)?.id}`)

describe('a página de Recados', () => {
  test('lê tudo junto, por data; só as crianças com communicate; o guardado que espera', async () => {
    const leitura = await readRecados(sessao as never)
    expect(leitura.criancas).toEqual([
      { id: THEO, name: 'Theo', band: 'explorador' },
      { id: SOFIA, name: 'Sofia', band: null },
    ])
    expect(chaves(leitura.itens)).toEqual([
      `adulto:${id(1)}`,
      `guardado:${id(40)}`,
      `crianca:${id(20)}`,
      `crianca:${id(30)}`,
    ])
    expect(leitura.novos).toBe(1)
    expect(leitura.cursor).toEqual({ adulto: 'c-adulto', criancas: { [THEO]: 1, [SOFIA]: null } })
    expect(leitura.falhas).toEqual({ adulto: false, criancas: [], pedidos: [], diretorio: false })
    expect(rotas.some((rota) => rota.startsWith(LIA))).toBe(false)
  })

  test('as conversas do adulto falham sozinhas: as das crianças continuam e o número some', async () => {
    falhar.add('adulto')
    const leitura = await readRecados(sessao as never)
    expect(leitura.falhas.adulto).toBe(true)
    expect(leitura.novos).toBeNull()
    expect(leitura.cursor.adulto).toBeNull()
    expect(chaves(leitura.itens)).toHaveLength(3)
  })

  test('as conversas de uma criança e os pedidos de outra falham sozinhos', async () => {
    falhar.add(`${THEO}:recados`)
    falhar.add(`${SOFIA}:pedidos-de-ajuda`)
    const leitura = await readRecados(sessao as never)
    expect(leitura.falhas.criancas).toEqual([THEO])
    expect(leitura.falhas.pedidos).toEqual([SOFIA])
    expect(leitura.cursor.criancas[THEO]).toBeNull()
    expect(chaves(leitura.itens)).toEqual([`adulto:${id(1)}`, `crianca:${id(30)}`])
  })

  test('sem o diretório: avisa a parte das crianças e mostra as do adulto', async () => {
    diretorioOk = false
    const leitura = await readRecados(sessao as never)
    expect(leitura.falhas.diretorio).toBe(true)
    expect(leitura.criancas).toEqual([])
    expect(chaves(leitura.itens)).toEqual([`adulto:${id(1)}`])
  })
})

describe('a rota de "Carregar mais"', () => {
  const pedir = (cursor: string | null) =>
    recadosMais(
      new Request(
        `https://familia.test/api/familia/recados${cursor === null ? '' : `?cursor=${cursor}`}`,
      ),
    )

  test('sem sessão, 401; cursor torto, 400', async () => {
    sessao = null
    expect((await pedir(codificarPedido({ adulto: 'x' }))).status).toBe(401)
    sessao = { id: MARIANA }
    expect((await pedir(null)).status).toBe(400)
    expect((await pedir('xx%%')).status).toBe(400)
  })

  test('lê só as fontes do cursor: o before do adulto e a página seguinte da criança', async () => {
    const response = await pedir(
      codificarPedido({ adulto: 'c-adulto', criancas: { [THEO]: 1 }, pedidos: [SOFIA] }),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toContain('no-store')
    const body = await response.json()
    expect(adultos).toEqual(['c-adulto'])
    expect(rotas).toEqual([`${THEO}:recados?page=1`, `${SOFIA}:pedidos-de-ajuda`])
    expect(chaves(body.itens)).toEqual([
      `guardado:${id(40)}`,
      `adulto:${id(9)}`,
      `crianca:${id(21)}`,
    ])
    expect(body.seguinte).toEqual({ adulto: null, criancas: { [THEO]: null } })
    expect(body.falhas).toEqual({ adulto: false, criancas: [], pedidos: [] })
  })
})

describe('a conversa da criança', () => {
  test('só das crianças com communicate; a rota decide o resto', async () => {
    const ok = await readConversaDaCrianca(sessao as never, THEO, id(20))
    expect(ok.state).toBe('ok')
    if (ok.state === 'ok') {
      expect(ok.crianca.name).toBe('Theo')
      expect(ok.conversa.messages[0]?.spoken).toBe(true)
    }
    expect((await readConversaDaCrianca(sessao as never, LIA, id(20))).state).toBe('nao-encontrada')
    conversaStatus = 404
    expect((await readConversaDaCrianca(sessao as never, THEO, id(20))).state).toBe(
      'nao-encontrada',
    )
    conversaStatus = 503
    expect((await readConversaDaCrianca(sessao as never, THEO, id(20))).state).toBe('falhou')
    diretorioOk = false
    expect((await readConversaDaCrianca(sessao as never, THEO, id(20))).state).toBe('falhou')
  })
})
