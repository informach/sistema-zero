import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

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

const health = {
  courseId: COURSE,
  title: 'Vilão em aliado',
  starters: 40,
  finishers: null,
  eligibleForReturn: 30,
  returned: null,
  returnRate: null,
  downloadsSince: '2026-12-01T12:00:00.000Z',
  lessons: [
    {
      lessonId: FIRST,
      title: 'Primeira',
      moduleTitle: 'Começo',
      reached: 40,
      completed: 36,
      completedRate: 0.9,
      questions: 0,
      busiestMinute: null,
      hasMaterials: false,
      downloaded: null,
      completedSinceDownloads: null,
    },
    {
      lessonId: SECOND,
      title: 'Segunda',
      moduleTitle: 'Começo',
      reached: 30,
      completed: 24,
      completedRate: 0.6,
      questions: 7,
      busiestMinute: { minute: 3, questions: 4 },
      hasMaterials: true,
      downloaded: null,
      completedSinceDownloads: 12,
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
    expect(text).toContain('A aula "Segunda" tem 7 dúvidas; 4 delas entre 3:00 e 3:59 do vídeo.')
    expect(text).toContain('7, 4 entre 3:00 e 3:59')
    expect(text).toContain('A contagem de quem baixou o material começou em')
    expect(text).toContain('Terminaram todas as aulas')
    expect(text).toContain('menos de 10')
    expect(text).toContain('36 (90% de quem começou)')
    expect(text).toContain('Sem material')
    const duvidas = [...container.querySelectorAll('a')].filter((anchor) =>
      anchor.getAttribute('href')?.startsWith('/admin/duvidas?aula='),
    )
    expect(duvidas.map((anchor) => anchor.getAttribute('href'))).toContain(
      `/admin/duvidas?aula=${SECOND}`,
    )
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
