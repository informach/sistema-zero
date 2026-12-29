import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/admin/hoje',
  )
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { ProfessorHoje } = await import('../src/app/admin/hoje/professor-hoje')
const { MeusCursosClient } = await import('../src/app/admin/meus-cursos/meus-cursos-client')

/** O papel Professor no admin (melhoria do admin, Lote 16): o Hoje dela e Meus cursos. */
const originalFetch = globalThis.fetch
const ME = '11111111-1111-4111-8111-111111111111'
const COURSE = '33333333-3333-4333-8333-333333333333'
const LESSON = '44444444-4444-4444-8444-444444444444'

const ROUTES: Record<string, unknown> = {
  '/api/team/hours/mine': {
    weekStart: '2026-11-30',
    mine: [],
    canLog: false,
    submitted: false,
    plannedHours: null,
    reserveHours: null,
  },
  '/api/lesson-questions/lessons': {
    lessons: [
      {
        lessonId: LESSON,
        lessonTitle: 'O laço',
        courseId: COURSE,
        courseTitle: 'Vilão em aliado',
        audience: 'adult',
        total: 4,
        open: 2,
        oldestOpenAt: '2026-12-01T12:00:00.000Z',
      },
    ],
  },
  '/api/editorial/items': {
    items: [
      {
        id: crypto.randomUUID(),
        kind: 'aula',
        title: 'Explicação do laço',
        stage: 'qualificacao',
        audience: 'adult',
        target: { kind: 'lesson', id: LESSON, parentId: COURSE },
        author: { userId: crypto.randomUUID(), name: 'Júlio' },
        reviewer: { userId: ME, name: 'Bia' },
        dueOn: '2026-12-08',
        origin: null,
        notes: null,
        checks: [],
        version: 1,
      },
    ],
    capped: false,
  },
  '/api/teaching/courses': {
    courses: [
      {
        courseId: COURSE,
        title: 'Vilão em aliado',
        audience: 'adult',
        status: 'published',
        roles: ['revisor'],
      },
    ],
  },
}

function stubFetch(routes: Record<string, unknown> = ROUTES) {
  globalThis.fetch = ((input: string | URL | Request, _init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    const body = routes[url.split('?')[0] ?? url]
    if (body === undefined) return Promise.reject(new Error(`rota inesperada: ${url}`))
    return Promise.resolve(
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
}

async function render(node: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(node))
  for (let i = 0; i < 4; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  return { container, root }
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('papel Professor', () => {
  test('o Hoje da professora: dúvidas das aulas dela, o que ela revisa e os cursos', async () => {
    stubFetch()
    const { container, root } = await render(<ProfessorHoje firstName="Bia" userId={ME} />)
    const text = container.textContent ?? ''
    expect(text).toContain('Olá, Bia')
    expect(text).toContain('O laço')
    expect(text).toContain('2 sem grupo')
    expect(container.querySelector(`a[href="/admin/duvidas?aula=${LESSON}"]`) !== null).toBe(true)
    expect(text).toContain('Explicação do laço')
    expect(text).toContain('Você revisa.')
    expect(text).toContain('Prazo: 08/12.')
    expect(text).toContain('Vilão em aliado.')
    await act(async () => root.unmount())
  })

  test('Meus cursos: o papel em cada curso e a saúde ao abrir', async () => {
    stubFetch()
    const { container, root } = await render(<MeusCursosClient />)
    const text = container.textContent ?? ''
    expect(text).toContain('Vilão em aliado')
    expect(text).toContain('Revisor')
    expect(text).toContain('Publicado')
    await act(async () => root.unmount())
  })

  test('sem curso, o aviso diz como entrar num curso', async () => {
    stubFetch({ ...ROUTES, '/api/teaching/courses': { courses: [] } })
    const { container, root } = await render(<MeusCursosClient />)
    expect(container.textContent).toContain('Você ainda não está em nenhum curso.')
    await act(async () => root.unmount())
  })
})
