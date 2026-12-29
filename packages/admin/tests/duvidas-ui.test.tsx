import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/admin/duvidas',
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
const { DuvidasClient } = await import('../src/app/admin/duvidas/duvidas-client')
const { beforeAfter, groupWindow } = await import('../src/lib/lesson-questions')

/** Triagem das dúvidas das aulas no admin (melhoria do admin, Lote 10). */
const LESSON = '11111111-1111-4111-8111-111111111111'
const COURSE = '22222222-2222-4222-8222-222222222222'
const Q1 = '33333333-3333-4333-8333-333333333333'
const Q2 = '44444444-4444-4444-8444-444444444444'
const GROUP = '55555555-5555-4555-8555-555555555555'
const originalFetch = globalThis.fetch

const lesson = {
  lessonId: LESSON,
  lessonTitle: 'O laço de repetição',
  courseId: COURSE,
  courseTitle: 'Vilão em aliado',
  audience: 'adult',
  total: 3,
  open: 2,
  oldestOpenAt: '2026-12-01T12:00:00.000Z',
}
const question = (messageId: string, videoSecond: number | null, groupId: string | null) => ({
  messageId,
  conversationId: '66666666-6666-4666-8666-666666666666',
  sectionTitle: 'Repetir sem cansar',
  body: `Pergunta ${messageId.slice(0, 4)}`,
  videoSecond,
  createdAt: '2026-12-01T12:00:00.000Z',
  answered: false,
  groupId,
})
const group = (overrides: Record<string, unknown> = {}) => ({
  id: GROUP,
  lessonId: LESSON,
  courseId: COURSE,
  subject: 'Por que o laço repete',
  startSecond: 185,
  endSecond: 201,
  questionCount: 1,
  decision: null,
  decidedBy: null,
  decidedAt: null,
  editorialItemId: null,
  publishedAt: null,
  weekly: [
    { weekStart: '2026-11-16', count: 4 },
    { weekStart: '2026-11-23', count: 2 },
    { weekStart: '2026-11-30', count: 0 },
  ],
  version: 1,
  createdBy: { userId: COURSE, name: 'Júlio' },
  createdAt: '2026-12-01T12:00:00.000Z',
  ...overrides,
})

const sent: { url: string; method: string; body: unknown }[] = []
function stub(routes: Record<string, unknown>) {
  sent.length = 0
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    if (init?.method && init.method !== 'GET')
      sent.push({ url, method: init.method, body: JSON.parse(String(init.body ?? 'null')) })
    const key = Object.keys(routes)
      .sort((a, b) => b.length - a.length)
      .find((prefix) => url.startsWith(prefix))
    return Promise.resolve(
      new Response(JSON.stringify(key ? routes[key] : {}), {
        status: key ? 200 : 404,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
}

async function settle() {
  for (let i = 0; i < 6; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
}

async function montar(initialLessonId: string | null) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<DuvidasClient initialLessonId={initialLessonId} />))
  await settle()
  return { container, root }
}

function buttonNamed(name: string) {
  return [...document.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === name,
  ) as HTMLButtonElement
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('dúvidas das aulas', () => {
  test('antes e depois: a média semanal se divide na semana da publicação', () => {
    expect(beforeAfter(group() as never)).toEqual({ before: 2, after: null })
    expect(beforeAfter(group({ publishedAt: '2026-11-25T15:00:00.000Z' }) as never)).toEqual({
      before: 4,
      after: 1,
    })
    expect(groupWindow({ startSecond: 185, endSecond: 185 })).toBe('em 3:05')
    expect(groupWindow({ startSecond: null, endSecond: null })).toBe('sem minuto')
  })

  test('a aula abre com as perguntas pela ordem do vídeo e agrupa as marcadas', async () => {
    stub({
      '/api/lesson-questions/groups': group(),
      '/api/lesson-questions/lessons': { lessons: [lesson] },
      [`/api/lesson-questions/lessons/${LESSON}`]: {
        lesson,
        nextCursor: null,
        questions: [question(Q1, 185, null), question(Q2, null, null)],
        groups: [],
      },
    })
    const { container, root } = await montar(LESSON)
    const text = container.textContent ?? ''
    expect(text).toContain('2 sem grupo de 3')
    expect(text).toContain('3:05')
    expect(text).toContain('sem minuto')
    expect(text).toContain('Sem resposta')
    const recados = [...container.querySelectorAll('a')].find(
      (anchor) => anchor.textContent === 'Responder em Recados',
    )
    expect(recados?.getAttribute('href')).toContain('/admin/professor/recados?abrir=')
    await act(async () => (container.querySelector(`#pergunta-${Q1}`) as HTMLInputElement).click())
    const assunto = container.querySelector('#duvidas-assunto') as HTMLInputElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(assunto, 'Por que o laço repete')
      assunto.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => buttonNamed('Agrupar').click())
    await settle()
    expect(sent).toEqual([
      {
        url: '/api/lesson-questions/groups',
        method: 'POST',
        body: { lessonId: LESSON, subject: 'Por que o laço repete', messageIds: [Q1] },
      },
    ])
    await act(async () => root.unmount())
  })

  test('o grupo decide uma vez; sem o item na Publicação, a tela oferece criar de novo', async () => {
    stub({
      '/api/lesson-questions/lessons': { lessons: [lesson] },
      [`/api/lesson-questions/lessons/${LESSON}`]: {
        lesson,
        nextCursor: null,
        questions: [question(Q1, 185, GROUP)],
        groups: [
          group({
            decision: 'correcao',
            decidedBy: { userId: COURSE, name: 'Júlio' },
            decidedAt: '2026-12-02T12:00:00.000Z',
          }),
        ],
      },
    })
    const { container, root } = await montar(LESSON)
    const text = container.textContent ?? ''
    expect(text).toContain('Corrigir a aula, decidido por Júlio')
    expect(text).toContain('No grupo: Por que o laço repete')
    expect((container.querySelector(`#pergunta-${Q1}`) as HTMLInputElement).disabled).toBe(true)
    expect(buttonNamed('Explicação coletiva')).toBeUndefined()
    expect(text).toContain('O item na Publicação não foi criado.')
    expect(buttonNamed('Criar o item na Publicação').disabled).toBe(false)
    expect(text).toContain('antes: 2 por semana')
    await act(async () => root.unmount())
  })

  test('uma página toda agrupada ainda leva às próximas perguntas e permite voltar', async () => {
    const cursor = {
        lessonId: LESSON,
        videoSecond: 185,
        createdAt: '2026-12-01T12:00:00.000001Z',
        messageId: Q1,
      },
      gets: string[] = []
    globalThis.fetch = Object.assign(
      async (input: string | URL | Request) => {
        const url = String(input instanceof Request ? input.url : input)
        gets.push(url)
        let body: unknown
        if (url.startsWith(`/api/lesson-questions/lessons/${LESSON}`)) {
          const after = new URL(url, 'http://localhost').searchParams.get('after')
          body = {
            lesson,
            groups: [group()],
            questions: after ? [question(Q2, null, null)] : [question(Q1, 185, GROUP)],
            nextCursor: after ? null : cursor,
          }
        } else body = { lessons: [lesson] }
        return Response.json(body)
      },
      { preconnect: originalFetch.preconnect },
    )
    const { container, root } = await montar(LESSON)
    expect(container.textContent).toContain('No grupo: Por que o laço repete')
    const first = container.querySelector(`#pergunta-${Q1}`)
    if (!(first instanceof HTMLInputElement)) throw new Error('Missing first question')
    expect(first.disabled).toBe(true)
    await act(async () => buttonNamed('Próximas perguntas').click())
    await settle()
    const second = container.querySelector(`#pergunta-${Q2}`)
    if (!(second instanceof HTMLInputElement)) throw new Error('Missing next question')
    expect(second.disabled).toBe(false)
    expect(buttonNamed('Próximas perguntas').disabled).toBe(true)
    const request = gets.find((url) => new URL(url, 'http://localhost').searchParams.has('after'))
    expect(
      request
        ? JSON.parse(new URL(request, 'http://localhost').searchParams.get('after') ?? 'null')
        : null,
    ).toEqual(cursor)
    await act(async () => buttonNamed('Perguntas anteriores').click())
    await settle()
    expect(container.querySelector(`#pergunta-${Q1}`)).not.toBeNull()
    expect(buttonNamed('Perguntas anteriores').disabled).toBe(true)
    await act(async () => root.unmount())
  })

  test('falha ao carregar as aulas mostra o aviso', async () => {
    stub({})
    const { container, root } = await montar(null)
    expect(container.textContent).toContain('as aulas com perguntas')
    await act(async () => root.unmount())
  })
})
