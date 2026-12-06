import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * A4: as páginas do curso e da aula no Escola, chamadas como função (sem Next). A borda é dublê (o
 * `gatewayFetchReadonly` falso) e o portão registra a área e o `next` que cada página manda. Aqui
 * se prova o que cada página faz com cada resposta do Members: o curso e a aula abertos, a recusa
 * (sem a licença), a trava da Jornada, a trava da aula anterior, o endereço movido (J7) e o 404.
 */
// A env do member-shell (o `getEnv` da página da aula): só o segredo de dev, sem `.env`.
process.env.JWT_HS256_SECRET ??= 'segredo-de-teste-da-a4-com-32-caracteres'
const ESCOLA = '11111111-1111-4111-8111-111111111111'
const AULA_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001'
const AULA_2 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002'
type Reply = { status: number; body: unknown }
const calls: Array<{ path: string; opts: Record<string, unknown> }> = []
let replies: Record<string, Reply> = {}
const shellMock = {
  shell: {
    gateway: {
      gatewayFetchReadonly: async (path: string, opts: Record<string, unknown> = {}) => {
        calls.push({ path, opts })
        return replies[path] ?? { status: 404, body: null }
      },
    },
    members: { getLesson: async () => null, openLessonStudio: async () => null },
    session: { getSession: async () => null },
  },
}
const gates: Array<[string, string | undefined]> = []
const user = {
  id: '22222222-2222-4222-8222-222222222222',
  email: 'paula@escola.test',
  firstName: 'Paula',
  lastName: 'Ribeiro',
  role: 'customer',
  status: 'active',
  app: 'escola',
  institutions: [],
}
const escolaMock = {
  requireEscolaSection: async (section: string, next?: string) => {
    gates.push([section, next])
    return { state: 'ok', user, link: { institutionId: ESCOLA, role: 'professor' } }
  },
  readSchoolUnit: async () => null,
}
mock.module('server-only', () => ({}))
mock.module('@/server/shell', () => shellMock)
mock.module('../src/server/shell', () => shellMock)
mock.module('@/server/escola', () => escolaMock)
mock.module('../src/server/escola', () => escolaMock)
mock.module('next/headers', () => ({
  headers: async () => new Headers({ 'user-agent': 'Mozilla/5.0 Chrome/131.0' }),
}))
// O `mock.module` de um arquivo vale no processo inteiro do `bun test`, e o registro do módulo
// guarda os nomes do primeiro dublê: um dublê sem `notFound` e `redirect` quebrava o arquivo
// seguinte que os importa. Por isso o dublê leva todos os nomes do módulo de verdade e é
// devolvido ao terminar (a receita do community-kids).
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (to: string) => {
    throw new Error(`NEXT_REDIRECT ${to}`)
  },
  useRouter: () => ({ refresh() {}, push() {}, replace() {} }),
  usePathname: () => '/jornada',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})

const { default: JornadaCursoPage } = await import('../src/app/(escola)/jornada/cursos/[slug]/page')
const { default: FormacaoCursoPage } = await import(
  '../src/app/(escola)/formacao/cursos/[slug]/page'
)
const { default: FormacaoAulaPage } = await import(
  '../src/app/(escola)/formacao/cursos/[slug]/aulas/[lessonId]/page'
)
const { default: JornadaAulaPage } = await import(
  '../src/app/(escola)/jornada/cursos/[slug]/aulas/[lessonId]/page'
)

const ok = (body: unknown): Reply => ({ status: 200, body })
const course = (slug: string) => ({
  viewMode: 'study',
  ratingState: 'known',
  accessPeriod: null,
  slug,
  title: 'Mediador de criação',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  access: { accessType: 'all_courses', expiresAt: null },
  progress: { completedLessons: 1, totalLessons: 2, percent: 50, lastCompletedAt: null },
  continueLessonId: AULA_2,
  myRating: null,
  salesPageUrl: null,
  modules: [
    {
      id: 'modulo',
      title: 'Perguntar',
      summary: null,
      sortOrder: 0,
      chest: null,
      lessons: [
        {
          id: AULA_1,
          slug: 'a1',
          title: 'Aula 1',
          sortOrder: 0,
          estimatedMinutes: 10,
          completed: true,
          locked: false,
        },
        {
          id: AULA_2,
          slug: 'a2',
          title: 'Aula 2',
          sortOrder: 1,
          estimatedMinutes: 12,
          completed: false,
          locked: false,
        },
      ],
    },
  ],
})
const lesson = (id: string) => ({
  id,
  slug: 'a',
  courseSlug: 'mediador-de-criacao',
  moduleId: 'modulo',
  title: 'Aula',
  completed: false,
  positionSeconds: 42,
  estimatedMinutes: 12,
  attachments: [],
  blocks: [],
})
const params = <T>(value: T) => ({ params: Promise.resolve(value) })
async function thrown(promise: Promise<unknown>): Promise<string> {
  try {
    await promise
    return 'sem erro'
  } catch (error) {
    return (error as Error).message
  }
}
const coursePath = (slug: string) => `/members/courses/${slug}`
const lessonPath = (slug: string, id: string) => `/members/courses/${slug}/lessons/${id}`

beforeEach(() => {
  calls.length = 0
  gates.length = 0
  replies = {}
})

describe('A4: a página do curso', () => {
  test('abre o curso pela leitura adulta do Members e manda o próprio endereço ao portão', async () => {
    replies = { [coursePath('mediador-de-criacao')]: ok(course('mediador-de-criacao')) }
    const element = (await JornadaCursoPage(params({ slug: 'mediador-de-criacao' }))) as {
      props: { data: { state: string; section: string } }
    }
    expect(element.props.data.state).toBe('ok')
    expect(element.props.data.section).toBe('jornada')
    expect(gates).toEqual([['jornada', '/jornada/cursos/mediador-de-criacao']])
    expect(calls).toEqual([
      { path: '/members/courses/mediador-de-criacao', opts: { query: { audience: 'adult' } } },
    ])
  })

  test('403 (sem a licença do professor) e 423 (a Jornada ainda não abriu) viram texto', async () => {
    replies = {
      [coursePath('trilha')]: { status: 403, body: { error: { code: 'ACCESS_DENIED' } } },
    }
    const forbidden = (await JornadaCursoPage(params({ slug: 'trilha' }))) as {
      props: { data: { state: string } }
    }
    expect(forbidden.props.data.state).toBe('forbidden')
    replies = {
      [coursePath('trilha')]: {
        status: 423,
        body: { careerLock: { curriculum: { role: 'base3d', level: 'noob' } } },
      },
    }
    const locked = (await JornadaCursoPage(params({ slug: 'trilha' }))) as {
      props: { data: { state: string; lock: { title: string; message: string } } }
    }
    expect(locked.props.data.state).toBe('locked')
    expect(locked.props.data.lock.message).toBe(
      'Conclua o curso 2D da trilha para começar a versão 3D.',
    )
  })

  test('a cópia antiga mudou (J7): vai para o curso da Jornada na mesma área; 404 e slug torto', async () => {
    replies = {
      [coursePath('a-chave-adulto')]: {
        status: 409,
        body: { error: { code: 'COURSE_MOVED' }, moved: { courseSlug: 'a-chave' } },
      },
    }
    expect(await thrown(JornadaCursoPage(params({ slug: 'a-chave-adulto' })))).toBe(
      'NEXT_REDIRECT /jornada/cursos/a-chave',
    )
    expect(await thrown(JornadaCursoPage(params({ slug: 'nao-existe' })))).toBe('NEXT_NOT_FOUND')
    expect(await thrown(JornadaCursoPage(params({ slug: '../pais' })))).toBe('NEXT_NOT_FOUND')
    expect(calls.map((call) => call.path)).toEqual([
      '/members/courses/a-chave-adulto',
      '/members/courses/nao-existe',
    ])
  })
})

describe('A4: a página da aula', () => {
  test('abre o player com a conta da professora, o curso da área e a próxima aula', async () => {
    replies = {
      [coursePath('mediador-de-criacao')]: ok(course('mediador-de-criacao')),
      [lessonPath('mediador-de-criacao', AULA_1)]: ok(lesson(AULA_1)),
    }
    const element = (await FormacaoAulaPage(
      params({ slug: 'mediador-de-criacao', lessonId: AULA_1 }),
    )) as {
      props: {
        audience: string
        session: { id: string }
        children: { props: Record<string, unknown> }
      }
    }
    // O Pinta da aula guarda na conta adulta (o mesmo do Família).
    expect(element.props.audience).toBe('adult')
    expect(element.props.session.id).toBe(user.id)
    const player = element.props.children.props
    expect(player.courseHref).toBe('/formacao/cursos/mediador-de-criacao')
    expect(player.nextLessonHref).toBe(`/formacao/cursos/mediador-de-criacao/aulas/${AULA_2}`)
    expect(player.viewerId).toBe(user.id)
    expect(player.viewerWatermark).toBe('paula@escola.test')
    expect(player.viewerName).toBe('Paula Ribeiro')
    expect((player.lesson as { positionSeconds: number }).positionSeconds).toBe(42)
    expect(gates).toEqual([['formacao', `/formacao/cursos/mediador-de-criacao/aulas/${AULA_1}`]])
    expect(calls.map((call) => [call.path, call.opts])).toEqual([
      ['/members/courses/mediador-de-criacao', { query: { audience: 'adult' } }],
      [lessonPath('mediador-de-criacao', AULA_1), { query: { audience: 'adult' } }],
    ])
  })

  test('na última aula não há próxima; a aula travada pela anterior é um recado, não erro', async () => {
    replies = {
      [coursePath('mediador-de-criacao')]: ok(course('mediador-de-criacao')),
      [lessonPath('mediador-de-criacao', AULA_2)]: ok(lesson(AULA_2)),
    }
    const last = (await JornadaAulaPage(
      params({ slug: 'mediador-de-criacao', lessonId: AULA_2 }),
    )) as { props: { children: { props: Record<string, unknown> } } }
    expect(last.props.children.props.nextLessonHref).toBeNull()
    replies = {
      [coursePath('mediador-de-criacao')]: ok(course('mediador-de-criacao')),
      [lessonPath('mediador-de-criacao', AULA_2)]: { status: 423, body: null },
    }
    const locked = (await JornadaAulaPage(
      params({ slug: 'mediador-de-criacao', lessonId: AULA_2 }),
    )) as { props: { title: string; href: string } }
    expect(locked.props.title).toBe('Aula bloqueada')
    expect(locked.props.href).toBe('/jornada/cursos/mediador-de-criacao')
  })

  test('sem a licença (403) o recado diz o porquê; a aula da cópia antiga vai pelo mapa (J7)', async () => {
    replies = {
      [coursePath('trilha')]: { status: 403, body: null },
      [lessonPath('trilha', AULA_1)]: { status: 403, body: null },
    }
    const forbidden = (await FormacaoAulaPage(params({ slug: 'trilha', lessonId: AULA_1 }))) as {
      props: { title: string; href: string }
    }
    expect(forbidden.props.title).toBe('Esta aula não abre para a sua conta agora')
    expect(forbidden.props.href).toBe('/formacao')
    replies = {
      [coursePath('a-chave-adulto')]: { status: 409, body: null },
      [lessonPath('a-chave-adulto', AULA_1)]: {
        status: 409,
        body: {
          error: { code: 'COURSE_MOVED' },
          moved: { courseSlug: 'a-chave', lessonId: AULA_2 },
        },
      },
    }
    expect(
      await thrown(JornadaAulaPage(params({ slug: 'a-chave-adulto', lessonId: AULA_1 }))),
    ).toBe(`NEXT_REDIRECT /jornada/cursos/a-chave/aulas/${AULA_2}`)
    expect(
      await thrown(JornadaAulaPage(params({ slug: 'mediador-de-criacao', lessonId: 'nao-uuid' }))),
    ).toBe('NEXT_NOT_FOUND')
  })
})

// Revisão da A4: a área do endereço segue o curso lido. O curso da Jornada compartilhada mora na
// Jornada; o curso com destino `escola`, na Formação; outro curso não abre por nenhuma das duas.
describe('revisão da A4: a área do curso', () => {
  const trilha = (slug: string) => ({
    ...course(slug),
    origin: 'app_specific',
    destination: 'escola',
  })
  const daJornada = (slug: string) => ({
    ...course(slug),
    origin: 'shared_journey',
    destination: null,
  })

  test('a trilha pela Jornada vai para a Formação; o curso da Jornada pela Formação vai para a Jornada', async () => {
    replies = { [coursePath('mediador-de-criacao')]: ok(trilha('mediador-de-criacao')) }
    expect(await thrown(JornadaCursoPage(params({ slug: 'mediador-de-criacao' })))).toBe(
      'NEXT_REDIRECT /formacao/cursos/mediador-de-criacao',
    )
    const own = (await FormacaoCursoPage(params({ slug: 'mediador-de-criacao' }))) as {
      props: { data: { state: string; section: string } }
    }
    expect(own.props.data).toMatchObject({ state: 'ok', section: 'formacao' })
    replies = {
      [coursePath('a-chave')]: ok(daJornada('a-chave')),
      [lessonPath('a-chave', AULA_1)]: ok(lesson(AULA_1)),
    }
    expect(await thrown(FormacaoAulaPage(params({ slug: 'a-chave', lessonId: AULA_1 })))).toBe(
      `NEXT_REDIRECT /jornada/cursos/a-chave/aulas/${AULA_1}`,
    )
    const player = (await JornadaAulaPage(params({ slug: 'a-chave', lessonId: AULA_1 }))) as {
      props: { children: { props: { courseHref: string } } }
    }
    expect(player.props.children.props.courseHref).toBe('/jornada/cursos/a-chave')
  })

  test('o curso que não é de nenhuma das duas áreas é 404, no curso e na aula', async () => {
    replies = {
      [coursePath('pais')]: ok({
        ...course('pais'),
        origin: 'app_specific',
        destination: 'familia',
      }),
      [lessonPath('pais', AULA_1)]: ok(lesson(AULA_1)),
    }
    expect(await thrown(JornadaCursoPage(params({ slug: 'pais' })))).toBe('NEXT_NOT_FOUND')
    expect(await thrown(FormacaoAulaPage(params({ slug: 'pais', lessonId: AULA_1 })))).toBe(
      'NEXT_NOT_FOUND',
    )
  })

  test('a trava do curso é da Jornada: pela Formação vai para a Jornada, e o recado diz a área', async () => {
    const lock = {
      status: 423,
      body: { careerLock: { curriculum: { role: 'base3d', level: 'noob' } } },
    }
    replies = { [coursePath('trilha')]: lock, [lessonPath('trilha', AULA_1)]: lock }
    expect(await thrown(FormacaoCursoPage(params({ slug: 'trilha' })))).toBe(
      'NEXT_REDIRECT /jornada/cursos/trilha',
    )
    expect(await thrown(FormacaoAulaPage(params({ slug: 'trilha', lessonId: AULA_1 })))).toBe(
      `NEXT_REDIRECT /jornada/cursos/trilha/aulas/${AULA_1}`,
    )
    const notice = (await JornadaAulaPage(params({ slug: 'trilha', lessonId: AULA_1 }))) as {
      props: { kicker: string; message: string }
    }
    expect(notice.props.kicker).toBe('Jornada do professor')
    expect(notice.props.message).toBe('Conclua o curso 2D da trilha para começar a versão 3D.')
  })
})
