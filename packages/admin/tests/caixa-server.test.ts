import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { TeamOwnerResolutionRequestSchema } from '@sistemazero/core/team-operations/authority'

/**
 * A Caixa no servidor (melhoria do admin, Lote 4): as fontes vêm em paralelo, a que falha vira
 * "não carregou" sem derrubar as outras, a fila de casos protegidos só entra para a
 * administração e nunca mostra o assunto, e a conversa de uma entrega fica na fila de Projetos.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
type Reply = { status: number; body: unknown }
let routes: Record<string, Reply | ((query: Record<string, unknown>, body?: unknown) => Reply)> = {}
const calls: { path: string; query: Record<string, unknown> }[] = []
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (
    path: string,
    opts: { query?: Record<string, unknown>; body?: unknown } = {},
  ) => {
    calls.push({ path, query: opts.query ?? {} })
    const route = routes[path]
    if (!route) return { status: 404, body: { error: { code: 'NOT_FOUND', message: path } } }
    return typeof route === 'function' ? route(opts.query ?? {}, opts.body) : route
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const { loadCaixa } = await import('../src/server/caixa')

const NOW = new Date('2026-03-03T13:00:00.000Z')
const AT = '2026-03-02T13:00:00.000Z'
const PROFILE = '33333333-3333-4333-8333-333333333333'
const ACCOUNT = '44444444-4444-4444-8444-444444444444'

const ticket = (id: string, protection: 'standard' | 'protected', subject: string) => ({
  id,
  subject,
  protection,
  purpose: protection === 'protected' ? 'safety' : 'support',
  requesterName: 'Mariana',
  requesterEmail: 'mariana@exemplo.com',
  firstMessageAt: AT,
  lastInboundAt: AT,
  sla: { deadlineAt: '2026-03-03T17:00:00.000Z', state: 'at_risk', remainingMinutes: 240 },
})

const thread = (id: string, contextType: string) => ({
  id,
  subject: { kind: 'learner_profile', profileId: PROFILE },
  audience: 'kids',
  contextType,
  contextRef: null,
  courseId: null,
  courseTitle: 'Telas na medida certa',
  lessonId: null,
  title: null,
  workflowStatus: 'waiting_teacher',
  lastMessageSequence: 2,
  lastMessageAt: AT,
  createdAt: AT,
  unread: true,
  lastMessagePreview: 'oi',
  lastMessageRole: 'student',
  messageCount: 2,
  displayName: 'Raio Azul',
})

function baseRoutes(): typeof routes {
  return {
    '/members/admin/studio-submissions': {
      status: 200,
      body: {
        total: 3,
        items: [
          {
            userId: PROFILE,
            accountId: ACCOUNT,
            blockId: 'bloco-1',
            lessonId: 'aula-1',
            lessonTitle: 'Aula 3',
            moduleTitle: 'Módulo 1',
            courseId: 'curso-1',
            courseTitle: 'Corrida no castelo',
            audience: 'kids',
            submittedAt: AT,
            message: null,
            answered: false,
          },
        ],
      },
    },
    '/members/admin/journey/masteries/submissions': { status: 200, body: { submissions: [] } },
    '/arquipelago/admin/revisoes': { status: 200, body: { revisoes: [] } },
    '/members/admin/teacher-threads': {
      status: 200,
      body: {
        threads: [thread('t-geral', 'general'), thread('t-entrega', 'studio_submission')],
        nextCursor: null,
        total: 2,
        unreadCount: 2,
      },
    },
    '/helpdesk/tickets': (query) => ({
      status: 200,
      body: {
        items:
          query.status === 'new'
            ? [
                ticket('tk-1', 'standard', 'Não consigo entrar'),
                ticket('tk-9', 'protected', 'Denúncia'),
              ]
            : [],
        total: 2,
        hasMore: false,
        nextCursor: null,
      },
    }),
    '/hub/admin/pending': { status: 200, body: { items: [], total: 0, limit: 50, offset: 0 } },
    '/hub/admin/appeals': { status: 200, body: { items: [], total: 0, limit: 50, offset: 0 } },
    '/helpdesk/team/queues': { status: 200, body: { queues: [] } },
    '/helpdesk/team/absences': { status: 200, body: { absences: [] } },
    '/helpdesk/team/members': { status: 200, body: { members: [] } },
    '/helpdesk/team/assignments/lookup': { status: 200, body: { assignments: [] } },
    '/members/admin/help-routing/summary': {
      status: 200,
      body: {
        pending: { count: 0, oldestAt: null },
        delivering: { count: 0, oldestAt: null },
        awaitingTeam: { count: 2, oldestAt: AT },
        generatedAt: NOW.toISOString(),
      },
    },
    '/helpdesk/team/owners/resolve': (_query, body) => ({
      status: 200,
      body: {
        owners: TeamOwnerResolutionRequestSchema.parse(body).items.map((item) => ({
          state: 'resolved',
          itemKey: item.itemKey,
          owner: { person: null, absent: null, reason: 'sem_dono' },
        })),
        checkedAt: NOW.toISOString(),
        validUntil: new Date(NOW.getTime() + 2000).toISOString(),
      },
    }),
    '/auth/admin/profiles/batch': { status: 200, body: { profiles: [] } },
    '/auth/admin/users/batch': { status: 200, body: { users: [] } },
  }
}

beforeEach(() => {
  routes = baseRoutes()
  calls.length = 0
})

const request = (canReadProtected: boolean) => ({
  audience: null,
  canReadProtected,
  helpdeskAppUrl: 'https://atendimento.test',
  now: NOW,
})

describe('loadCaixa', () => {
  test('junta as fontes, conta pelo total da fonte e deixa a conversa da entrega em Projetos', async () => {
    const caixa = await loadCaixa(request(false))
    const keys = caixa.items.map((item) => item.key)
    expect(keys).toContain('projetos:estudio:bloco-1:33333333-3333-4333-8333-333333333333')
    expect(keys).toContain('recados:conversa:t-geral')
    expect(keys).not.toContain('recados:conversa:t-entrega')
    // O link do recado leva só o id, nunca o nome da criança.
    const recado = caixa.items.find((item) => item.key === 'recados:conversa:t-geral')
    expect(recado?.href).toBe('/admin/professor/recados?abrir=t-geral')
    expect(recado?.who).toBe('Raio Azul')
    expect(caixa.queues.find((q) => q.key === 'projetos')?.count).toBe(3)
    expect(caixa.help).toEqual({ awaitingTeam: 2, oldestAt: AT })
    const chamado = caixa.items.find((item) => item.key === 'ajuda:chamado:tk-1')
    expect(chamado).toMatchObject({
      href: 'https://atendimento.test/tickets/tk-1',
      external: true,
      deadline: '2026-03-03T17:00:00.000Z',
      deadlineState: 'hoje',
    })
  })

  test('a equipe comum nunca lê nem vê casos protegidos', async () => {
    const caixa = await loadCaixa(request(false))
    expect(caixa.items.some((item) => item.queue === 'protegidos')).toBe(false)
    expect(caixa.items.some((item) => item.key.includes('tk-9'))).toBe(false)
    expect(calls.some((call) => call.query.protection === 'protected')).toBe(false)
  })

  test('a administração vê o caso protegido sem o assunto', async () => {
    const caixa = await loadCaixa(request(true))
    const caso = caixa.items.find((item) => item.queue === 'protegidos')
    expect(caso).toMatchObject({ title: 'Relato de segurança', who: null, origin: 'protegido' })
    expect(JSON.stringify(caixa)).not.toContain('Denúncia')
    // O chamado protegido não aparece de novo na fila de Ajuda.
    expect(caixa.items.filter((item) => item.key.endsWith('tk-9'))).toHaveLength(1)
  })

  test('só chamados com uma pessoa: os que a assistente ainda trata ficam fora', async () => {
    await loadCaixa(request(false))
    const ticketCalls = calls.filter((call) => call.path === '/helpdesk/tickets')
    expect(ticketCalls.length).toBe(2)
    expect(ticketCalls.every((call) => call.query.handlingMode === 'human')).toBe(true)
  })

  test('a contagem do menu não busca nomes nem passagens', async () => {
    const caixa = await loadCaixa({ ...request(false), countOnly: true })
    expect(caixa.total).toBeGreaterThan(0)
    expect(calls.some((call) => call.path.startsWith('/auth/'))).toBe(false)
    expect(calls.some((call) => call.path === '/helpdesk/team/assignments/lookup')).toBe(false)
  })

  test('fonte que falha vira "não carregou" e as outras seguem', async () => {
    routes['/members/admin/teacher-threads'] = { status: 503, body: { error: { code: 'X' } } }
    const caixa = await loadCaixa(request(false))
    expect(caixa.sources.find((source) => source.id === 'recados')?.state).toBe('error')
    expect(caixa.queues.find((queue) => queue.key === 'recados')?.partial).toBe(true)
    expect(caixa.items.some((item) => item.queue === 'projetos')).toBe(true)
  })

  test('quem saiu do cadastro da equipe não recebe item: cai no substituto', async () => {
    const julio = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
    const helena = { userId: '11111111-1111-4111-8111-111111111111', name: 'Helena' }
    const member = (person: typeof julio, active: boolean) => ({
      ...person,
      active,
      plannedHours: 24,
      reserveHours: 6,
      updatedBy: helena,
      updatedAt: AT,
    })
    routes['/helpdesk/team/queues'] = {
      status: 200,
      body: {
        queues: [
          {
            key: 'projetos',
            label: 'Projetos',
            owner: julio,
            substitute: helena,
            deadlineHours: 48,
            updatedBy: helena,
            updatedAt: AT,
          },
        ],
      },
    }
    routes['/helpdesk/team/members'] = {
      status: 200,
      body: { members: [member(julio, false), member(helena, true)] },
    }
    // O BFF consome a decisão por caso do Helpdesk; não recalcula com o cadastro cru.
    routes['/helpdesk/team/owners/resolve'] = (_query, body) => ({
      status: 200,
      body: {
        owners: TeamOwnerResolutionRequestSchema.parse(body).items.map((item) => ({
          state: 'resolved',
          itemKey: item.itemKey,
          owner: { person: helena, absent: null, reason: 'substituto' },
        })),
        checkedAt: NOW.toISOString(),
        validUntil: new Date(NOW.getTime() + 2000).toISOString(),
      },
    })
    const caixa = await loadCaixa(request(false))
    const projeto = caixa.items.find((item) => item.queue === 'projetos')
    expect(projeto?.owner).toMatchObject({ person: helena, reason: 'substituto' })
    expect(caixa.teamConfigPartial).toBe(false)
  })

  test('fonte de donos indisponível não restaura padrão cru nem expõe fila protegida como carregada', async () => {
    routes['/helpdesk/team/owners/resolve'] = {
      status: 503,
      body: { error: { code: 'TEAM_AUTHORITY_UNAVAILABLE' } },
    }
    const caixa = await loadCaixa(request(true))
    expect(caixa.teamConfigPartial).toBe(true)
    expect(caixa.sources.find((source) => source.id === 'protegidos')?.state).toBe('error')
    expect(caixa.items.some((item) => item.queue === 'protegidos')).toBe(false)
    expect(caixa.items.find((item) => item.queue === 'projetos')?.owner).toEqual({
      person: null,
      absent: null,
      reason: 'unavailable',
    })
  })

  test('ACL individual oculta o caso mesmo com sinal admin no BFF', async () => {
    routes['/helpdesk/team/owners/resolve'] = (_query, body) => ({
      status: 200,
      body: {
        owners: TeamOwnerResolutionRequestSchema.parse(body).items.map((item) =>
          item.itemKey.startsWith('protegidos:')
            ? { state: 'hidden', itemKey: item.itemKey }
            : {
                state: 'resolved',
                itemKey: item.itemKey,
                owner: { person: null, absent: null, reason: 'sem_dono' },
              },
        ),
        checkedAt: NOW.toISOString(),
        validUntil: new Date(NOW.getTime() + 2000).toISOString(),
      },
    })
    const caixa = await loadCaixa(request(true))
    expect(caixa.items.some((item) => item.queue === 'protegidos')).toBe(false)
    expect(caixa.items.some((item) => item.queue === 'projetos')).toBe(true)
  })

  test('sem a configuração das filas, dono e prazo seguem o padrão e a tela avisa', async () => {
    routes['/helpdesk/team/queues'] = { status: 502, body: { error: { code: 'X' } } }
    const caixa = await loadCaixa(request(false))
    expect(caixa.teamConfigPartial).toBe(true)
    expect(caixa.items.length).toBeGreaterThan(0)
  })

  test('Dúvidas das aulas: uma linha por aula com perguntas sem grupo, que leva à triagem', async () => {
    const LESSON = '55555555-5555-4555-8555-555555555555'
    routes['/members/admin/lesson-questions/lessons'] = (query) => ({
      status: 200,
      body: {
        lessons: [
          {
            lessonId: LESSON,
            lessonTitle: 'O laço de repetição',
            courseId: '66666666-6666-4666-8666-666666666666',
            courseTitle: 'Vilão em aliado',
            audience: 'adult',
            total: 5,
            open: 3,
            oldestOpenAt: AT,
          },
          {
            lessonId: '77777777-7777-4777-8777-777777777777',
            lessonTitle: 'Tudo agrupado',
            courseId: '66666666-6666-4666-8666-666666666666',
            courseTitle: 'Vilão em aliado',
            audience: query.audience === 'kids' ? 'kids' : 'adult',
            total: 2,
            open: 0,
            oldestOpenAt: null,
          },
        ],
      },
    })
    const caixa = await loadCaixa(request(false))
    const duvidas = caixa.items.filter((item) => item.queue === 'duvidas')
    expect(duvidas).toHaveLength(1)
    expect(duvidas[0]).toMatchObject({
      key: `duvidas:aula:${LESSON}`,
      title: 'O laço de repetição: 3 dúvidas sem grupo',
      who: 'Vilão em aliado',
      href: `/admin/duvidas?aula=${LESSON}`,
      origin: 'duvida',
    })
    expect(caixa.sources.find((source) => source.id === 'duvidas')?.state).toBe('ok')
  })

  test('o professor: só as dúvidas das aulas, sem as outras filas nem a configuração da equipe', async () => {
    routes['/members/admin/lesson-questions/lessons'] = () => ({
      status: 200,
      body: {
        lessons: [
          {
            lessonId: '55555555-5555-4555-8555-555555555555',
            lessonTitle: 'O laço de repetição',
            courseId: '66666666-6666-4666-8666-666666666666',
            courseTitle: 'Vilão em aliado',
            audience: 'adult',
            total: 5,
            open: 3,
            oldestOpenAt: AT,
          },
        ],
      },
    })
    const caixa = await loadCaixa({ ...request(false), teachingOnly: true })
    expect(calls.map((call) => call.path)).toEqual(['/members/admin/lesson-questions/lessons'])
    expect(caixa.queues.map((queue) => queue.key)).toEqual(['duvidas'])
    expect(caixa.items).toHaveLength(1)
    expect(caixa.teamConfigPartial).toBe(false)
    expect(caixa.help).toBeNull()
  })
})
