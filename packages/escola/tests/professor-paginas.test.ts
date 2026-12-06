import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Revisão da A3: as páginas do servidor das telas do professor, chamadas como função (sem Next). A
 * borda é dublê (as leituras de verdade sobre um `gatewayFetchReadonly` falso) e o portão devolve a
 * sessão do teste. Aqui se prova o que cada página entrega à vista: o "Pede sua atenção" contado no
 * serviço (P1), a turma que segue pela Jornada até o P5 (P4 e P5), a volta da turma que não abre
 * mais (P7), o lido só para quem dá aula (P8) e os certificados pelo curso, em páginas (P9).
 */
const ESCOLA = '11111111-1111-4111-8111-111111111111'
type Reply = { status: number; body: unknown }
const calls: Array<{ path: string; opts: Record<string, unknown> }> = []
let replies: Record<string, Reply | ((opts: Record<string, unknown>) => Reply)> = {}
const shellMock = {
  shell: {
    gateway: {
      gatewayFetchReadonly: async (path: string, opts: Record<string, unknown> = {}) => {
        calls.push({ path, opts })
        const key = Object.keys(replies)
          .sort((a, b) => b.length - a.length)
          .find((k) => path.endsWith(k))
        const reply = key ? replies[key] : undefined
        return typeof reply === 'function' ? reply(opts) : (reply ?? { status: 404, body: null })
      },
    },
  },
}
let role: 'gestao' | 'coordenacao' | 'professor' = 'professor'
const escolaMock = {
  requireEscolaSection: async () => ({
    state: 'ok',
    user: { firstName: 'Paula' },
    link: { institutionId: ESCOLA, role },
  }),
  readSchoolUnit: async () => null,
}
mock.module('server-only', () => ({}))
mock.module('@/server/shell', () => shellMock)
mock.module('../src/server/shell', () => shellMock)
mock.module('@/server/escola', () => escolaMock)
mock.module('../src/server/escola', () => escolaMock)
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
  usePathname: () => '/turmas',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})

const data = await import('./fixtures/professor-data')
const { default: TurmasPage } = await import('../src/app/(escola)/turmas/page')
const { default: JornadaPage } = await import('../src/app/(escola)/jornada/page')
const { default: AtribuirPage } = await import('../src/app/(escola)/atividades/atribuir/page')
const { default: ResultadoPage } = await import('../src/app/(escola)/atividades/[id]/page')
const { default: TrabalhoPage } = await import(
  '../src/app/(escola)/atividades/[id]/alunos/[matricula]/page'
)
const { default: FormacaoPage } = await import('../src/app/(escola)/formacao/page')
const { default: TurmaPage } = await import('../src/app/(escola)/turmas/[id]/page')
const wall = await import('./fixtures/mural-data.mjs')

/** O `data` que a página passa à vista (a página devolve o elemento da vista). */
function viewData<T = Record<string, unknown>>(element: unknown): T {
  return (element as { props: { data: T } }).props.data
}

const ok = (body: unknown): Reply => ({ status: 200, body })
const query = (value: Record<string, string>) => Promise.resolve(value)

beforeEach(() => {
  calls.length = 0
  replies = {}
  role = 'professor'
})

describe('revisão da A3: as páginas das telas do professor', () => {
  test('P1: "Pede sua atenção" vem da conta do serviço, com a mais velha e a encerrada', async () => {
    replies = {
      '/my-classes': ok({ classes: data.myClasses }),
      '/activities': ok({ items: [data.open5A, data.open5B], nextCursor: null }),
      '/members/school/formation': ok({ courses: data.formation }),
      '/attention': ok(data.attention),
    }
    const lida = viewData<{ attention: unknown; attentionPartial: boolean }>(await TurmasPage())
    expect(lida.attention).toEqual({
      // Lote K: os chamados ("Chamar a professora") vêm à parte; o fixture não tem nenhum.
      help: [],
      toLook: [{ count: 1, activityId: data.ATIVIDADE_5A, label: 'Grupos que multiplicam, 5º A.' }],
      unread: [
        { count: 1, activityId: data.ATIVIDADE_5B, label: 'A luz do farol, 5º B.' },
        {
          count: 2,
          activityId: data.ENCERRADA_5B,
          label: 'A chave muda o curso, 5º B, encerrada.',
        },
      ],
    })
    expect(lida.attentionPartial).toBe(false)
    expect(calls.some((c) => c.path === `/institutions/space/${ESCOLA}/school/attention`)).toBe(
      true,
    )
    // A conta que não carregou não vira "nada pede atenção".
    replies['/attention'] = { status: 502, body: null }
    expect(viewData<{ attention: unknown }>(await TurmasPage()).attention).toBeNull()
  })

  test('P4 e P5: a turma segue pela Jornada (só o id válido) e o P5 escolhe a turma quando dá', async () => {
    replies = {
      '/members/school/journey': ok(data.journey),
      '/activities': ok({ items: [], nextCursor: null }),
      '/members/school/lessons': ok({ lessons: [data.lessonCard] }),
      '/my-classes': ok({ classes: data.myClasses }),
      '/students': ok({ students: data.roster }),
    }
    const jornada = await JornadaPage({ searchParams: query({ turma: data.T5B.toUpperCase() }) })
    expect(viewData<{ classId: string | null }>(jornada).classId).toBe(data.T5B)
    const torta = await JornadaPage({ searchParams: query({ turma: '../turmas' }) })
    expect(viewData<{ classId: string | null }>(torta).classId).toBeNull()
    // O P5 com a turma da Jornada: a turma é da professora, fica escolhida.
    const atribuir = await AtribuirPage({
      searchParams: query({ aula: data.AULA_3, turma: data.T5A }),
    })
    expect(viewData<{ state: string; classId: string }>(atribuir)).toMatchObject({
      state: 'pronto',
      classId: data.T5A,
    })
    // A turma que não é dela não entra: fica a primeira das turmas dela.
    const outra = await AtribuirPage({
      searchParams: query({ aula: data.AULA_3, turma: data.T6A }),
    })
    expect(viewData<{ classId: string }>(outra).classId).toBe(data.myClasses[0]?.id ?? '')
  })

  test('P7: a volta para a turma só quando a página da turma abre para quem lê', async () => {
    replies = {
      [`/activities/${data.ATIVIDADE_5B}`]: ok({ activity: data.detail5B }),
      '/results': ok(data.results5B),
      '/members/school/lessons': ok({ lessons: [data.lessonCard] }),
      '/my-classes': ok({ classes: data.myClasses }),
    }
    const abrir = async () =>
      viewData<{ classReachable: boolean }>(
        await ResultadoPage({
          params: Promise.resolve({ id: data.ATIVIDADE_5B }),
          searchParams: Promise.resolve({}),
        }),
      ).classReachable
    expect(await abrir()).toBe(true)
    // O ano da turma foi encerrado: ela sai das turmas da professora, a atividade continua lida.
    replies['/my-classes'] = ok({ classes: data.myClasses.filter((c) => c.id !== data.T5B) })
    expect(await abrir()).toBe(false)
  })

  test('P8: abrir a conversa marca como lido só para quem dá aula', async () => {
    replies = {
      [`/activities/${data.ATIVIDADE_5B}`]: ok({ activity: data.detail5B }),
      '/results': ok(data.results5B),
      [`/threads/${data.THEO}`]: ok(data.thread),
    }
    const abrir = async () =>
      viewData<{ markRead: boolean }>(
        await TrabalhoPage({
          params: Promise.resolve({ id: data.ATIVIDADE_5B, matricula: data.THEO }),
        }),
      ).markRead
    expect(await abrir()).toBe(true)
    role = 'coordenacao'
    expect(await abrir()).toBe(false)
    role = 'gestao'
    expect(await abrir()).toBe(false)
  })

  test('P9: os certificados das trilhas pelo curso, lendo as páginas do Members', async () => {
    const [mediador, tablets] = data.formation
    if (!mediador || !tablets) throw new Error('fixture')
    const base = data.certificates[0]
    if (!base) throw new Error('fixture')
    // Na primeira página, o de outro curso com o slug de hoje da trilha; na segunda, o da trilha
    // emitido com o slug antigo.
    const outroCurso = { ...base, id: 'cert-outro', courseId: 'outro', courseRef: tablets.slug }
    const daTrilha = { ...base, id: 'cert-trilha', courseId: mediador.courseId, courseRef: 'velho' }
    replies = {
      '/members/school/formation': ok({ courses: data.formation }),
      '/implantation': ok({ steps: [] }),
      '/members/school/journey': ok(data.journey),
      '/members/certificates': (opts) =>
        opts.query
          ? ok({ certificates: [daTrilha], nextCursor: null })
          : ok({
              certificates: [outroCurso],
              nextCursor: { issuedAt: '2027-02-12T12:05:00.000000Z', id: 'cert-outro' },
            }),
    }
    const lida = viewData<{ certificates: { id: string }[] | null }>(await FormacaoPage())
    expect(lida.certificates?.map((c) => c.id)).toEqual(['cert-trilha'])
  })
})

// Revisão da A4: "Fazer a aula" (P1 e P4) só leva à aula que abre para a conta. A página lê o curso
// de cada aula (a mesma leitura da página do curso, com a trava de cada aula) e passa à vista as
// aulas que abrem. O curso que não abre (403) ou não carregou não entra.
describe('revisão da A4: o P1 e o P4 só levam à aula que abre', () => {
  const lessonOutline = (id: string, completed: boolean, locked: boolean) => ({
    id,
    slug: id.slice(-4),
    title: 'Aula',
    sortOrder: 0,
    estimatedMinutes: 40,
    completed,
    locked,
  })
  const chave = (aula3Locked: boolean) =>
    ok({
      viewMode: 'study',
      slug: 'a-chave-do-farol',
      modules: [
        {
          id: 'modulo',
          lessons: [
            lessonOutline(data.AULA_1, true, false),
            lessonOutline(data.AULA_2, true, false),
            lessonOutline(data.AULA_3, false, aula3Locked),
          ],
        },
      ],
    })

  test('P4: as aulas que abrem saem das leituras dos cursos do posto', async () => {
    replies = {
      '/members/school/journey': ok(data.journey),
      '/activities': ok({ items: [], nextCursor: null }),
      '/members/school/lessons': ok({ lessons: [data.lessonCard] }),
      '/members/courses/a-chave-do-farol': chave(true),
      '/members/courses/a-ilha-do-farol': { status: 403, body: null },
    }
    const jornada = viewData<{ open: string[] }>(await JornadaPage({ searchParams: query({}) }))
    expect(jornada.open).toEqual([data.AULA_1, data.AULA_2])
    expect(
      calls
        .filter((c) => c.path.startsWith('/members/courses/'))
        .map((c) => [c.path, c.opts])
        .sort(),
    ).toEqual([
      ['/members/courses/a-chave-do-farol', { query: { audience: 'adult' } }],
      ['/members/courses/a-ilha-do-farol', { query: { audience: 'adult' } }],
    ])
  })

  test('P1: a aula de antes abre só quando o curso lido diz que ela não está travada', async () => {
    replies = {
      '/my-classes': ok({ classes: data.myClasses }),
      '/activities': ok({ items: [data.open5B], nextCursor: null }),
      '/members/school/formation': ok({ courses: data.formation }),
      '/attention': ok(data.attention),
      '/members/school/lessons': ok({ lessons: [data.lessonCard] }),
      '/members/courses/a-chave-do-farol': chave(true),
    }
    const travada = viewData<{ before: { lessonId: string; open: boolean } | null }>(
      await TurmasPage(),
    )
    expect(travada.before).toMatchObject({ lessonId: data.AULA_3, open: false })
    replies['/members/courses/a-chave-do-farol'] = chave(false)
    expect(viewData<{ before: { open: boolean } }>(await TurmasPage()).before.open).toBe(true)
    // O curso que não carregou não leva à aula.
    replies['/members/courses/a-chave-do-farol'] = { status: 503, body: null }
    expect(viewData<{ before: { open: boolean } }>(await TurmasPage()).before.open).toBe(false)
  })
})

describe('C4: o mural da turma nas páginas do professor', () => {
  test('P1: a conta do mural por turma vem do serviço; a soma torta não vira número', async () => {
    replies = {
      '/my-classes': ok({ classes: data.myClasses }),
      '/activities': ok({ items: [], nextCursor: null }),
      '/members/school/formation': ok({ courses: data.formation }),
      '/attention': ok(data.attention),
      '/wall/attention': ok(wall.attention),
    }
    expect(viewData<{ wall: unknown }>(await TurmasPage()).wall).toEqual(wall.attention)
    expect(
      calls.some((c) => c.path === `/institutions/space/${ESCOLA}/school/wall/attention`),
    ).toBe(true)
    replies['/wall/attention'] = ok({ pending: 3, classes: [{ classId: data.T5B, pending: 2 }] })
    expect(viewData<{ wall: unknown }>(await TurmasPage()).wall).toBeNull()
    replies['/wall/attention'] = { status: 503, body: null }
    expect(viewData<{ wall: unknown }>(await TurmasPage()).wall).toBeNull()
  })

  test('P2: a aba "Mural da turma" lê o mural só da turma; as outras abas leem o número', async () => {
    replies = {
      '/my-classes': ok({ classes: data.myClasses }),
      '/activities': ok({ items: [], nextCursor: null }),
      '/wall': ok(wall.review),
    }
    const mural = viewData<{ tab: string; wall: unknown }>(
      await TurmaPage({
        params: Promise.resolve({ id: data.T5B.toUpperCase() }),
        searchParams: query({ parte: 'mural' }),
      }),
    )
    expect([mural.tab, mural.wall]).toEqual(['mural', wall.review])
    const read = calls.find((c) => c.path === `/institutions/space/${ESCOLA}/school/wall`)
    expect(read?.opts).toEqual({ query: { classId: data.T5B } })
    const atividades = viewData<{ tab: string; wall: unknown }>(
      await TurmaPage({ params: Promise.resolve({ id: data.T5B }), searchParams: query({}) }),
    )
    expect([atividades.tab, atividades.wall]).toEqual(['atividades', wall.review])
    // O corpo torto (um envio sem a versão) e o serviço fora do ar não viram lista vazia.
    replies['/wall'] = ok({ ...wall.review, pending: [{ ...wall.FAROL, revision: 0 }] })
    const torto = await TurmaPage({
      params: Promise.resolve({ id: data.T5B }),
      searchParams: query({ parte: 'mural' }),
    })
    expect(viewData<{ wall: unknown }>(torto).wall).toBeNull()
    replies['/wall'] = { status: 503, body: null }
    const fora = await TurmaPage({
      params: Promise.resolve({ id: data.T5B }),
      searchParams: query({ parte: 'mural' }),
    })
    expect(viewData<{ wall: unknown }>(fora).wall).toBeNull()
  })
})
