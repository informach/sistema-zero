import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { ageBandSettingsViews } from '@sistemazero/core/band-authoring'
import type { LessonCurriculumRefView } from '@sistemazero/core/learning/curriculum-refs'
import { sha256Hex } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { LessonCurriculumRefsService } from '../../src/application/lesson-curriculum/lesson-curriculum-refs.service'
import { SchoolTeachingService } from '../../src/application/school-teaching/school-teaching.service'
import type {
  OpenableTrackItem,
  PublishedBandTrack,
} from '../../src/domain/band-tracks/band-tracks'
import type { Course, LessonWithContent, ModuleWithLessons } from '../../src/domain/course/course'
import type { SchoolTeachingReader } from '../../src/domain/ports/school-teaching-reader.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { schoolTeachingRoutes } from '../../src/interfaces/http/routes/school-teaching.routes'

// A3 (Sistema Zero Escola, telas do professor): o que quem dá aula lê do Members no app Escola. O
// banco é dublê: aqui se prova a régua da rota, os cursos que aparecem, a numeração, a conclusão da
// própria conta, o "conclui no tablet" e o resumo da Biblioteca Escolar.

const TOKEN = 'internal-token-18-chars!!'
const ESCOLA = '66666666-6666-4666-8666-666666666666'
const PESSOA = '33333333-3333-4333-8333-333333333333'
const id = (prefix: string, n: number) =>
  `${prefix}${prefix}${prefix}${prefix}${prefix}${prefix}${prefix}${prefix}-${prefix}${prefix}${prefix}${prefix}-4${prefix}${prefix}${prefix}-8${prefix}${prefix}${prefix}-${String(n).padStart(12, '0')}`
const CHAVE = id('a', 1) // A Chave do Farol (2D)
const ILHA = id('a', 2) // A Ilha do Farol (3D)
const JARDIM = id('a', 3) // a missão
const FORA = id('a', 4) // curso específico do Família (não é da Jornada)
const MEDIADOR = id('a', 5) // trilha da formação (destino escola)
const aula = (n: number) => id('b', n)

const silent = {
  debug() {},
  info() {},
  warn() {},
  error() {},
  child() {
    return silent
  },
} as unknown as Parameters<typeof buildErrorResponse>[0]['logger']

function course(
  courseId: string,
  title: string,
  extra: Partial<Course> = { origin: 'shared_journey', audience: 'kids' },
): Course {
  return {
    id: courseId,
    version: 1,
    slug: title.toLowerCase().replaceAll(' ', '-'),
    title,
    subtitle: null,
    description: null,
    coverImageUrl: null,
    status: 'published',
    audience: 'kids',
    learner: 'child',
    modality: 'recorded',
    origin: 'shared_journey',
    destination: null,
    metadata: null,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...extra,
  } as Course
}

function outline(courseId: string, lessons: [string, string, boolean?][]): ModuleWithLessons[] {
  return [
    {
      id: randomUUID(),
      courseId,
      title: 'Módulo',
      summary: null,
      sortOrder: 0,
      lessons: lessons.map(([lessonId, title, published = true], index) => ({
        id: lessonId,
        moduleId: 'm',
        courseId,
        slug: lessonId,
        title,
        sortOrder: index,
        estimatedMinutes: 40,
        isPublished: published,
      })),
    },
  ]
}

const COURSES = new Map<string, Course>([
  [CHAVE, course(CHAVE, 'A Chave do Farol')],
  [ILHA, course(ILHA, 'A Ilha do Farol')],
  [JARDIM, course(JARDIM, 'O Jardim Secreto', { status: 'draft' } as Partial<Course>)],
  [FORA, course(FORA, 'Curso dos pais', { origin: 'app_specific', audience: 'adult' })],
  [
    MEDIADOR,
    course(MEDIADOR, 'Mediador de criação', {
      origin: 'app_specific',
      destination: 'escola',
      audience: 'adult',
    }),
  ],
])
const OUTLINES = new Map<string, ModuleWithLessons[]>([
  [
    CHAVE,
    outline(CHAVE, [
      [aula(1), 'O personagem ganha movimento'],
      [aula(9), 'Rascunho', false],
      [aula(2), 'A chave muda o curso'],
      [aula(3), 'A luz do farol'],
    ]),
  ],
  [ILHA, outline(ILHA, [[aula(4), 'A mesma ilha, com profundidade']])],
  [JARDIM, outline(JARDIM, [[aula(5), 'O jardim']])],
  [
    MEDIADOR,
    outline(MEDIADOR, [
      [aula(6), 'O que o aluno aprende criando'],
      [aula(7), 'Perguntar em vez de resolver'],
    ]),
  ],
])

function lessonWithContent(lessonId: string, kinds: string[]): LessonWithContent | null {
  for (const [courseId, modules] of OUTLINES) {
    const lesson = modules[0]?.lessons.find((l) => l.id === lessonId)
    if (lesson)
      return {
        ...lesson,
        courseId,
        blocks: kinds.map((kind, index) => ({
          id: `${lessonId}-${index}`,
          lessonId,
          kind,
          sortOrder: index,
          content: { kind } as never,
        })) as never,
        attachments: [],
      }
  }
  return null
}

/** Um item de trilha (o curso pelo id; a atividade da biblioteca pelo id da atividade). */
function item(kind: 'course' | 'activity', itemId: string, challenge = false): OpenableTrackItem {
  const found = COURSES.get(itemId)
  return {
    kind,
    id: itemId,
    distribution: null,
    slug: found?.slug ?? null,
    title: found?.title ?? 'A sequência dos símbolos',
    subtitle: null,
    coverImageUrl: null,
    ageBand: null,
    challenge,
    activity: kind === 'activity' ? { libraryId: id('c', 1), revisionId: id('c', 3) } : null,
  }
}
const track = (
  trackId: string,
  ageBand: AgeBand,
  items: OpenableTrackItem[],
  nextTrackId: string | null = null,
): PublishedBandTrack => ({
  id: trackId,
  name: `Criação de Jogos · ${ageBand}`,
  objective: 'Fazer o primeiro jogo.',
  areaSlug: 'criacao-de-jogos',
  ageBand,
  nextTrackId,
  goals: ['Usar "se" e "senão".'],
  items,
})
const T_EXPLORADOR = id('d', 1)
const T_CONSTRUTOR = id('d', 2)
const T_VAZIA = id('d', 3)
const TRACKS: PublishedBandTrack[] = [
  track(
    T_EXPLORADOR,
    'explorador',
    [
      item('course', CHAVE),
      // A atividade da Biblioteca Escolar (a escola atribui) e outra de fora dela.
      item('activity', id('c', 2)),
      item('activity', id('c', 9)),
      // A missão em rascunho e o curso de fora da Jornada compartilhada não entram.
      item('course', JARDIM),
      item('course', FORA),
      item('course', ILHA),
    ],
    T_CONSTRUTOR,
  ),
  track(T_VAZIA, 'explorador', [item('course', JARDIM)]),
  track(T_CONSTRUTOR, 'construtor', [item('course', ILHA, true), item('course', CHAVE)]),
]

function variant(audience: 'home' | 'professional', minutes: number, supports: string[]) {
  const ref = () => ({ materialId: randomUUID(), sha256: sha256Hex(randomUUID()) })
  const baseline = { kind: 'project', tool: 'studio', ...ref(), formatVersion: 'a3' }
  const solution = { ...baseline, ...ref() }
  const criterion = 'c0c0c0c0-c0c0-4c0c-8c0c-c0c0c0c0c0c0'
  const step = randomUUID()
  return {
    id: randomUUID(),
    title: audience === 'home' ? 'Em casa' : 'Na escola',
    audience,
    devices: audience === 'home' ? ['desktop'] : ['tablet', 'desktop'],
    format: 'complete',
    authorialContribution: 'O aluno monta a fábrica.',
    requiredChanges: ['Calcular o total dos grupos.'],
    baseline,
    solution,
    estimatedMinutes: minutes,
    prerequisites: [],
    supports,
    alternatives: ['Retomar depois.'],
    steps: [
      {
        id: step,
        title: 'Montar a fábrica',
        learnerDocument: { kind: 'learner_document', ...ref() },
        workspace: {
          kind: 'project',
          tool: 'studio',
          start: { kind: 'material', project: baseline },
          importFromSteps: [],
        },
        criterionIds: [criterion],
        assets: [],
      },
      {
        id: randomUUID(),
        title: 'Testar',
        learnerDocument: { kind: 'learner_document', ...ref() },
        workspace: { kind: 'playtest', projectStepId: step },
        criterionIds: [criterion],
        assets: [],
      },
    ],
  }
}

function libraryContent() {
  const criterion = 'c0c0c0c0-c0c0-4c0c-8c0c-c0c0c0c0c0c0'
  const ref = () => ({ materialId: randomUUID(), sha256: sha256Hex(randomUUID()) })
  return {
    title: 'Grupos que multiplicam',
    description: 'Monta uma fábrica que separa itens em grupos iguais e confere o total.',
    objectives: [
      { id: randomUUID(), observableResult: 'A fábrica confere.', criterionIds: [criterion] },
    ],
    criteria: [
      {
        id: criterion,
        statement: 'O total sai do cálculo.',
        verification: 'native_check',
        scope: 'artifact',
        requiresAuthorialChange: true,
        ruleRef: 'a3-rule',
      },
    ],
    skillsPracticed: ['testar-e-corrigir'],
    curricularReferences: [
      { framework: 'BNCC', code: 'EF05MA08', sourceDocument: 'bncc' },
      { framework: 'BNCC', code: 'EF05MA08', sourceDocument: 'bncc-2' },
    ],
    startingInstructions: 'Escolhe o cenário, completa o cálculo dos grupos e testa a fábrica.',
    playtestProcedure: ['Testar com 3 × 4.', 'Testar com um caso novo.'],
    homeGuide: { kind: 'home_guide', ...ref() },
    professionalGuide: { kind: 'professional_guide', ...ref() },
    variants: [
      variant('home', 20, ['Só em casa.']),
      variant('professional', 40, ['Grupos já desenhados.']),
      variant('professional', 35, ['Grupos já desenhados.', 'Leitura em voz alta.']),
    ],
  }
}

function montar(
  opts: {
    /** O guia da faixa Explorador (um curso no ar, ou nenhum). */
    guide?: string | null
    /** Revisão do C3: o modo da fonte global das criações (sem a porta, o antigo). */
    creationSource?: 'legacy' | 'frozen' | 'canonical'
  } = {},
) {
  const completedAsked: Array<{ accountId: string; lessonIds: string[] }> = []
  const reader: SchoolTeachingReader = {
    adultCompletions: async (accountId, lessonIds) => {
      completedAsked.push({ accountId, lessonIds: [...lessonIds] })
      // A conta de quem pede concluiu a aula 1 e a primeira da formação.
      return new Map(
        accountId === PESSOA
          ? ([
              [aula(1), new Date('2027-02-01T12:00:00.000Z')],
              [aula(6), new Date('2027-02-02T12:00:00.000Z')],
            ].filter(([lesson]) => lessonIds.includes(lesson as string)) as [string, Date][])
          : [],
      )
    },
    libraryActivities: async (slug) => ({
      library:
        slug === 'biblioteca-escolar'
          ? { id: id('c', 1), title: 'Biblioteca Escolar', description: null }
          : null,
      activities:
        slug === 'biblioteca-escolar'
          ? [
              {
                activityId: id('c', 2),
                revisionId: id('c', 3),
                title: 'Grupos que multiplicam',
                content: libraryContent(),
              },
              // Revisão fora do esquema de agora: fica fora do catálogo.
              { activityId: id('c', 4), revisionId: id('c', 5), title: 'Torta', content: {} },
            ]
          : [],
    }),
    lessonCourses: async (lessonIds) =>
      new Map(
        lessonIds.flatMap((lesson) => (lesson === aula(1) ? [[lesson, CHAVE]] : [])) as [
          string,
          string,
        ][],
      ),
    courseMarks: async (courseIds) =>
      new Map(
        courseIds.includes(CHAVE)
          ? [
              [
                CHAVE,
                { bnccCodes: ['EF03CO01'], socioSkills: ['persistir-diante-do-erro' as const] },
              ],
            ]
          : [],
      ),
  }
  const refs = new Map<string, LessonCurriculumRefView[]>([
    [aula(3), [{ code: 'EF05CO04', text: 'Criar e simular algoritmos.', position: 0 }]],
  ])
  const service = new SchoolTeachingService({
    tracks: {
      published: async (audience) => (audience === 'kids' ? TRACKS : []),
      byIds: async (ids) => TRACKS.filter((t) => ids.includes(t.id)),
    },
    bands: {
      bands: async () =>
        ageBandSettingsViews(
          new Map(
            opts.guide === null
              ? []
              : [['explorador', { guideCourseId: opts.guide ?? MEDIADOR } as never]],
          ),
        ),
      areas: async () =>
        [
          { slug: 'criacao-de-jogos', name: 'Criação de Jogos', archived: false },
          { slug: 'matematica', name: 'Matemática', archived: false },
        ] as never,
    },
    courses: {
      findCoursesByIds: async (ids) =>
        ids.flatMap((courseId) => (COURSES.get(courseId) ? [COURSES.get(courseId) as Course] : [])),
      findOutlinesByCourseIds: async (ids) =>
        new Map(
          ids.flatMap((courseId) =>
            OUTLINES.has(courseId) ? [[courseId, OUTLINES.get(courseId) ?? []]] : [],
          ) as [string, ModuleWithLessons[]][],
        ),
      listPublishedCourses: async () => [...COURSES.values()].filter((c) => c.audience === 'adult'),
      // C2: o quiz e o Estúdio concluem no tablet (aula 1); C2b: o desenho do Pinta também (aula 3).
      // C3: as duas fecham para quem entrou com o perfil da família.
      findLessonWithContent: async (lessonId) =>
        lessonWithContent(
          lessonId,
          lessonId === aula(3)
            ? ['video', 'studio', 'pinta']
            : lessonId === aula(1)
              ? ['video', 'quiz', 'studio']
              : ['video'],
        ),
    },
    // As partes gravadas, sem critério de conclusão.
    content: {
      getStructure: async (lessonId) =>
        ({
          revision: `r-${lessonId}`,
          sections: [1, 2].map((n) => ({
            id: `${lessonId}-parte-${n}`,
            title: `Parte ${n}`,
            intent: 'application',
            objective: '',
            blockIds: [`${lessonId}-0`],
            workspaceBlockId: null,
            externalTool: null,
          })),
        }) as never,
    },
    refs: new LessonCurriculumRefsService({
      repository: {
        list: async () => null,
        replace: async () => null,
        listMany: async (ids) => new Map([...refs].filter(([lesson]) => ids.includes(lesson))),
      },
      clock: () => new Date(),
    }),
    reader,
    ...(opts.creationSource
      ? { creationSource: { mode: async () => opts.creationSource ?? 'legacy' } }
      : {}),
  })
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger: silent })
      set.status = status
      return body
    })
    .use(schoolTeachingRoutes({ service, internalToken: TOKEN }))
  const pedir = (
    method: 'GET' | 'POST',
    path: string,
    headers: Record<string, string>,
    body?: unknown,
  ) =>
    app.handle(
      new Request(`http://local/members/school${path}`, {
        method,
        headers: { 'content-type': 'application/json', 'x-internal-token': TOKEN, ...headers },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  return { pedir, completedAsked }
}

const ESCOLA_APP = {
  'x-auth-user-id': PESSOA,
  'x-auth-app': 'escola',
  'x-auth-institutions': `${ESCOLA}:escola:professor`,
}

describe('A3: o que quem dá aula lê do Members no app Escola', () => {
  test('U3: as trilhas da faixa, com as aulas, as marcações, os desafios, o guia e a conclusão da conta', async () => {
    const { pedir, completedAsked } = montar()
    const res = await pedir('GET', '/band-tracks?band=explorador', ESCOLA_APP)
    expect([res.status, res.headers.get('cache-control')]).toEqual([200, 'private, no-store'])
    const body = await res.json()
    expect(body.band).toBe('explorador')
    // Só a área em uso; a trilha sem item que a escola abre não aparece.
    expect(body.areas).toEqual([{ slug: 'criacao-de-jogos', name: 'Criação de Jogos' }])
    expect(body.tracks.map((t: { id: string }) => t.id)).toEqual([T_EXPLORADOR])
    const items = body.tracks[0].items as {
      kind: string
      id: string
      done: boolean
      schoolLibrary: boolean
      bnccCodes: string[]
      socioSkills: string[]
      lessons: { number: number; title: string; completedAt: string | null }[] | null
    }[]
    // O rascunho e o curso de fora da Jornada compartilhada ficam de fora.
    expect(items.map((i) => [i.kind, i.id])).toEqual([
      ['course', CHAVE],
      ['activity', id('c', 2)],
      ['activity', id('c', 9)],
      ['course', ILHA],
    ])
    const chave = items[0]
    expect(chave?.lessons?.map((l) => [l.number, l.title, l.completedAt])).toEqual([
      [1, 'O personagem ganha movimento', '2027-02-01T12:00:00.000Z'],
      [2, 'A chave muda o curso', null],
      [3, 'A luz do farol', null],
    ])
    expect(chave?.done).toBe(false)
    // A BNCC do curso e a das aulas, sem repetir; as competências do curso.
    expect(chave?.bnccCodes).toEqual(['EF03CO01', 'EF05CO04'])
    expect(chave?.socioSkills).toEqual(['persistir-diante-do-erro'])
    expect(items.map((i) => i.schoolLibrary)).toEqual([false, true, false, false])
    // Os desafios: os itens marcados nas trilhas seguintes da faixa à frente.
    expect(body.challenges.band).toBe('construtor')
    expect(
      body.challenges.items.map((i: { id: string; trackId: string }) => [i.id, i.trackId]),
    ).toEqual([[ILHA, T_CONSTRUTOR]])
    expect(body.guide).toEqual({ slug: 'mediador-de-criação', title: 'Mediador de criação' })
    // Só a conta de quem pede, só as aulas publicadas dos cursos que a escola atribui.
    expect(completedAsked).toEqual([
      { accountId: PESSOA, lessonIds: [aula(1), aula(2), aula(3), aula(4)] },
    ])
  })

  test('U3: a faixa sem trilha, sem desafio e sem guia é a vista vazia; a Realizador e a faixa torta não', async () => {
    const { pedir } = montar({ guide: null })
    const vazia = await (await pedir('GET', '/band-tracks?band=faisca', ESCOLA_APP)).json()
    expect(vazia).toEqual({ band: 'faisca', areas: [], tracks: [], challenges: null, guide: null })
    for (const band of ['realizador', 'adulto'])
      expect((await pedir('GET', `/band-tracks?band=${band}`, ESCOLA_APP)).status).toBe(400)
    expect((await pedir('GET', '/band-tracks', ESCOLA_APP)).status).not.toBe(200)
  })

  test('o cartão da aula: número, BNCC, a conclusão da conta e se conclui no tablet da escola', async () => {
    const { pedir } = montar()
    const res = await pedir('POST', '/lessons', ESCOLA_APP, {
      lessonIds: [aula(3), aula(1), aula(3).toUpperCase(), aula(9), aula(6)],
    })
    expect(res.status).toBe(200)
    const { lessons } = await res.json()
    // A aula em rascunho e a da formação (fora da Jornada) não têm cartão.
    expect(lessons).toEqual([
      {
        lessonId: aula(3),
        courseId: CHAVE,
        courseSlug: 'a-chave-do-farol',
        courseTitle: 'A Chave do Farol',
        title: 'A luz do farol',
        number: 3,
        minutes: 40,
        refs: [{ code: 'EF05CO04', text: 'Criar e simular algoritmos.' }],
        completedAt: null,
        // C2b: o desenho do Pinta da aula abriu ao crachá (o teste ainda dizia o contrário do C2).
        tabletCompletion: true,
        // C3: com o perfil da família o Estúdio e o Pinta da aula não guardam no tablet.
        familyProfileTabletCompletion: false,
      },
      {
        lessonId: aula(1),
        courseId: CHAVE,
        courseSlug: 'a-chave-do-farol',
        courseTitle: 'A Chave do Farol',
        title: 'O personagem ganha movimento',
        number: 1,
        minutes: 40,
        refs: [],
        completedAt: '2027-02-01T12:00:00.000Z',
        // C2: quiz e Estúdio pelos gravadores nativos: conclui no tablet pela regra da aula.
        tabletCompletion: true,
        // C3: com o perfil da família o Estúdio da aula não guarda no tablet: a entrega fecha.
        familyProfileTabletCompletion: false,
      },
    ])
    expect((await pedir('POST', '/lessons', ESCOLA_APP, { lessonIds: [] })).status).not.toBe(200)
    const muitas = Array.from({ length: 21 }, (_, i) => aula(100 + i))
    expect((await pedir('POST', '/lessons', ESCOLA_APP, { lessonIds: muitas })).status).not.toBe(
      200,
    )
  })

  test('revisão do C3: o cartão segue o modo da fonte global para quem entra com o perfil da família', async () => {
    const cards = async (creationSource: 'legacy' | 'frozen' | 'canonical') => {
      const res = await montar({ creationSource }).pedir('POST', '/lessons', ESCOLA_APP, {
        lessonIds: [aula(3), aula(1)],
      })
      return ((await res.json()) as { lessons: Record<string, unknown>[] }).lessons.map(
        ({ lessonId, tabletCompletion, familyProfileTabletCompletion }) => ({
          lessonId,
          tabletCompletion,
          familyProfileTabletCompletion,
        }),
      )
    }
    for (const mode of ['legacy', 'frozen'] as const)
      expect(await cards(mode)).toEqual([
        { lessonId: aula(3), tabletCompletion: true, familyProfileTabletCompletion: false },
        { lessonId: aula(1), tabletCompletion: true, familyProfileTabletCompletion: false },
      ])
    // Fonte canônica: o perfil da família guarda os rascunhos da aula; a régua é a mesma da aula.
    expect(await cards('canonical')).toEqual([
      { lessonId: aula(3), tabletCompletion: true, familyProfileTabletCompletion: true },
      { lessonId: aula(1), tabletCompletion: true, familyProfileTabletCompletion: true },
    ])
  })

  test('a Biblioteca Escolar: o resumo da versão da escola, sem a revisão fora do esquema', async () => {
    const { pedir } = montar()
    const body = await (await pedir('GET', '/library', ESCOLA_APP)).json()
    expect(body.library).toEqual({ id: id('c', 1), title: 'Biblioteca Escolar', description: null })
    expect(body.activities).toEqual([
      {
        activityId: id('c', 2),
        revisionId: id('c', 3),
        title: 'Grupos que multiplicam',
        description: 'Monta uma fábrica que separa itens em grupos iguais e confere o total.',
        // As versões profissionais: a mais curta, os aparelhos e os apoios sem repetir.
        minutes: 35,
        devices: ['tablet', 'desktop'],
        startingInstructions: 'Escolhe o cenário, completa o cálculo dos grupos e testa a fábrica.',
        playtest: ['Testar com 3 × 4.', 'Testar com um caso novo.'],
        supports: ['Grupos já desenhados.', 'Leitura em voz alta.'],
        curricularCodes: ['EF05MA08'],
      },
    ])
  })

  test('a formação: só os cursos do destino escola, com as aulas e a conclusão da conta', async () => {
    const { pedir } = montar()
    const body = await (await pedir('GET', '/formation', ESCOLA_APP)).json()
    expect(body.courses).toEqual([
      {
        courseId: MEDIADOR,
        slug: 'mediador-de-criação',
        title: 'Mediador de criação',
        subtitle: null,
        description: null,
        lessons: [
          {
            lessonId: aula(6),
            title: 'O que o aluno aprende criando',
            completedAt: '2027-02-02T12:00:00.000Z',
          },
          { lessonId: aula(7), title: 'Perguntar em vez de resolver', completedAt: null },
        ],
      },
    ])
  })

  test('a régua: outro app, sem vínculo de equipe, aluno, perfil, Kids e suporte não leem', async () => {
    const { pedir, completedAsked } = montar()
    for (const headers of [
      { ...ESCOLA_APP, 'x-auth-app': 'familia' },
      { 'x-auth-user-id': PESSOA, 'x-auth-app': 'escola' },
      { ...ESCOLA_APP, 'x-auth-institutions': `${ESCOLA}:escola:aluno` },
      { ...ESCOLA_APP, 'x-auth-account-id': PESSOA },
      { ...ESCOLA_APP, 'x-auth-kids-context': 'parent' },
      { ...ESCOLA_APP, 'x-auth-impersonator-id': '44444444-4444-4444-8444-444444444444' },
      { ...ESCOLA_APP, 'x-auth-impersonation-mode': 'read' },
    ])
      for (const [method, path, body] of [
        ['GET', '/band-tracks?band=explorador', undefined],
        ['POST', '/lessons', { lessonIds: [aula(1)] }],
        ['GET', '/library', undefined],
        ['GET', '/formation', undefined],
      ] as const)
        expect({ path, status: (await pedir(method, path, headers, body)).status }).toEqual({
          path,
          status: 403,
        })
    expect(
      (await pedir('GET', '/band-tracks?band=explorador', { 'x-auth-app': 'escola' })).status,
    ).toBe(401)
    expect(
      (await pedir('GET', '/library', { ...ESCOLA_APP, 'x-internal-token': 'outro' })).status,
    ).not.toBe(200)
    expect((await pedir('GET', '/band-tracks?band=Faisca!', ESCOLA_APP)).status).not.toBe(200)
    expect(completedAsked).toEqual([])
  })
})
