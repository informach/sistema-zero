import { expect, mock, test } from 'bun:test'

/**
 * As leituras do Início (`server/home.ts`, Mesa da família, lote 2), num processo próprio
 * (`home-server.test.ts`: os dublês dos módulos do servidor não vazam para o resto da suíte).
 * Prova que cada leitura falha sozinha e vira `{state: 'falhou'}` sem derrubar as outras, que as
 * rotas da criança são chamadas com a sessão do documento e que a falha nunca vira zero.
 */
const THEO = '44444444-aaaa-4444-8444-444444444444'
const LIA = '55555555-aaaa-4555-8555-555555555555'
const SESSAO = '66666666-aaaa-4666-8666-666666666666'
const NOW = new Date('2026-12-15T18:00:00.000Z')
const DIA = 24 * 60 * 60 * 1000

/** As fontes que falham neste caso. */
const falhar = new Set<string>()
let criancas = [
  { id: THEO, name: 'Theo', photoUrl: null },
  { id: LIA, name: 'Lia', photoUrl: null },
]
let cursos: unknown[] = []
let escolas: Record<string, unknown> = {}
const chamadas: { url: string; sessao: string | null }[] = []

const falha = (fonte: string) => falhar.has(fonte)
const json = (fonte: string, body: unknown) =>
  falha(fonte) ? new Response('falhou', { status: 503 }) : Response.json(body)
const resposta = <T>(fonte: string, body: T) =>
  Promise.resolve(falha(fonte) ? { status: 503, body: null } : { status: 200, body })

type Ctx = { params: Promise<{ id: string }> }
function rota(fonte: string, body: (id: string) => unknown) {
  return async (request: Request, context: Ctx) => {
    const { id } = await context.params
    chamadas.push({ url: request.url, sessao: request.headers.get('x-sz-session') })
    if (falhar.has(`${fonte}:${id}`)) return new Response('falhou', { status: 503 })
    return json(fonte, body(id))
  }
}

function dashboard(profileId: string, lessonsCompleted: number) {
  return {
    schemaVersion: 2,
    profileId,
    band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
    tracks: { state: 'unavailable' },
    gamification: { state: 'not_recorded' },
    counts: { badges: 0, coursesInProgress: 1, coursesCompleted: 0, submissions: 0 },
    courses: [
      {
        courseId: '77777777-aaaa-4777-8777-777777777777',
        title: 'Cadê Todo Mundo?',
        currentLesson: 2,
        totalLessons: 3,
        completedLessons: 1,
      },
    ],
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

function thread(id: string, daysAgo: number) {
  return {
    id,
    pending: false,
    status: 'visible',
    createdAt: new Date(NOW.getTime() - daysAgo * DIA).toISOString(),
  }
}

mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({
  headers: async () =>
    new Headers({
      host: 'familia.test',
      'x-forwarded-proto': 'https',
      cookie: 'sz_member_access=abc',
      'x-sz-session': 'forjada',
    }),
}))
mock.module('@/server/creative-tools', () => ({
  getCreativeToolsState: async () => ({ kind: 'ready', session: { id: 'adulto' } }),
}))
mock.module('@/server/session', () => ({ getSession: async () => ({ id: 'adulto' }) }))
mock.module('@/server/family-children', () => ({
  readFamilyChildren: async () => (falha('diretorio') ? null : criancas),
  readFrameChildren: async () =>
    falha('frame')
      ? { temCrianca: true, criancas: [] }
      : {
          temCrianca: criancas.length > 0,
          criancas: criancas.map((child) => ({ ...child, band: null })),
        },
}))
mock.module('@/server/parent-learner-directory', () => ({
  readParentLearnerDirectory: async () => ({ kind: 'unavailable' }),
}))
mock.module('@/server/family-access', () => ({ listFamilyGrantsReadonly: async () => [] }))
mock.module('@/server/guardian-management', () => ({
  parentMuralPedidos: {
    lista: {
      GET: rota('mural', (id) => ({
        profileId: id,
        pedidos:
          id === LIA
            ? [
                {
                  id: '88888888-aaaa-4888-8888-888888888888',
                  titulo: 'Estação Órbita',
                  descricao: null,
                  capa: null,
                  criadoEm: '2026-12-12T12:00:00.000Z',
                },
              ]
            : [],
      })),
    },
  },
  familyConsentChanges: { GET: rota('consents', (id) => ({ profileId: id, changes: [] })) },
  guardianManagement: {
    management: { GET: rota('guardians', () => ({ guardians: [], invitations: [] })) },
  },
  parentLessonNotes: {
    GET: rota('notes', (id) => ({
      profileId: id,
      notes: [
        {
          lessonId: '99999999-aaaa-4999-8999-999999999999',
          lessonTitle: 'A chave muda o curso',
          courseTitle: 'Cadê Todo Mundo?',
          sectionTitle: null,
          kind: 'aprendi',
          text: 'antiga',
          spoken: false,
          updatedAt: '2026-12-01T10:00:00.000Z',
        },
        {
          lessonId: '99999999-aaaa-4999-8999-999999999999',
          lessonTitle: 'A chave muda o curso',
          courseTitle: 'Cadê Todo Mundo?',
          sectionTitle: null,
          kind: 'reflexao',
          text: 'nova',
          spoken: false,
          updatedAt: '2026-12-14T10:00:00.000Z',
        },
      ],
    })),
  },
  parentGames: {
    GET: rota('games', (id) => ({
      profileId: id,
      state: 'available',
      games: [],
      nextCursor: null,
    })),
  },
}))
mock.module('@/server/members', () => ({
  listParentCourses: () => resposta('pais', { viewMode: 'study', courses: cursosPais }),
  listParentCatalog: () => resposta('catalogoPais', { courses: [] }),
  listMyCourses: () =>
    falha('cursos')
      ? Promise.reject(new Error('rede'))
      : resposta('cursos', {
          viewMode: falha('previa') ? 'content_preview' : 'study',
          courses: cursos,
        }),
  listTeacherThreadsReadonly: () =>
    resposta('threads', {
      threads: [
        { id: 'r1', unread: true },
        { id: 'r2', unread: false },
      ],
      nextCursor: null,
    }),
  getTeacherThreadsUnreadReadonly: () => resposta('unread', { count: 1 }),
  listCatalog: () => resposta('catalog', { courses: [{ courseId: 'c1', courseSlug: 'curso' }] }),
  listSavedCoursesReadonly: async () => {
    await esperaDaLista
    return resposta('saved', { courses: [{ courseId: 'c1' }] })
  },
  getMyCourse: (slug: string, options?: { parents: boolean }) => {
    detalhe = { slug, parents: options?.parents }
    aoLerDetalhe?.()
    return resposta('detail', null)
  },
  getCourseNextStepReadonly: () => resposta('nextStep', null),
  getProfileAllowanceReadonly: () => resposta('allowance', { maxProfiles: 3 }),
}))
mock.module('@/server/parent-gate', () => ({
  requireParentGateAccountOnly: <T>(handler: T) => handler,
}))
mock.module('@/server/school-routes', () => ({
  readChildrenSchoolsReadonly: async () => escolas,
  childSchoolRoutes: {
    messages: {
      GET: rota('escola', () => ({
        threads: [
          {
            institutionName: 'Escola Ipê Amarelo',
            className: '5º ano B',
            activityId: 'a1',
            activityTitle: 'A luz do farol',
            messages: [
              { author: 'professor', body: 'antigo', createdAt: '2026-12-01T10:00:00.000Z' },
              { author: 'aluno', body: 'da criança', createdAt: '2026-12-14T10:00:00.000Z' },
              { author: 'professor', body: 'novo', createdAt: '2026-12-10T10:00:00.000Z' },
            ],
          },
        ],
      })),
    },
  },
}))
mock.module('@/server/public-identity', () => ({
  readPublicIdentityReadonly: async () =>
    falha('identidade')
      ? null
      : { nickname: 'Lua', welcomeAudience: 'just_me', nicknameModerated: false, version: 1 },
}))
mock.module('@/server/parent-reads', () => ({
  parentReads: {
    childrenStats: {
      GET: async () =>
        json('stats', {
          children: criancas
            .filter((child) => !falha(`stats:${child.id}`))
            .map((child, index) => dashboard(child.id, index)),
          ...(criancas.some((child) => falha(`stats:${child.id}`))
            ? {
                pendingProfileIds: criancas.filter((c) => falha(`stats:${c.id}`)).map((c) => c.id),
              }
            : {}),
        }),
    },
    parentReportPrefs: {
      GET: async () => json('prefs', { disabled: false, nextSendAt: '2026-12-18T20:00:00.000Z' }),
    },
    parentChildUsage: {
      GET: rota('usage', () => ({
        usage: {
          todaySeconds: 600,
          days: [{ day: '2026-12-15', seconds: 600 }],
          weekSeconds: 600,
          activeDays: 1,
        },
      })),
    },
    parentChildControls: {
      GET: rota('controls', () => ({ controls: { dailyLimitMinutes: 90 } })),
    },
  },
}))
mock.module('@sistemazero/member-shell/routes/live', () => ({
  createLiveRoutes: () => ({
    parentLive: async (request: Request, context: { params: Promise<{ path: string[] }> }) => {
      chamadas.push({ url: request.url, sessao: request.headers.get('x-sz-session') })
      expect((await context.params).path).toEqual(['enrollments'])
      return json('live', { programs: [], cohorts: [], sessions: [], enrollments: [] })
    },
  }),
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {
      bandTracksReadonly: async () =>
        falha('tracks')
          ? null
          : {
              official: trilha ? [{ items: [{ kind: 'course', slug: trilha, done: false }] }] : [],
              free: [],
            },
      getGamificationReadonly: () =>
        resposta('rhythm', {
          streak: { current: 2, best: 4, weekDays: [true, false, true, true, false, false, false] },
        }),
      getChildBandsReadonly: () =>
        resposta('bands', { bands: [{ profileId: THEO, band: 'construtor' }] }),
      listCreationsReadonly: () =>
        resposta('criacoes', {
          items: [
            {
              itemId: 'jogo-velho',
              name: 'Labirinto antigo',
              itemUpdatedAt: '2026-12-01T10:00:00.000Z',
            },
            { itemId: 'apagado', revision: 2, deletedAt: '2026-12-15T10:00:00.000Z' },
            {
              itemId: 'jogo-novo',
              name: 'Labirinto da cozinha',
              itemUpdatedAt: '2026-12-14T23:10:00.000Z',
            },
          ],
          nextCursor: null,
        }),
    },
    hub: {
      listChannels: async (slug: string) => {
        const mural = slug === 'mural-dos-criadores-adulto'
        if (falha(mural ? 'mural-fechado' : 'clube-fechado'))
          return { status: 403, body: { error: { code: 'ACCESS_DENIED' } } }
        if (falha('sessao')) return { status: 403, body: { error: { code: 'FORBIDDEN' } } }
        if (mural) return resposta('mural', { items: [{ id: 'parede', slug: 'parede' }] })
        return resposta('channels', {
          items: [
            { id: 'canal-a', slug: 'dia-a-dia', name: 'Dia a dia em casa' },
            { id: 'canal-b', slug: 'telas', name: 'Telas e aparelhos' },
          ],
        })
      },
      listThreads: (channelId: string) => {
        if (channelId === 'parede')
          return resposta('jogos', {
            items: [
              { ...thread('m1', 1), isShowcase: true },
              { ...thread('m2', 3), isShowcase: true },
              { ...thread('m3', 9), isShowcase: true },
              { ...thread('m4', 1), isShowcase: true, pending: true },
            ],
            hasMore: false,
          })
        return resposta(`threads:${channelId}`, {
          items:
            channelId === 'canal-a'
              ? [thread('a1', 1), thread('a2', 8)]
              : [thread('b1', 1), thread('b2', 2), { ...thread('b3', 1), pending: true }],
          nextCursor: null,
          hasMore: false,
        })
      },
    },
    familyPlans: { readFamilyPlan: async () => ({ state: falha('plano') ? 'unknown' : 'none' }) },
  },
}))

const { homeRequest, readHome } = await import('../../src/server/home')
type Home = Extract<Awaited<ReturnType<typeof readHome>>, { kind: 'inicio' }>

const REQUEST = new Request('https://familia.test/', { headers: { 'x-sz-session': SESSAO } })

async function inicio(): Promise<Home> {
  const home = await readHome(REQUEST, { id: 'adulto' } as never, NOW)
  if (home.kind !== 'inicio') throw new Error(`Esperava o Início, veio ${home.kind}.`)
  return home
}

let trilha: string | null = null
let cursosPais: unknown[] = []
let detalhe: unknown
let esperaDaLista: Promise<void> | undefined
let aoLerDetalhe: (() => void) | undefined
function reset() {
  trilha = null
  esperaDaLista = undefined
  aoLerDetalhe = undefined
  cursosPais = []
  detalhe = null
  falhar.clear()
  chamadas.length = 0
  criancas = [
    { id: THEO, name: 'Theo', photoUrl: null },
    { id: LIA, name: 'Lia', photoUrl: null },
  ]
  cursos = []
  escolas = {}
}

test('tudo lido: cada campo ok, com a sessão do documento em cada rota', async () => {
  reset()
  const home = await inicio()
  expect(home.temCrianca).toBe(true)
  expect(home.recados.threads.state).toBe('ok')
  expect(home.recados.unread).toEqual({ state: 'ok', value: 1 })
  expect(home.catalog.state).toBe('ok')
  expect(home.savedCourses.state).toBe('ok')
  expect(home.tracks.state).toBe('ok')
  expect(home.decisions).toEqual({
    state: 'ok',
    value: { count: 1, items: [expect.objectContaining({ kind: 'mural', profileId: LIA })] },
  })
  expect(home.aparelhos).toEqual([])
  expect(home.rhythm).toEqual({
    state: 'ok',
    value: { weekDays: [true, false, true, true, false, false, false], daysThisWeek: 3 },
  })
  // O canal com mais conversas novas (as que esperam aprovação e as de 8 dias atrás não contam).
  expect(home.community).toEqual({
    state: 'ok',
    value: {
      id: 'canal-b',
      slug: 'telas',
      name: 'Telas e aparelhos',
      newThreads: 2,
      more: false,
      since: new Date(NOW.getTime() - 7 * DIA).toISOString(),
    },
  })
  expect(home.reportPrefs).toEqual({
    state: 'ok',
    value: { disabled: false, nextSendAt: '2026-12-18T20:00:00.000Z' },
  })
  expect(home.workshops?.state).toBe('ok')
  expect(home.vagaParaCrianca).toBe(false)
  expect(home.escola).toBeNull()

  const [theo, lia] = home.children
  if (!theo || !lia) throw new Error('Esperava as duas crianças.')
  expect(theo.band).toBe('construtor')
  // Sem a faixa da leitura própria, vale a do resumo.
  expect(lia.band).toBe('explorador')
  expect(theo.stats.state === 'ok' && theo.stats.value.courses?.[0]?.currentLesson).toBe(2)
  expect(theo.notes.state === 'ok' && theo.notes.value.map((note) => note.text)).toEqual([
    'nova',
    'antiga',
  ])
  expect(theo.usage.state === 'ok' && theo.usage.value.activeDays).toBe(1)
  expect(theo.controls.state === 'ok' && theo.controls.value.dailyLimitMinutes).toBe(90)
  // Os jogos só com UMA criança.
  expect(theo.games).toBeNull()
  expect(chamadas.some((chamada) => chamada.url.endsWith('/games'))).toBe(false)

  expect(chamadas.length).toBeGreaterThan(0)
  expect(chamadas.every((chamada) => chamada.sessao === SESSAO)).toBe(true)
})

const CAMPOS: { fonte: string; campo: (home: Home) => { state: string } | null | undefined }[] = [
  { fonte: 'threads', campo: (home) => home.recados.threads },
  { fonte: 'unread', campo: (home) => home.recados.unread },
  { fonte: 'catalog', campo: (home) => home.catalog },
  { fonte: 'saved', campo: (home) => home.savedCourses },
  { fonte: 'tracks', campo: (home) => home.tracks },
  { fonte: 'rhythm', campo: (home) => home.rhythm },
  { fonte: 'channels', campo: (home) => home.community },
  { fonte: 'frame', campo: (home) => home.decisions },
  { fonte: 'prefs', campo: (home) => home.reportPrefs },
  { fonte: 'live', campo: (home) => home.workshops },
  { fonte: 'stats', campo: (home) => home.children[0]?.stats },
  { fonte: 'notes', campo: (home) => home.children[0]?.notes },
  { fonte: 'usage', campo: (home) => home.children[0]?.usage },
  { fonte: 'controls', campo: (home) => home.children[0]?.controls },
]

test('cada leitura falha sozinha, sem derrubar as outras', async () => {
  for (const { fonte, campo } of CAMPOS) {
    reset()
    falhar.add(fonte)
    const home = await inicio()
    expect({ fonte, state: campo(home)?.state }).toEqual({ fonte, state: 'falhou' })
    // "Minha lista" com itens depende do catálogo (sem ele, não dá para mostrar os cartões).
    for (const outro of CAMPOS)
      if (outro.fonte !== fonte && !(fonte === 'catalog' && outro.fonte === 'saved'))
        expect({ fonte, outro: outro.fonte, state: outro.campo(home)?.state }).toEqual({
          fonte,
          outro: outro.fonte,
          state: 'ok',
        })
  }
})

test('a criança que falha não leva a outra junto', async () => {
  reset()
  falhar.add(`stats:${LIA}`)
  falhar.add(`notes:${THEO}`)
  falhar.add(`usage:${LIA}`)
  const home = await inicio()
  const [theo, lia] = home.children
  expect(theo?.stats.state).toBe('ok')
  expect(lia?.stats.state).toBe('falhou')
  expect(theo?.notes.state).toBe('falhou')
  expect(lia?.notes.state).toBe('ok')
  expect(theo?.usage.state).toBe('ok')
  expect(lia?.usage.state).toBe('falhou')
})

test('a lista com itens e o catálogo fora não viram "Minha lista" vazia', async () => {
  reset()
  falhar.add('catalog')
  expect((await inicio()).savedCourses.state).toBe('falhou')
})

test('o canal que falhou impede dizer "nada novo"; o lido com novidade continua valendo', async () => {
  reset()
  falhar.add('threads:canal-b')
  const home = await inicio()
  expect(home.community.state === 'ok' && home.community.value?.slug).toBe('dia-a-dia')
  reset()
  falhar.add('threads:canal-a')
  falhar.add('threads:canal-b')
  expect((await inicio()).community.state).toBe('falhou')
})

test('uma criança: os jogos são lidos', async () => {
  reset()
  criancas = [{ id: THEO, name: 'Theo', photoUrl: null }]
  const home = await inicio()
  expect(home.children[0]?.games?.state).toBe('ok')
  falhar.add('games')
  expect((await inicio()).children[0]?.games?.state).toBe('falhou')
})

test('sem criança: nada da criança é lido, a vaga do plano decide o cartão', async () => {
  reset()
  criancas = []
  const home = await inicio()
  expect(home.temCrianca).toBe(false)
  expect(home.children).toEqual([])
  expect(home.reportPrefs).toBeNull()
  expect(home.workshops).toBeNull()
  expect(home.decisions).toEqual({ state: 'ok', value: { count: 0, items: [] } })
  expect(home.vagaParaCrianca).toBe(true)
  expect(home.semPlanoConfirmado).toBe(false)
  expect(chamadas).toHaveLength(0)
  // A resposta das boas-vindas, a criação salva por último (sem a apagada) e o Mural da semana.
  expect(home.boasVindas).toBe('just_me')
  expect(home.criacao).toEqual({
    state: 'ok',
    value: {
      itemId: 'jogo-novo',
      name: 'Labirinto da cozinha',
      itemUpdatedAt: '2026-12-14T23:10:00.000Z',
    },
  })
  expect(home.mural).toEqual({
    state: 'ok',
    value: { novos: 2, mais: false, since: new Date(NOW.getTime() - 7 * DIA).toISOString() },
  })
  falhar.add('allowance')
  expect((await inicio()).vagaParaCrianca).toBe(false)
})

test('sem criança: cada leitura própria falha sozinha e nunca vira zero', async () => {
  reset()
  criancas = []
  falhar.add('identidade')
  falhar.add('criacoes')
  falhar.add('mural')
  const home = await inicio()
  expect(home.boasVindas).toBeNull()
  expect(home.criacao).toEqual({ state: 'falhou' })
  expect(home.mural).toEqual({ state: 'falhou' })
  expect(home.recados.threads.state).toBe('ok')
  // Com criança, as preferências continuam disponíveis e a criação não é lida; o Mural, só sem curso em andamento
  // (prancha InicioSemCurso).
  reset()
  const semCurso = await inicio()
  expect([semCurso.boasVindas, semCurso.criacao]).toEqual(['just_me', null])
  expect(semCurso.mural?.state).toBe('ok')
  cursos = [
    {
      courseId: 'c1',
      courseSlug: 'curso',
      title: 'Curso',
      coverImageUrl: null,
      progress: { completedLessons: 2, totalLessons: 5 },
      continueLessonId: 'l3',
    },
  ]
  const emAndamento = await inicio()
  expect(emAndamento.mural).toBeNull()
})

test('só com a escola e sem plano: o Início da escola', async () => {
  reset()
  escolas = { [THEO]: { enrollments: [{ id: 'm1' }] } }
  const home = await inicio()
  expect(home.escola?.map((item) => item.id)).toEqual([THEO])
  // A faixa da leitura das crianças e o recado mais novo da PROFESSORA (o da criança não conta).
  expect(home.escola?.[0]?.band).toBe('construtor')
  expect(home.escola?.[0]?.recado).toEqual({
    state: 'ok',
    value: { body: 'novo', createdAt: '2026-12-10T10:00:00.000Z', className: '5º ano B' },
  })
  expect(chamadas.find((chamada) => chamada.url.endsWith('/escola/recados'))?.sessao).toBe(SESSAO)
  falhar.add('escola')
  expect((await inicio()).escola?.[0]?.recado).toEqual({ state: 'falhou' })
  reset()
  escolas = { [THEO]: { enrollments: [{ id: 'm1' }] } }
  falhar.add('plano')
  expect((await inicio()).escola).toBeNull()
})

test('os cursos: a falha e a prévia', async () => {
  reset()
  falhar.add('cursos')
  expect(await readHome(REQUEST, null, NOW)).toEqual({ kind: 'cursos-falharam' })
  reset()
  falhar.add('previa')
  expect(await readHome(REQUEST, null, NOW)).toEqual({ kind: 'previa', courses: [] })
})

test('o pedido da página leva a sessão do responsável, nunca a que veio no cabeçalho', async () => {
  const request = await homeRequest({
    id: '22222222-aaaa-4222-8222-222222222222',
    status: 'active',
    regularSessionId: SESSAO,
  } as never)
  expect(request.url).toBe('https://familia.test/')
  expect(request.headers.get('x-sz-session')).toBe(SESSAO)
  // Os cabeçalhos do documento seguem junto (o Bun tira o `cookie` do `Request`; as rotas leem a
  // sessão pelo `cookies()` do Next, não pelo pedido).
  expect(request.headers.get('x-forwarded-proto')).toBe('https')
  const anonymous = await homeRequest(null)
  expect(anonymous.headers.get('x-sz-session')).toBeNull()
})

test('o Hub distingue bloqueio explícito, erro de sessão e indisponibilidade por espaço', async () => {
  reset()
  falhar.add('clube-fechado')
  const anual = await inicio()
  expect(anual.community.state).toBe('fechado')
  expect(anual.mural?.state).toBe('ok')
  falhar.add('mural-fechado')
  expect((await inicio()).mural?.state).toBe('fechado')
  reset()
  falhar.add('sessao')
  const sessao = await inicio()
  expect(sessao.community.state).toBe('falhou')
  expect(sessao.mural?.state).toBe('falhou')
  reset()
  falhar.add('channels')
  expect((await inicio()).community.state).toBe('falhou')
})

test('duas compras para responsáveis sem filhos aparecem e a aula em andamento usa a vitrine correta', async () => {
  reset()
  criancas = []
  // A lista só responde quando a retomada começa. Serializar essas leituras trava a prova.
  esperaDaLista = new Promise<void>((resolve) => {
    aoLerDetalhe = resolve
  })
  const item = {
    accessReason: 'direct-purchase',
    courseId: 'pais',
    courseSlug: 'curso-para-pais',
    title: 'Para mim',
    progress: { completedLessons: 0, totalLessons: 3 },
    continueLessonId: null,
  }
  cursosPais = [
    item,
    { ...item, courseId: 'outro', courseSlug: 'segundo', continueLessonId: 'aula2' },
  ]
  const home = await inicio()
  expect(home.myCourses).toHaveLength(2)
  expect(home.nextCourse?.courseId).toBe('outro')
  expect(home.semPlanoConfirmado).toBe(true)
  falhar.add('plano')
  expect((await inicio()).semPlanoConfirmado).toBe(false)
  expect(detalhe).toEqual({ slug: 'segundo', parents: true })
  expect(home.temCrianca).toBe(false)
  expect(home.escola).toBeNull()
})

test('diretório fora não sugere cadastrar de novo e não tira o curso do adulto', async () => {
  reset()
  falhar.add('diretorio')
  cursos = [
    {
      courseId: 'a',
      courseSlug: 'adulto',
      progress: { completedLessons: 0, totalLessons: 2 },
      continueLessonId: null,
    },
  ]
  const home = await inicio()
  expect(home.diretorioFalhou).toBe(true)
  expect(home.vagaParaCrianca).toBe(false)
  expect(home.nextCourse?.courseId).toBe('a')
  expect(home.boasVindas).toBeNull()
})

test('a vitrine para responsáveis indisponível não prova que a família só tem a escola', async () => {
  reset()
  falhar.add('pais')
  const home = await inicio()
  expect(home.cursosParaPaisFalharam).toBe(true)
  expect(home.escola).toBeNull()
  expect(home.children).toHaveLength(2)
})

test('a retomada da aula do adulto vem antes de uma trilha nova no Início', async () => {
  reset()
  criancas = []
  trilha = 'novo'
  cursos = ['novo', 'iniciado'].map((slug, i) => ({
    courseId: slug,
    courseSlug: slug,
    progress: { completedLessons: i, totalLessons: 3 },
    continueLessonId: i ? 'continuar' : null,
  }))
  const home = await inicio()
  expect(home.nextCourse?.courseSlug).toBe('iniciado')
  expect(home.semPlanoConfirmado).toBe(false)
})
