import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { Inicio } from '../../src/components/familia/home/inicio'
import { SchoolOnlyHome } from '../../src/components/familia/school/school-only-home'
import { FALHOU, type HomeChild, type HomeData, lido } from '../../src/lib/home-data'
import { criancaDeExemplo, semanaDeExemplo } from './home-children'
import { school } from './school-family-data.mjs'

/**
 * O Início da Mesa da família (lote 2) com os componentes reais, nas nove variações das pranchas:
 * `?variacao=decisoes|em-dia|uma-crianca|sem-curso|falha|sem-crianca|escola|celular|celular-em-dia`.
 * Os dados chegam como `readHome` entrega (já lidos); os nomes e números são só exemplo.
 */
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const variacao = new URLSearchParams(window.location.search).get('variacao') ?? 'decisoes'
// Terça, 15 de dezembro, 14h30 em São Paulo ("Boa tarde").
const NOW = new Date('2026-12-15T17:30:00.000Z')
const DIA = 24 * 60 * 60 * 1000
const antes = (dias: number, horas = 0) =>
  new Date(NOW.getTime() - dias * DIA - horas * 3600_000).toISOString()
const depois = (dias: number, hora: number) => {
  const at = new Date(NOW.getTime() + dias * DIA)
  at.setUTCHours(hora + 3, 0, 0, 0)
  return at.toISOString()
}

const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const user = {
  id: '66666666-aaaa-4666-8666-666666666666',
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

function nota(kind: string, text: string, lessonTitle: string, courseTitle: string) {
  return {
    lessonId: '99999999-aaaa-4999-8999-999999999999',
    lessonTitle,
    courseTitle,
    sectionTitle: null,
    kind,
    text,
    spoken: false,
    updatedAt: antes(1),
  } as never
}

const theo = (overrides: Partial<HomeChild> = {}): HomeChild =>
  criancaDeExemplo({
    id: THEO,
    name: 'Theo',
    band: 'explorador',
    notes: lido([
      nota(
        'reflexao',
        'Troquei a cor da chave porque ninguém achava ela.',
        'A chave muda o curso',
        'Cadê Todo Mundo?',
      ),
    ]),
    usage: lido({ todaySeconds: 54 * 60, weekSeconds: 3 * 3600, activeDays: 4, days: [] }),
    controls: lido({ dailyLimitMinutes: 90 } as never),
    ...overrides,
  })

const sofiaStats = (overrides: Partial<ParentDashboard> = {}) =>
  semanaDeExemplo(SOFIA, {
    counts: { badges: 0, coursesInProgress: 2, coursesCompleted: 1, submissions: 1 },
    courses: [
      {
        courseId: '77777777-bbbb-4777-8777-777777777777',
        title: 'A Chave do Farol',
        currentLesson: 3,
        totalLessons: 4,
        completedLessons: 2,
      },
    ],
    skills: {
      week: [
        { skill: 'planejar', count: 2 },
        { skill: 'testar', count: 1 },
      ],
      month: [],
      highlight: null,
    },
    ...overrides,
  } as never)

const sofia = (overrides: Partial<HomeChild> = {}): HomeChild =>
  criancaDeExemplo({
    id: SOFIA,
    name: 'Sofia',
    band: 'inventor',
    stats: lido(sofiaStats()),
    notes: lido([
      nota(
        'previsao',
        'Acho que o contador para porque a conta volta para zero.',
        'O contador',
        'Desafio do Primeiro Jogo',
      ),
    ]),
    usage: lido({ todaySeconds: 107 * 60, weekSeconds: 6 * 3600, activeDays: 5, days: [] }),
    controls: lido({ dailyLimitMinutes: null } as never),
    ...overrides,
  })

const curso = {
  courseId: 'c-vilao',
  courseSlug: 'transformando-o-vilao-em-aliado',
  title: 'Transformando o vilão em aliado',
  coverImageUrl: null,
  progress: { completedLessons: 4, totalLessons: 7 },
  continueLessonId: 'aula-5',
} as never

const catalogo = [
  ['c-vilao', 'transformando-o-vilao-em-aliado', 'Transformando o vilão em aliado', 7],
  ['c-tec', 'tecnologia-para-aprender', 'Tecnologia para aprender a vida toda', 8],
  ['c-autismo', 'frustracoes', 'Como ajudar seu filho autista a lidar com frustrações', 5],
  ['c-fin', 'educacao-financeira', 'Educação financeira', 20],
  ['c-olimp', 'matematica-olimpiadas', 'Como ensinar matemática para olimpíadas', 6],
].map(([courseId, courseSlug, title, lessonsCount]) => ({
  courseId,
  courseSlug,
  title,
  subtitle: null,
  coverImageUrl: null,
  hasAccess: true,
  lessonsCount,
})) as never[]

const salvo = (courseId: string) => ({
  ...(catalogo.find(
    (item) => (item as { courseId: string }).courseId === courseId,
  ) as unknown as object),
  progress: null,
})

const decisoes = lido({
  count: 3,
  items: [
    {
      kind: 'mural',
      profileId: SOFIA,
      name: 'Sofia',
      pedidoId: '88888888-aaaa-4888-8888-888888888888',
      titulo: 'Noite no farol',
    },
    {
      kind: 'aparelho',
      profileId: THEO,
      name: 'Theo',
      title: 'Theo ainda não tem aparelho autorizado.',
      action: 'Preparar acesso',
    },
    { kind: 'autorizacao', profileId: THEO, name: 'Theo', purpose: 'social_publication' },
  ],
} as never)

const recados = {
  threads: lido([
    {
      id: 'r1',
      title: 'Sobre a aula do farol',
      contextType: 'lesson_section',
      lastMessageRole: 'teacher',
      lastMessageAt: antes(1),
      lastMessagePreview: 'Você pode testar a chave antes de publicar o jogo.',
      unread: true,
    },
  ] as never),
  unread: lido(1),
}

const oficinas = lido({
  programs: [],
  cohorts: [
    {
      id: 'turma-theo',
      title: 'Oficina ao vivo',
      course: { title: 'Oficina de jogos' },
      group: false,
      deliveryMode: 'online',
      recordingPolicy: null,
      timeZone: 'America/Sao_Paulo',
    },
    {
      id: 'turma-sofia',
      title: 'Turma exclusiva',
      course: { title: 'Criando fases' },
      group: true,
      deliveryMode: 'online',
      recordingPolicy: 'consent',
      timeZone: 'America/Sao_Paulo',
    },
  ],
  sessions: [
    {
      id: 's1',
      cohortId: 'turma-theo',
      order: 1,
      startsAt: depois(3, 15),
      occurrenceStartsAt: null,
      occurrenceState: 'scheduled',
    },
    {
      id: 's2',
      cohortId: 'turma-sofia',
      order: 1,
      startsAt: depois(5, 10),
      occurrenceStartsAt: null,
      occurrenceState: 'scheduled',
    },
  ],
  enrollments: [
    {
      id: 'e1',
      status: 'active',
      learnerId: THEO,
      cohortId: 'turma-theo',
      recordingConsent: null,
    },
    {
      id: 'e2',
      status: 'active',
      learnerId: SOFIA,
      cohortId: 'turma-sofia',
      recordingConsent: { granted: true },
    },
  ],
} as never)

function base(overrides: Partial<HomeData> = {}): HomeData {
  return {
    kind: 'inicio',
    myCourses: [curso],
    nextCourse: curso,
    course: null,
    next: {
      number: 5,
      lesson: { id: 'aula-5', completed: false, estimatedMinutes: 12 },
    } as never,
    nextStep: 'Testar a frase de acolhimento antes do jantar e contar como foi.',
    nextStepNote: { lessonId: null, updatedAt: antes(4) },
    tracks: lido({ official: [], free: [] } as never),
    catalog: lido(catalogo),
    savedCourses: lido([salvo('c-fin')] as never),
    recados,
    children: [theo(), sofia()],
    temCrianca: true,
    decisions: decisoes,
    aparelhos: [],
    reportPrefs: lido({ disabled: false, nextSendAt: depois(3, 17) }),
    workshops: lido({ programs: [], cohorts: [], sessions: [], enrollments: [] } as never),
    rhythm: lido({
      weekDays: [true, false, true, false, false, false, false],
      daysThisWeek: 2,
    }),
    community: lido({
      id: 'canal-telas',
      slug: 'telas',
      name: 'Telas e aparelhos',
      newThreads: 4,
      more: false,
      since: antes(7),
    }),
    vagaParaCrianca: false,
    boasVindas: null,
    criacao: null,
    mural: null,
    escola: null,
    ...overrides,
  }
}

const SEM_DECISAO = lido({ count: 0, items: [] })

const VARIACOES: Record<string, () => HomeData> = {
  avulso: () => {
    const comprado = {
      courseId: 'c-vilao',
      courseSlug: 'transformando-o-vilao-em-aliado',
      title: 'Transformando o vilão em aliado',
      coverImageUrl: null,
      accessReason: 'direct-purchase',
      access: { accessType: 'course', expiresAt: depois(177, 14) },
      continueLessonId: null,
      progress: { completedLessons: 0, totalLessons: 7 },
    } as const
    return base({
      children: [],
      temCrianca: false,
      decisions: SEM_DECISAO,
      myCourses: [comprado as never],
      semPlanoConfirmado: true,
      community: { state: 'fechado' },
      rhythm: lido({
        weekDays: [false, false, false, false, false, false, false],
        daysThisWeek: 0,
      }),
      recados: { threads: lido([]), unread: lido(0) },
      nextCourse: comprado as never,
      next: null,
      catalog: lido([]),
      savedCourses: lido([]),
    })
  },
  agora: () =>
    base({
      children: [],
      temCrianca: false,
      decisions: SEM_DECISAO,
      boasVindas: 'me_and_child_now',
      propositos: ['acompanhar'],
      vagaParaCrianca: true,
    }),
  adiar: () =>
    base({
      children: [],
      temCrianca: false,
      decisions: SEM_DECISAO,
      boasVindas: 'child_later',
      propositos: ['criar', 'acompanhar'],
      vagaParaCrianca: true,
    }),
  decisoes: () => base(),
  'em-dia': () => base({ decisions: SEM_DECISAO, workshops: oficinas }),
  'uma-crianca': () =>
    base({
      decisions: SEM_DECISAO,
      children: [
        theo({
          games: lido({
            profileId: THEO,
            state: 'available',
            games: [
              {
                id: 'jogo-1',
                title: 'Corrida da chave',
                playId: 'play-1',
                publishedAt: antes(2),
              },
            ],
            nextCursor: null,
          } as never),
        }),
      ],
    }),
  'sem-curso': () =>
    base({
      decisions: SEM_DECISAO,
      workshops: oficinas,
      mural: lido({ novos: 3, mais: false, since: antes(4) }),
      myCourses: [
        { ...(curso as object), progress: { completedLessons: 7, totalLessons: 7 } } as never,
        {
          courseId: 'c-tec',
          courseSlug: 'tecnologia-para-aprender',
          title: 'Tecnologia para aprender a vida toda',
          coverImageUrl: null,
          progress: { completedLessons: 0, totalLessons: 8 },
          continueLessonId: null,
        } as never,
      ],
      nextCourse: null,
      next: null,
      nextStep: null,
      nextStepNote: null,
      children: [
        theo(),
        sofia({
          stats: lido(
            sofiaStats({
              courses: [],
              counts: { badges: 0, coursesInProgress: 0, coursesCompleted: 1, submissions: 1 },
            } as never),
          ),
        }),
      ],
    }),
  falha: () =>
    base({
      decisions: SEM_DECISAO,
      workshops: oficinas,
      children: [theo(), sofia({ stats: FALHOU, usage: FALHOU })],
    }),
  'primeira-vaga': () =>
    base({
      children: [],
      temCrianca: false,
      decisions: SEM_DECISAO,
      boasVindas: 'me_and_child_now',
    }),
  'sem-crianca': () =>
    base({
      children: [],
      temCrianca: false,
      decisions: SEM_DECISAO,
      reportPrefs: null,
      workshops: null,
      savedCourses: lido([salvo('c-fin'), salvo('c-olimp')] as never),
      recados: {
        threads: lido([
          {
            id: 'r2',
            title: 'Sobre a aula 2',
            contextType: 'lesson_section',
            lastMessageRole: 'teacher',
            lastMessageAt: antes(1),
            lastMessagePreview:
              'Recebemos sua dúvida. A explicação complementar entrou nos materiais da aula.',
            unread: true,
          },
        ] as never),
        unread: lido(1),
      },
      rhythm: lido({ weekDays: [true, false, false, false, false, false, false], daysThisWeek: 1 }),
      vagaParaCrianca: true,
      boasVindas: 'just_me',
      criacao: lido({
        itemId: 'labirinto',
        name: 'Labirinto da cozinha',
        itemUpdatedAt: new Date(Date.parse('2026-12-15T00:10:00.000Z')).toISOString(),
      }),
      mural: lido({ novos: 3, mais: false, since: antes(7) }),
    }),
}
VARIACOES.celular = VARIACOES.decisoes as () => HomeData
VARIACOES['celular-em-dia'] = VARIACOES['em-dia'] as () => HomeData

// Cenários da entrada comercial com os dois cursos do Família e dados fictícios.
function entrada(variante: string): HomeData {
  const avulso = variante.startsWith('compra')
  const fim = variante === 'compra-concluida'
  const nova = variante === 'formacao' || variante === 'projeto' || variante === 'cadastro'
  const kids = variante === 'acompanhamento' || variante === 'pedidos'
  const v = {
    courseId: 'vivi',
    courseSlug: 'como-ajudar-seu-filho-autista-nas-frustracoes',
    title: 'Como ajudar seu filho autista a lidar com frustrações e evitar crises',
    coverImageUrl: null,
    progress: { completedLessons: fim ? 5 : nova ? 0 : 2, totalLessons: 5 },
    continueLessonId: fim || nova ? null : 'aula-3',
    accessReason: avulso ? 'direct-purchase' : 'parents',
    access: { accessType: 'course', expiresAt: depois(141, 16) },
  } as HomeData['myCourses'][number]
  const h = {
    ...(curso as object),
    accessReason: avulso ? 'direct-purchase' : 'parents',
    access: { accessType: 'course', expiresAt: depois(163, 9) },
    progress: { completedLessons: 0, totalLessons: 7 },
    continueLessonId: null,
  } as HomeData['myCourses'][number]
  const meus = avulso && variante !== 'compra-dupla' ? [v] : [v, h]
  return base({
    myCourses: meus,
    nextCourse: fim ? null : v,
    next:
      nova || fim
        ? null
        : ({
            number: 3,
            lesson: {
              id: 'aula-3',
              title: 'Antes da crise: de pais reativos a pais estrategistas',
              estimatedMinutes: 12,
              completed: false,
            },
          } as never),
    nextStep:
      nova || fim
        ? null
        : 'Avisar antes de guardar os brinquedos e observar o que ajuda na transição.',
    nextStepNote: nova || fim ? null : { lessonId: null, updatedAt: antes(1) },
    semPlanoConfirmado: avulso,
    catalog: lido(
      meus.map((c) => ({ ...c, hasAccess: true, lessonsCount: c.progress.totalLessons })) as never,
    ),
    savedCourses: lido([]),
    vagaParaCrianca: !avulso && !kids,
    boasVindas: kids
      ? 'me_and_child_now'
      : avulso
        ? null
        : variante === 'cadastro'
          ? 'me_and_child_now'
          : variante === 'projeto'
            ? 'child_later'
            : 'just_me',
    propositos: kids
      ? variante === 'pedidos'
        ? ['acompanhar', 'aprender', 'criar']
        : ['aprender', 'criar', 'acompanhar']
      : avulso
        ? undefined
        : variante === 'cadastro'
          ? ['acompanhar']
          : variante === 'projeto'
            ? ['criar', 'acompanhar']
            : ['aprender'],
    temCrianca: kids,
    children: kids ? [theo(), sofia()] : [],
    decisions: variante === 'pedidos' ? decisoes : SEM_DECISAO,
    recados: { threads: lido([]), unread: lido(0) },
    community: avulso
      ? { state: 'fechado' }
      : lido({
          id: 'telas',
          slug: 'telas',
          name: 'Telas e aparelhos',
          newThreads: 4,
          more: false,
          since: antes(7),
        }),
    rhythm: lido({
      weekDays: [false, !nova, false, false, false, false, false],
      daysThisWeek: nova ? 0 : 1,
    }),
  })
}
for (const nome of [
  'compra',
  'compra-dupla',
  'compra-concluida',
  'formacao',
  'estudar',
  'projeto',
  'cadastro',
  'acompanhamento',
  'pedidos',
]) {
  VARIACOES[nome] = () => entrada(nome)
}

function Fixture() {
  if (variacao === 'escola')
    return (
      <Frame temCrianca criancas={[{ id: THEO, name: 'Theo', band: 'explorador' }]}>
        <SchoolOnlyHome
          apelido="Mariana"
          now={NOW}
          items={[
            {
              id: THEO,
              name: 'Theo',
              photoUrl: null,
              band: 'explorador',
              school: {
                enrollments: (school.enrollments as never[]).map((enrollment) => ({
                  ...(enrollment as object),
                  className: '2º ano B',
                  activities: [
                    {
                      activityId: 'e1',
                      title: 'As plantas que crescem',
                      parentTitle: 'O Jardim Secreto',
                      kind: 'jornada_aula',
                      number: 2,
                      status: 'encerrada',
                      dueAt: null,
                      dueOn: null,
                      mayContinueAtHome: true,
                      receivedAt: antes(1),
                      endedAt: antes(0, 2),
                    },
                    {
                      activityId: 'e2',
                      title: 'O caminho das moedas',
                      parentTitle: 'Moedas no caminho',
                      kind: 'jornada_aula',
                      number: 1,
                      status: 'ativa',
                      dueAt: null,
                      dueOn: '2026-12-19',
                      mayContinueAtHome: true,
                      receivedAt: antes(4),
                      endedAt: null,
                    },
                  ],
                })),
              } as never,
              recado: lido({
                body: 'Theo ajudou a dupla a achar o erro do contador. Vale perguntar como pensou.',
                createdAt: antes(4),
                className: '2º ano B',
              }),
            },
          ]}
        />
      </Frame>
    )
  const home = (VARIACOES[variacao] ?? VARIACOES.decisoes)?.() as HomeData
  return (
    <Frame
      temCrianca={home.temCrianca}
      criancas={home.children.map(({ id, name, band }) => ({ id, name, band }))}
    >
      <Inicio
        viewerId="66666666-aaaa-4666-8666-666666666666"
        home={home}
        now={NOW}
        apelido="Mariana"
        playUrl="https://kids.test/jogar/play-1"
      />
    </Frame>
  )
}

function Frame({
  temCrianca,
  criancas,
  children,
}: {
  temCrianca: boolean
  criancas: { id: string; name: string; band: HomeChild['band'] }[]
  children: React.ReactNode
}) {
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value="/">
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca={temCrianca}
            criancas={criancas}
            nickname="Lua Criadora"
          >
            {children}
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)
