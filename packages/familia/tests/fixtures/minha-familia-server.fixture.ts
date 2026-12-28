import { afterEach, expect, mock, test } from 'bun:test'

/**
 * A leitura da visão geral de Minha família (`server/minha-familia.ts`, Mesa da família, lote 3),
 * num processo próprio (`minha-familia-server.test.ts`: os dublês dos módulos do servidor não
 * vazam para o resto da suíte). Prova que cada leitura falha sozinha e vira `{state: 'falhou'}`
 * sem derrubar as outras, que as rotas da criança recebem a sessão do documento, que a permissão
 * de quem vê decide o que é lido e que a falha nunca vira zero.
 */
const THEO = '44444444-aaaa-4444-8444-444444444444'
const LIA = '55555555-aaaa-4555-8555-555555555555'
const LUA = '11111111-aaaa-4111-8111-111111111111'
const NINA = '22222222-aaaa-4222-8222-222222222222'
const VOCE = '66666666-aaaa-4666-8666-666666666666'
const RAFAEL = '77777777-aaaa-4777-8777-777777777777'
const SESSAO = '33333333-aaaa-4333-8333-333333333333'

/** As fontes que falham neste caso (`fonte` ou `fonte:id`). */
const falhar = new Set<string>()
let diretorio: { kind: string; value?: unknown[] } = { kind: 'ok', value: [] }
let maxProfiles: number | null = 3
const chamadas: { fonte: string; id: string; sessao: string | null }[] = []
let decisoesLidas = 0
let esperarPlano: Promise<void> | undefined
let iniciouDecisoes: (() => void) | undefined

const legado = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  kind: 'legacy_profile',
  profile: {
    id,
    name,
    avatarUrl: null,
    whatsapp: null,
    birthDate: null,
    publicProfileEnabled: false,
    sortOrder: 0,
    identityConfirmed: true,
    ...extra,
  },
})
const guardada = (
  profileId: string,
  label: string,
  role: 'principal' | 'companion',
  permissions: string[],
) => ({
  kind: 'guarded_profile',
  profile: {
    profileId,
    label,
    avatarUrl: null,
    admission: 'ready',
    custodyKind: 'family_account',
    guardian: { role, permissions, authorizationVersion: 1 },
  },
})

function dashboard(profileId: string, lessonsCompleted: number) {
  return {
    schemaVersion: 2,
    profileId,
    band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
    tracks: { state: 'unavailable' },
    gamification: { state: 'not_recorded' },
    counts: { badges: 0, coursesInProgress: 1, coursesCompleted: 0, submissions: 0 },
    week: {
      xpEarned: 0,
      lessonsCompleted,
      quizzesPassed: 0,
      badgesUnlocked: 0,
      submissionsSubmitted: 0,
    },
    skills: { week: [], month: [], highlight: null },
    learningTopics: [],
    limits: { skills: true, topics: true },
  }
}

type Ctx = { params: Promise<{ id: string }> }
function rota(fonte: string, body: (id: string) => unknown) {
  return async (request: Request, context?: Ctx) => {
    const id = context ? (await context.params).id : ''
    chamadas.push({ fonte, id, sessao: request.headers.get('x-sz-session') })
    if (falhar.has(fonte) || falhar.has(`${fonte}:${id}`))
      return new Response('falhou', { status: 503 })
    return Response.json(body(id))
  }
}

const guardas = (id: string) => ({
  profileId: id,
  authorizationVersion: 1,
  guardians: [
    {
      userId: VOCE,
      label: 'Mariana',
      role: 'principal',
      state: 'active',
      current: true,
      permissions: ['read_progress', 'communicate', 'organize_activities', 'manage_consents'],
      authorizationVersion: 1,
      acceptedAt: '2026-11-01T12:00:00.000Z',
    },
    {
      userId: RAFAEL,
      label: 'Rafael',
      role: 'companion',
      state: 'active',
      current: true,
      permissions: ['read_progress'],
      authorizationVersion: 1,
      acceptedAt: id === NINA ? '2026-12-12T12:00:00.000Z' : '2026-12-10T12:00:00.000Z',
    },
  ],
  guardiansNextCursor: null,
  invitations: [],
  invitationsNextCursor: null,
})

mock.module('server-only', () => ({}))
mock.module('@/server/parent-learner-directory', () => ({
  readParentLearnerDirectory: async () => diretorio,
}))
mock.module('@/server/members', () => ({
  getProfileAllowanceReadonly: async () => {
    await esperarPlano
    return falhar.has('allowance')
      ? { status: 503, body: null }
      : { status: 200, body: { maxProfiles } }
  },
  listChildAvatarsReadonly: async (ids: string[]) =>
    falhar.has('avatars')
      ? { status: 503, body: null }
      : {
          status: 200,
          body: {
            avatars: Object.fromEntries(
              ids.map((id) => [id, { photoUrl: id === THEO ? 'https://cdn.test/theo.png' : null }]),
            ),
          },
        },
}))
mock.module('@/server/family-access', () => ({
  listFamilyGrantsReadonly: async (ids: string[]) =>
    Object.fromEntries(
      ids.map((id) => [
        id,
        falhar.has(`grants:${id}`)
          ? null
          : [
              {
                id: '99999999-aaaa-4999-8999-999999999999',
                profileId: id,
                label: 'Computador de casa',
                expiresAt: '2027-02-01T12:00:00.000Z',
                revokedAt: null,
                lastUsedAt: null,
              },
            ],
      ]),
    ),
}))
mock.module('@/server/school-routes', () => ({
  readChildrenSchoolsReadonly: async () => ({
    [LIA]: {
      profileId: LIA,
      enrollments: [{ institutionName: 'Escola Ipê Amarelo', className: '5º ano B' }],
    },
  }),
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {
      getChildBandsReadonly: async (ids: string[]) =>
        falhar.has('bands')
          ? { status: 503, body: null }
          : {
              status: 200,
              body: { bands: ids.map((profileId) => ({ profileId, band: 'construtor' })) },
            },
    },
  },
}))
mock.module('@/server/parent-reads', () => ({
  parentReads: {
    childrenStats: {
      GET: rota('stats', () => ({
        children: [dashboard(THEO, 3), dashboard(LIA, 1), dashboard(LUA, 2), dashboard(NINA, 0)],
      })),
    },
    parentChildControls: {
      GET: rota('controls', (id) => ({
        controls: { dailyLimitMinutes: id === THEO ? 90 : null },
      })),
    },
  },
}))
mock.module('@/server/parent-gate', () => ({
  requireParentGateAccountOnly: <T>(handler: T) => handler,
}))
mock.module('@/server/guardian-management', () => ({
  guardianManagement: { management: { GET: rota('guardians', guardas) } },
}))
mock.module('@/server/pending-decisions', () => ({
  lerRota: async (
    request: Request,
    handler: (request: Request, context: Ctx) => Promise<Response>,
    child: { id: string },
    caminho: string,
  ) => {
    const url = new URL(`/api/familia/children/${child.id}/${caminho}`, request.url)
    const response = await handler(new Request(url, { headers: request.headers }), {
      params: Promise.resolve({ id: child.id }),
    }).catch(() => null)
    return response?.ok ? response.json() : null
  },
  readPendingDecisions: async () => {
    decisoesLidas++
    iniciouDecisoes?.()
    if (falhar.has('decisoes')) return null
    return {
      count: 1,
      items: [{ kind: 'mural', profileId: THEO, name: 'Theo', pedidoId: 'p1', titulo: 'Farol' }],
    }
  },
}))

const { readFamilyOverview, adultosDaCasa } = await import('../../src/server/minha-familia')

const session = {
  id: VOCE,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
} as never
const pedido = () =>
  new Request('https://familia.test/minha-familia/criancas', {
    headers: { 'x-sz-session': SESSAO },
  })
async function ler() {
  const lida = await readFamilyOverview(pedido(), session)
  if (lida.kind !== 'ok') throw new Error(`Visão não lida: ${lida.kind}`)
  return lida.visao
}

afterEach(() => {
  falhar.clear()
  esperarPlano = undefined
  iniciouDecisoes = undefined
  chamadas.length = 0
  decisoesLidas = 0
  maxProfiles = 3
  diretorio = { kind: 'ok', value: [] }
})

test('o perfil de antes: tudo lido, com a sessão do documento nas rotas da criança', async () => {
  diretorio = { kind: 'ok', value: [legado(THEO, 'Theo'), legado(LIA, 'Lia')] }
  const visao = await ler()
  const [theo, lia] = visao.criancas
  expect(theo?.photoUrl).toBe('https://cdn.test/theo.png')
  expect(theo?.band).toBe('construtor')
  expect(theo?.stats?.state === 'ok' && theo.stats.value.week.lessonsCompleted).toBe(3)
  expect(theo?.aparelhos?.state).toBe('ok')
  expect(theo?.limite).toEqual({ state: 'ok', value: 90 })
  expect(lia?.limite).toEqual({ state: 'ok', value: null })
  expect(lia?.escola?.institutionName).toBe('Escola Ipê Amarelo')
  expect(theo?.escola).toBeNull()
  expect(visao.decisoes.state === 'ok' && visao.decisoes.value.length).toBe(1)
  expect(visao.vaga).toEqual({
    kind: 'plano',
    allowance: { kind: 'limited', maxProfiles: 3 },
    usados: 2,
  })
  expect(visao.arquipelago).toBe(true)
  // O perfil de antes não tem outro adulto: a dona dele aparece como principal das duas.
  expect(visao.adultos?.state === 'ok' && visao.adultos.value.map((a) => a.label)).toEqual([
    'Mariana',
  ])
  expect(chamadas.every((chamada) => chamada.sessao === SESSAO)).toBe(true)
  expect(chamadas.some((chamada) => chamada.fonte === 'guardians')).toBe(false)
})

test('cada leitura falha sozinha e nunca vira zero', async () => {
  diretorio = { kind: 'ok', value: [legado(THEO, 'Theo'), legado(LIA, 'Lia')] }
  for (const fonte of [
    'stats',
    `controls:${THEO}`,
    `grants:${LIA}`,
    'decisoes',
    'bands',
    'allowance',
  ])
    falhar.add(fonte)
  const visao = await ler()
  const [theo, lia] = visao.criancas
  expect(theo?.stats).toEqual({ state: 'falhou' })
  expect(theo?.limite).toEqual({ state: 'falhou' })
  expect(lia?.limite).toEqual({ state: 'ok', value: null })
  expect(lia?.aparelhos).toEqual({ state: 'falhou' })
  expect(theo?.aparelhos?.state).toBe('ok')
  expect(theo?.band).toBeNull()
  expect(visao.decisoes).toEqual({ state: 'falhou' })
  expect(visao.vaga).toEqual({ kind: 'plano', allowance: { kind: 'unavailable' }, usados: 2 })
})

test('a guarda nova: cada criança lê só o que a permissão alcança', async () => {
  diretorio = {
    kind: 'ok',
    value: [
      guardada(LUA, 'Lua', 'companion', ['read_progress']),
      guardada(NINA, 'Nina', 'principal', [
        'read_progress',
        'communicate',
        'organize_activities',
        'manage_consents',
      ]),
    ],
  }
  const visao = await ler()
  const [lua, nina] = visao.criancas
  expect(lua?.formato).toBe('guarda')
  expect(lua?.stats?.state).toBe('ok')
  expect(lua?.aparelhos).toBeNull()
  expect(lua?.limite).toBeNull()
  expect(nina?.aparelhos?.state).toBe('ok')
  expect(nina?.limite).toEqual({ state: 'ok', value: null })
  expect(chamadas.filter((c) => c.fonte === 'controls').map((c) => c.id)).toEqual([NINA])
  expect(chamadas.filter((c) => c.fonte === 'guardians').map((c) => c.id)).toEqual([NINA])
  expect(visao.vaga).toEqual({ kind: 'cadastro' })
  expect(visao.arquipelago).toBe(false)
  expect(visao.adultos?.state).toBe('ok')
  if (visao.adultos?.state !== 'ok') throw new Error('adultos')
  expect(visao.adultos.value.map((a) => [a.label, a.voce, a.aceitouEm])).toEqual([
    ['Mariana', true, '2026-11-01T12:00:00.000Z'],
    ['Rafael', false, '2026-12-12T12:00:00.000Z'],
  ])
})

test('sem acompanhar a semana, a criança não lê os números; a falha dos adultos diz que falhou', async () => {
  diretorio = {
    kind: 'ok',
    value: [
      guardada(LUA, 'Lua', 'companion', ['organize_activities']),
      guardada(NINA, 'Nina', 'principal', ['read_progress', 'manage_consents']),
    ],
  }
  falhar.add('guardians')
  const visao = await ler()
  expect(visao.criancas[0]?.stats).toBeNull()
  expect(visao.criancas[0]?.aparelhos?.state).toBe('ok')
  expect(visao.adultos).toEqual({ state: 'falhou' })
  // Só companheira sem ser principal em nenhuma: o resumo dos adultos não se aplica.
  diretorio = { kind: 'ok', value: [guardada(LUA, 'Lua', 'companion', ['read_progress'])] }
  falhar.clear()
  expect((await ler()).adultos).toBeNull()
})

test('o diretório decide a página: login, indisponível e a família sem criança', async () => {
  diretorio = { kind: 'unauthorized' }
  expect(await readFamilyOverview(pedido(), session)).toEqual({ kind: 'login' })
  diretorio = { kind: 'unavailable' }
  expect(await readFamilyOverview(pedido(), session)).toEqual({ kind: 'indisponivel' })
  diretorio = { kind: 'ok', value: [] }
  falhar.add('allowance')
  expect(await readFamilyOverview(pedido(), session)).toEqual({
    kind: 'indisponivel',
    reason: 'allowance',
  })
  falhar.clear()
  const vazia = await ler()
  expect(vazia.criancas).toEqual([])
  expect(vazia.decisoes).toEqual({ state: 'ok', value: [] })
  expect(decisoesLidas).toBe(0)
  expect(chamadas).toEqual([])
})

test('a aula do link segue junto, e os adultos se juntam por pessoa', async () => {
  diretorio = { kind: 'ok', value: [legado(THEO, 'Theo')] }
  const lida = await readFamilyOverview(pedido(), session, '/cursos/cade/aulas/1')
  expect(lida.kind === 'ok' && lida.visao.aluno).toBe('/cursos/cade/aulas/1')
  const adultos = adultosDaCasa(
    { id: VOCE, firstName: 'Mariana' },
    [{ id: THEO, name: 'Theo' }],
    [{ name: 'Nina', view: guardas(NINA) as never }],
  )
  expect(adultos.map((a) => [a.label, a.criancas.map((c) => c.name)])).toEqual([
    ['Mariana', ['Theo', 'Nina']],
    ['Rafael', ['Nina']],
  ])
})

test('a leitura autorizada começa antes do plano, e a página ainda aguarda o limite correto', async () => {
  diretorio = { kind: 'ok', value: [legado(THEO, 'Theo')] }
  let liberar!: () => void
  esperarPlano = new Promise<void>((resolve) => {
    liberar = resolve
  })
  const inicio = new Promise<void>((resolve) => {
    iniciouDecisoes = resolve
  })
  const leitura = ler()
  try {
    await inicio
    expect(decisoesLidas).toBe(1)
    maxProfiles = 4
  } finally {
    liberar()
  }
  expect((await leitura).vaga).toEqual({
    kind: 'plano',
    allowance: { kind: 'limited', maxProfiles: 4 },
    usados: 1,
  })
})
