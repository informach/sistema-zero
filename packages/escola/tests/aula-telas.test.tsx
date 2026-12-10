import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * A4 (happy-dom): a página do curso no Escola, a moldura da aula (o menu dá lugar à barra da aula
 * e o tema das aulas liga só ali) e o player da professora com as peças do member-shell: sem o
 * "Preciso de ajuda", concluir manda ao BFF do Escola e a celebração leva à próxima aula da área.
 */
let pathname = '/trilhas'
const refreshes: number[] = []
// O `mock.module` de um arquivo vale no processo inteiro do `bun test`, e o registro do módulo
// guarda os nomes do primeiro dublê: um dublê sem `notFound` e `redirect` quebrava o arquivo
// seguinte que os importa. Por isso o dublê leva todos os nomes do módulo de verdade e é
// devolvido ao terminar (a receita do community-kids).
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({ refresh: () => refreshes.push(1), push() {}, replace() {}, prefetch() {} }),
  usePathname: () => pathname,
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const posts: Array<{ url: string; method: string }> = []
/** A leitura atual da aula que o `LessonResume` do member-shell faz antes de montar o player. */
let resumed: unknown = null
const realFetch = globalThis.fetch
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  posts.push({ url: String(url), method: init?.method ?? 'GET' })
  if (String(url).startsWith('/api/members/courses/')) return Response.json(resumed)
  if (String(url).endsWith('/complete'))
    return Response.json({
      completedLessons: 2,
      totalLessons: 2,
      percent: 100,
      lastCompletedAt: '2027-03-10T12:00:00.000Z',
    })
  return Response.json({})
}) as typeof fetch
afterAll(() => {
  globalThis.fetch = realFetch
})

const lib = await import('../src/lib/escola-course')
const { CursoView, courseAction, lessonState } = await import(
  '../src/components/screens/curso-screen'
)
const { EscolaFrame } = await import('../src/components/escola-frame')
const { EscolaLessonPlayer } = await import('../src/components/course/escola-lesson-player')

const AULA_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001'
const AULA_2 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002'
const AULA_3 = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000003'
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0
const link = (name: string) => screen.getByRole('link', { name }).getAttribute('href')

const course = {
  viewMode: 'study' as const,
  ratingState: 'known' as const,
  accessPeriod: null,
  slug: 'mediador-de-criacao',
  title: 'Mediador de criação',
  subtitle: 'Perguntar em vez de resolver',
  description: 'Para mediar a criação dos alunos.',
  coverImageUrl: null,
  access: { accessType: 'all_courses', expiresAt: null },
  progress: { completedLessons: 1, totalLessons: 3, percent: 33, lastCompletedAt: null },
  continueLessonId: null,
  myRating: null,
  salesPageUrl: null,
  materialLessonIds: [AULA_2],
  modules: [
    {
      id: 'modulo-1',
      title: 'O que o aluno aprende criando',
      summary: null,
      sortOrder: 0,
      chest: null,
      lessons: [
        {
          id: AULA_1,
          slug: 'a1',
          title: 'Por que criar',
          sortOrder: 0,
          estimatedMinutes: 10,
          completed: true,
          locked: false,
        },
        {
          id: AULA_2,
          slug: 'a2',
          title: 'Perguntar em vez de resolver',
          sortOrder: 1,
          estimatedMinutes: 12,
          completed: false,
          locked: false,
        },
        {
          id: AULA_3,
          slug: 'a3',
          title: 'Testar com a turma',
          sortOrder: 2,
          estimatedMinutes: null,
          completed: false,
          locked: true,
        },
      ],
    },
  ],
}

beforeEach(() => {
  posts.length = 0
  refreshes.length = 0
  pathname = '/trilhas'
  localStorage.clear()
})

describe('A4: os endereços do curso e da aula', () => {
  test('o curso e a aula moram nas Trilhas e na Formação; só a aula é página de aula', () => {
    expect(lib.COURSE_SECTIONS).toEqual(['trilhas', 'formacao'])
    expect(lib.escolaCourseHref('formacao', 'mediador-de-criacao')).toBe(
      '/formacao/cursos/mediador-de-criacao',
    )
    expect(lib.escolaLessonHref('trilhas', 'a-chave', AULA_1)).toBe(
      `/trilhas/cursos/a-chave/aulas/${AULA_1}`,
    )
    expect(lib.isEscolaLessonPath(`/trilhas/cursos/a-chave/aulas/${AULA_1}`)).toBe(true)
    expect(lib.isEscolaLessonPath(`/formacao/cursos/trilha/aulas/${AULA_1}/`)).toBe(true)
    expect(lib.isEscolaLessonPath('/trilhas/cursos/a-chave')).toBe(false)
    expect(lib.isEscolaLessonPath('/cursos/a-chave/aulas/x')).toBe(false)
    expect(lib.isEscolaLessonPath('/trilhas')).toBe(false)
    // O endereço antigo da Jornada não é mais aula do Escola (o next.config leva às Trilhas).
    expect(lib.isEscolaLessonPath(`/jornada/cursos/a-chave/aulas/${AULA_1}`)).toBe(false)
    expect(lib.lessonSectionOf(`/trilhas/cursos/a-chave/aulas/${AULA_1}`)).toBe('trilhas')
    expect(lib.lessonSectionOf(`/formacao/cursos/t/aulas/${AULA_1}`)).toBe('formacao')
    expect(lib.lessonSectionOf('/formacao')).toBeNull()
    expect(lib.sectionBack('trilhas')).toEqual({
      href: '/trilhas',
      label: 'Voltar para as Trilhas',
    })
    expect(lib.sectionKicker('trilhas')).toBe('Trilhas')
    expect(lib.sectionKicker('formacao')).toBe('Formação')
    expect(lib.courseSectionOf({ origin: 'shared_journey' })).toBe('trilhas')
    expect(lib.courseSectionOf({ origin: 'app_specific', destination: 'escola' })).toBe('formacao')
  })

  test('o estado de cada aula e o botão do curso, sempre em texto', () => {
    expect(lessonState({ completed: true, locked: false, estimatedMinutes: 10 }, false)).toBe(
      'Você fez · cerca de 10 min',
    )
    expect(lessonState({ completed: false, locked: true, estimatedMinutes: null }, false)).toBe(
      'Abre quando a anterior for concluída',
    )
    expect(lessonState({ completed: false, locked: false, estimatedMinutes: null }, true)).toBe(
      'Continue aqui',
    )
    expect(courseAction(course)).toBe('Continuar')
    expect(
      courseAction({
        progress: { completedLessons: 0, totalLessons: 3, percent: 0, lastCompletedAt: null },
      }),
    ).toBe('Começar')
    expect(
      courseAction({
        progress: { completedLessons: 3, totalLessons: 3, percent: 100, lastCompletedAt: null },
      }),
    ).toBe('Ver de novo')
  })
})

describe('A4: a página do curso', () => {
  test('as aulas com o estado, a trava em texto e o "Continuar" para a próxima aula', () => {
    render(<CursoView data={{ section: 'formacao', state: 'ok', course: course as never }} />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Mediador de criação')
    expect(
      screen
        .getAllByRole('link', { name: 'Voltar para a Formação' })
        .map((a) => a.getAttribute('href')),
    ).toEqual(['/formacao', '/formacao'])
    expect(link('Continuar')).toBe(`/formacao/cursos/mediador-de-criacao/aulas/${AULA_2}`)
    expect(link('Ver aula')).toBe(`/formacao/cursos/mediador-de-criacao/aulas/${AULA_1}`)
    expect(link('Fazer a aula')).toBe(`/formacao/cursos/mediador-de-criacao/aulas/${AULA_2}`)
    expect(has('Continue aqui · cerca de 12 min · material de apoio')).toBe(true)
    // A aula travada não é link: o selo e o porquê em texto.
    expect(has('Travada')).toBe(true)
    expect(has('Abre quando a anterior for concluída')).toBe(true)
    expect(screen.queryAllByRole('link', { name: 'Testar com a turma' }).length).toBe(0)
    expect(has('1 de 3 aulas concluídas')).toBe(true)
    expect(has(/certificado de formação com o seu nome/)).toBe(true)
  })

  test('o curso das Trilhas: o cartão da conta, sem certificado', () => {
    render(<CursoView data={{ section: 'trilhas', state: 'ok', course: course as never }} />)
    expect(screen.getByRole('heading', { name: 'Feito com a sua conta' })).toBeTruthy()
    expect(has(/certificado de formação/)).toBe(false)
    expect(link('Continuar')).toBe(`/trilhas/cursos/mediador-de-criacao/aulas/${AULA_2}`)
    expect(
      screen
        .getAllByRole('link', { name: 'Voltar para as Trilhas' })
        .map((a) => a.getAttribute('href')),
    ).toEqual(['/trilhas', '/trilhas'])
  })

  test('sem a licença (nas duas áreas) e sem leitura: os recados em texto', () => {
    const { unmount } = render(<CursoView data={{ section: 'formacao', state: 'forbidden' }} />)
    expect(has('Este curso não abre para a sua conta agora')).toBe(true)
    expect(has(/enquanto o contrato estiver em vigor/)).toBe(true)
    unmount()
    const trilhas = render(<CursoView data={{ section: 'trilhas', state: 'forbidden' }} />)
    expect(
      has(
        'Os cursos das trilhas abrem para a equipe da escola enquanto o contrato estiver em vigor. Se a sua escola tem contrato, fale com a gestão.',
      ),
    ).toBe(true)
    expect(
      screen
        .getAllByRole('link', { name: 'Voltar para as Trilhas' })
        .map((a) => a.getAttribute('href')),
    ).toEqual(['/trilhas', '/trilhas'])
    trilhas.unmount()
    render(<CursoView data={{ section: 'trilhas', state: 'error' }} />)
    expect(has('O curso não carregou agora.')).toBe(true)
  })
})

describe('A4: a moldura da área logada', () => {
  const sidebar = <aside data-testid="menu">Menu do Escola</aside>
  test('nas telas da escola: o menu e a área clara, sem o tema das aulas', () => {
    pathname = '/trilhas/cursos/a-chave'
    const { container } = render(
      <EscolaFrame sidebar={sidebar} personName="Paula">
        <p>Conteúdo</p>
      </EscolaFrame>,
    )
    expect(container.querySelector('.escola-app') !== null).toBe(true)
    expect(container.querySelector('.sz-lesson-ui') === null).toBe(true)
    expect(screen.queryAllByTestId('menu').length).toBe(1)
    // O menu mora dentro da ilha do Escola (`sz-community-chrome`).
    expect(container.querySelector('.sz-community-chrome [data-testid="menu"]') !== null).toBe(true)
  })

  test('na aula: o tema das aulas, a barra com a volta para a área e sem o menu', () => {
    pathname = `/formacao/cursos/mediador-de-criacao/aulas/${AULA_1}`
    const { container } = render(
      <EscolaFrame sidebar={sidebar} personName="Paula">
        <p>Aula</p>
      </EscolaFrame>,
    )
    expect(
      container.querySelector('.sz-lesson-ui.kids-shell-row[data-lesson="true"]') !== null,
    ).toBe(true)
    expect(container.querySelector('main.kids-aula') !== null).toBe(true)
    expect(screen.queryAllByTestId('menu').length).toBe(0)
    expect(link('Voltar para a Formação')).toBe('/formacao')
    expect(container.querySelector('.sz-community-chrome .escola-lessonbar') !== null).toBe(true)
    expect(has('Paula')).toBe(true)
  })
})

describe('A4: o player da professora', () => {
  const lesson = {
    id: AULA_2,
    slug: 'a2',
    courseSlug: 'mediador-de-criacao',
    moduleId: 'modulo-1',
    title: 'Perguntar em vez de resolver',
    completed: false,
    positionSeconds: null,
    estimatedMinutes: 12,
    attachments: [],
    blocks: [],
    sections: [
      {
        id: 'parte-1',
        title: 'Assistir',
        externalTool: null,
        blockIds: [],
        workspaceBlockId: null,
      },
    ],
  }
  function renderPlayer() {
    resumed = lesson
    return render(
      <EscolaLessonPlayer
        course={course as never}
        lesson={lesson as never}
        courseHref="/formacao/cursos/mediador-de-criacao"
        nextLessonHref={`/formacao/cursos/mediador-de-criacao/aulas/${AULA_3}`}
        viewerWatermark="paula@escola.test"
        viewerId="conta-da-paula"
        viewerName="Paula Ribeiro"
        lessonDraftsEnabled={false}
        previewShellUrl={null}
      />,
    )
  }

  test('as peças da aula do member-shell, a volta ao curso da área e sem o "Preciso de ajuda"', async () => {
    renderPlayer()
    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: /Concluir aula/ }).length).toBe(1)
    })
    // A retomada lê a aula pela rota do member-shell que o Escola reexporta.
    expect(posts[0]?.url).toBe(`/api/members/courses/mediador-de-criacao/lessons/${AULA_2}`)
    expect(
      screen
        .getAllByRole('link', { name: /Voltar ao curso Mediador de criação/ })[0]
        ?.getAttribute('href'),
    ).toBe('/formacao/cursos/mediador-de-criacao')
    expect(has('Preciso de ajuda')).toBe(false)
    expect(screen.queryAllByRole('button', { name: /Concluir aula/ }).length).toBe(1)
    // A lista de aulas aponta para as aulas dentro da área (o índice do member-shell).
    // (A gaveta fechada fica `inert`: o link existe, mas fora da árvore acessível.)
    expect(
      document.querySelector(
        `#kids-lesson-outline a[href="/formacao/cursos/mediador-de-criacao/aulas/${AULA_1}"]`,
      ) !== null,
    ).toBe(true)
  })

  test('concluir manda ao BFF do Escola e a celebração leva à próxima aula da área', async () => {
    renderPlayer()
    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: /Concluir aula/ }).length).toBe(1)
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Concluir aula/ }))
    })
    await waitFor(() => {
      expect(posts.some((post) => post.method === 'POST')).toBe(true)
    })
    // Tudo o que o player manda vai às rotas de aula do BFF do Escola (as do member-shell).
    const sent = posts.filter((post) => post.method !== 'GET').map((post) => post.url)
    expect(sent.filter((url) => url.endsWith('/complete'))).toEqual([
      `/api/members/lessons/${AULA_2}/complete`,
    ])
    expect(sent.every((url) => url.startsWith(`/api/members/lessons/${AULA_2}/`))).toBe(true)
    await waitFor(() => {
      expect(
        screen
          .queryAllByRole('link')
          .some(
            (a) =>
              a.getAttribute('href') === `/formacao/cursos/mediador-de-criacao/aulas/${AULA_3}`,
          ),
      ).toBe(true)
    })
  })
})
