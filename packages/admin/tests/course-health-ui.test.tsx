import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { CourseHealthView } from '@sistemazero/core/course-health'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/admin/membros/cursos/c',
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
const { CourseHealthPanel } = await import(
  '../src/app/admin/membros/cursos/[courseId]/course-health-panel'
)
const { courseTabOf } = await import('../src/lib/course-tabs')

/** Editor do curso › Saúde (melhoria do admin, Lote 11). */
const COURSE = '11111111-1111-4111-8111-111111111111'
const FIRST = '22222222-2222-4222-8222-222222222222'
const SECOND = '33333333-3333-4333-8333-333333333333'
const originalFetch = globalThis.fetch

const health: CourseHealthView = {
  courseId: COURSE,
  title: 'Vilão em aliado',
  starters: 40,
  finishers: null,
  eligibleForReturn: 30,
  returned: null,
  returnRate: null,
  downloadsSince: '2026-12-01T12:00:00.000Z',
  questionsState: 'available',
  lessons: [
    {
      lessonId: FIRST,
      title: 'Primeira',
      moduleTitle: 'Começo',
      reached: 40,
      completed: 30,
      completedRate: 0.75,
      questions: 0,
      busiestMinute: null,
      hasMaterials: false,
      downloaded: null,
      completedForMaterials: null,
    },
    {
      lessonId: SECOND,
      title: 'Segunda',
      moduleTitle: 'Começo',
      reached: 28,
      completed: 18,
      completedRate: 0.45,
      questions: 20,
      busiestMinute: { minute: 3, questions: 10 },
      hasMaterials: true,
      downloaded: null,
      completedForMaterials: 18,
    },
  ],
}

function stub(body: unknown, status = 200) {
  globalThis.fetch = ((_input: string | URL | Request) =>
    Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      }),
    )) as typeof fetch
}

async function montar() {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<CourseHealthPanel courseId={COURSE} />))
  for (let i = 0; i < 6; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  return { container, root }
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Saúde do curso', () => {
  test('mostra o que olhar primeiro, o curso e cada aula, com o piso de 10 em texto', async () => {
    stub(health)
    const { container, root } = await montar()
    const text = container.textContent ?? ''
    expect(text).toContain('30% a menos de quem começou o curso chega ao fim')
    expect(text).toContain('A aula "Segunda" tem 20 dúvidas; 10 delas entre 3:00 e 3:59 do vídeo.')
    expect(text).toContain('20, 10 entre 3:00 e 3:59')
    expect(text).toContain('A contagem de quem baixou o material começou em')
    expect(text).toContain('Terminaram todas as aulas')
    expect(text).toContain('O traço indica contagem protegida')
    expect(text).toContain('30 (75% de quem começou)')
    expect(text).toContain('Sem material')
    const duvidas = [...container.querySelectorAll('a')].filter((anchor) =>
      anchor.getAttribute('href')?.startsWith('/admin/duvidas?aula='),
    )
    expect(duvidas.map((anchor) => anchor.getAttribute('href'))).toContain(
      `/admin/duvidas?aula=${SECOND}`,
    )
    await act(async () => root.unmount())
  })

  test('marco desconhecido e perguntas ocultas não viram zero nem geram destaque', async () => {
    stub({
      ...health,
      downloadsSince: null,
      questionsState: 'available',
      lessons: health.lessons.map((lesson) => ({
        ...lesson,
        questions: null,
        busiestMinute: null,
      })),
    })
    const { container, root } = await montar()
    expect(container.textContent).toContain('O início da coleta de downloads não foi registrado')
    expect(container.textContent).not.toContain('Ninguém baixou')
    expect(container.textContent).not.toContain('Nenhuma')
    expect(container.querySelector('a[href^="/admin/duvidas?aula="]')).toBeNull()
    await act(async () => root.unmount())
  })

  test('fonte de recados em espera mantém os outros indicadores e informa a indisponibilidade', async () => {
    stub({
      ...health,
      questionsState: 'unavailable',
      lessons: health.lessons.map((lesson) => ({
        ...lesson,
        questions: null,
        busiestMinute: null,
      })),
    })
    const { container, root } = await montar()
    expect(container.textContent).toContain(
      'As dúvidas estão indisponíveis enquanto a fonte de recados aguarda liberação',
    )
    expect(container.textContent).toContain('30 (75% de quem começou)')
    expect(container.querySelector('a[href^="/admin/duvidas?aula="]')).toBeNull()
    await act(async () => root.unmount())
  })

  test('falha ao carregar mostra o aviso', async () => {
    stub({ error: { code: 'X', message: 'fora' } }, 503)
    const { container, root } = await montar()
    expect(container.textContent).toContain('a saúde do curso')
    await act(async () => root.unmount())
  })

  test('o endereço escolhe a aba; valor desconhecido abre a Estrutura', () => {
    expect(courseTabOf('saude')).toBe('saude')
    expect(courseTabOf('habilidades')).toBe('habilidades')
    expect(courseTabOf('qualquer')).toBe('estrutura')
    expect(courseTabOf(null)).toBe('estrutura')
  })
})
