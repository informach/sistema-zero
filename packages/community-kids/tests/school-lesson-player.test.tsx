import { afterAll, afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useContext } from 'react'
import type { CourseDetailView, LessonDetailView } from '../src/lib/types'

/**
 * C2 (Sistema Zero Escola): a aula no tablet com o player comum. A página declara o BFF do crachá
 * (`sz-lesson-api`) e a prova da sessão (`sz-session`): o player chama os caminhos de sempre e tudo
 * vai para `/api/escola/membros/*` com a sessão do crachá. Concluir, a recusa da regra real e o
 * "Chamar a professora" com a parte de agora. Compara textos e booleanos.
 */
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  usePathname: () => useContext(PathnameContext),
  useRouter: () => {
    const router = useContext(AppRouterContext)
    if (!router) throw new Error('Missing test router')
    return router
  },
}))
const SESSAO = '33333333-3333-4333-8333-333333333333'
// A página do tablet tem endereço de verdade (o `sessionFetch` resolve o caminho contra ele).
;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
  'http://kids.test/escola/aula/b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1',
)
document.head.innerHTML = `<meta name="sz-session" content="${SESSAO}"><meta name="sz-lesson-api" content="/api/escola/membros">`
// O `sessionFetch` guarda a prova na primeira leitura da meta, no módulo, que é o mesmo para todos os
// arquivos do processo: a prova de outro arquivo não pode assinar os pedidos deste (run 47655861472).
const { resetPageSessionIdForTests } = await import('@sistemazero/member-shell/lib/session-fetch')
resetPageSessionIdForTests()
const { SchoolLessonPlayer } = await import('../src/components/escola/school-lesson-player')
const { SchoolSessionProvider } = await import('../src/components/escola/school-session')
const work = await import('../src/lib/school-tablet-work')
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
  document.head.innerHTML = ''
  resetPageSessionIdForTests()
})

const ATIVIDADE = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1'
const AULA = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
const course: CourseDetailView = {
  slug: 'a-chave-do-farol',
  title: 'A Chave do Farol',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  access: { accessType: 'institution_contract', expiresAt: null },
  progress: { completedLessons: 0, totalLessons: 3, percent: 0, lastCompletedAt: null },
  continueLessonId: AULA,
  myRating: null,
  salesPageUrl: null,
  modules: [],
} as unknown as CourseDetailView
const lesson: LessonDetailView = {
  id: AULA,
  slug: AULA,
  title: 'A luz do farol',
  courseSlug: course.slug,
  moduleId: 'unidade',
  estimatedMinutes: null,
  completed: false,
  positionSeconds: null,
  blocks: [],
  attachments: [],
}

type Call = { url: string; method: string; body: unknown; session: string | null }
const calls: Call[] = []
let current: LessonDetailView = lesson
let complete: () => Response = () =>
  Response.json({ completedLessons: 1, totalLessons: 3, percent: 33, lastCompletedAt: null })
const originalFetch = globalThis.fetch
beforeEach(() => {
  calls.length = 0
  work.resetSchoolWork()
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://kids.test')
      calls.push({
        url: url.pathname,
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' && init.body ? JSON.parse(init.body) : null,
        session: new Headers(init?.headers).get('x-sz-session'),
      })
      if (url.pathname === `/api/escola/membros/courses/${course.slug}/lessons/${AULA}`)
        return Response.json(current)
      if (url.pathname === `/api/escola/membros/lessons/${AULA}/complete`) return complete()
      if (url.pathname.endsWith('/ajuda')) return Response.json({ id: 'm1' }, { status: 201 })
      return Response.json({ error: { code: 'NOT_IN_FIXTURE' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
})

function mount(view: LessonDetailView = lesson) {
  current = view
  const router = {
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh() {},
    bfcacheId: 'test',
  }
  return render(
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={`/escola/aula/${AULA}`}>
        <SchoolSessionProvider
          session={{ sessionId: SESSAO, nickname: 'Raio', idleExpiresAt: '2027-03-09T15:10:00Z' }}
        >
          <SchoolLessonPlayer
            course={course}
            lesson={view}
            activityId={ATIVIDADE}
            sessionId={SESSAO}
          />
        </SchoolSessionProvider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>,
  )
}

test('o player lê e conclui pelo BFF do crachá, com a prova da sessão; o "Sair" vê "Salvo"', async () => {
  mount()
  const button = await screen.findByRole('button', { name: 'Concluir aula' })
  await act(async () => {
    fireEvent.click(button)
  })
  await waitFor(() =>
    expect(
      screen.queryAllByText('Aula concluída! A professora vê que você terminou.').length > 0,
    ).toBe(true),
  )
  const lessonCalls = calls.filter((call) => call.url.startsWith('/api/escola/membros/'))
  expect(lessonCalls.map((call) => [call.method, call.url])).toEqual([
    ['GET', `/api/escola/membros/courses/${course.slug}/lessons/${AULA}`],
    // A abertura grava a parte de agora (a navegação nativa) pelo mesmo BFF.
    ['POST', `/api/escola/membros/lessons/${AULA}/navigation`],
    ['POST', `/api/escola/membros/lessons/${AULA}/complete`],
  ])
  expect(lessonCalls.every((call) => call.session === SESSAO)).toBe(true)
  // Nada vai para o BFF do Kids de casa.
  expect(calls.some((call) => call.url.startsWith('/api/members/'))).toBe(false)
  expect(work.schoolWorkSnapshot().find((item) => item.key === `aula:${AULA}`)?.state).toBe('saved')
})

test('a regra real recusa: a frase do Members aparece e o "Sair" vê o que falhou', async () => {
  complete = () =>
    Response.json(
      { error: { code: 'QUIZ_GATE_NOT_PASSED', message: 'Passe no quiz da aula para concluir.' } },
      { status: 409 },
    )
  mount()
  const button = await screen.findByRole('button', { name: 'Concluir aula' })
  await act(async () => {
    fireEvent.click(button)
  })
  await waitFor(() =>
    expect(work.schoolWorkSnapshot().find((item) => item.key === `aula:${AULA}`)?.state).toBe(
      'failed',
    ),
  )
  expect(screen.queryAllByText(/Aula concluída!/).length).toBe(0)
  // A trava genérica do E6 não existe mais.
  expect(screen.queryAllByText(/termina com a professora/).length).toBe(0)
})

test('"Chamar a professora" manda o recado da atividade, com a prova da sessão', async () => {
  mount()
  fireEvent.click(await screen.findByRole('button', { name: 'Chamar a professora' }))
  await waitFor(() =>
    expect(screen.queryAllByText(/A professora foi chamada/).length > 0).toBe(true),
  )
  const help = calls.find((call) => call.url === `/api/escola/atividades/${ATIVIDADE}/ajuda`)
  expect(help?.method).toBe('POST')
  expect(help?.session).toBe(SESSAO)
})

test('D3: a galeria da aula no tablet escolhe entre os trabalhos desta aula, nunca a galeria de casa', async () => {
  mount({
    ...lesson,
    blocks: [
      {
        id: 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
        kind: 'pinta',
        sortOrder: 1,
        blockRevision: 'g'.repeat(32),
        content: { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 2 } },
      },
    ],
  })
  fireEvent.click(await screen.findByRole('button', { name: 'Escolher nesta aula' }))
  // A aula não tem editor do Pinta: não há trabalho desta aula para escolher.
  await waitFor(() =>
    expect(
      screen.queryAllByText(
        'Ainda não há trabalho guardado nesta aula. Faça a parte do Pinta e volte aqui.',
      ).length,
    ).toBe(1),
  )
  // Nenhum seletor da galeria de casa e nenhum texto da galeria fechada.
  expect(screen.queryAllByRole('button', { name: /Escolher no/ }).length).toBe(0)
  expect(screen.queryAllByText(/galeria de casa/).length).toBe(0)
  expect(calls.some((call) => call.url.endsWith('/gallery-delivery'))).toBe(false)
  expect(calls.some((call) => call.url.startsWith('/api/creations'))).toBe(false)
})

test('galeria da aula em casa: o tablet segue no D3 mesmo com a fonte das criações em canonical', async () => {
  // O Members nunca diz `creationSource` ao crachá; mesmo que viesse, o tablet não troca a galeria.
  mount({
    ...lesson,
    creationSource: 'canonical_subject',
    blocks: [
      {
        id: 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
        kind: 'pinta',
        sortOrder: 1,
        blockRevision: 'g'.repeat(32),
        content: { kind: 'pinta', initialAsset: null, gallery: { minItems: 1, maxItems: 1 } },
      },
    ],
  })
  await waitFor(() =>
    expect(screen.queryAllByRole('button', { name: 'Escolher nesta aula' }).length).toBe(1),
  )
  expect(screen.queryAllByRole('button', { name: /Escolher no/ }).length).toBe(0)
  expect(calls.some((call) => call.url.startsWith('/api/criacoes/'))).toBe(false)
  expect(calls.some((call) => call.url.endsWith('/gallery-delivery'))).toBe(false)
})

test('C3: com o perfil da família, o Estúdio, o Pinta e o Molda da aula mostram o texto no lugar do editor', async () => {
  const editor = (id: string, kind: string, extra: Record<string, unknown> = {}) => ({
    id,
    kind,
    sortOrder: 1,
    blockRevision: id.slice(0, 1).repeat(32),
    content: { kind, ...extra },
  })
  mount({
    ...lesson,
    tabletLessonDrafts: 'family_profile',
    blocks: [
      editor('d1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1', 'pinta'),
      editor('e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1', 'molda'),
      editor('f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1', 'pinta', {
        gallery: { minItems: 1, maxItems: 2 },
      }),
    ],
  } as unknown as LessonDetailView)
  const texto =
    'Com o seu perfil da família, este trabalho ainda não fica guardado no tablet da escola. Faça esta parte em casa ou chame a professora.'
  await waitFor(() => expect(screen.queryAllByText(texto).length).toBe(2))
  // D3: sem trabalho da aula guardado no tablet, a galeria diz isso no lugar do envio.
  expect(
    screen.queryAllByText(
      'Com o seu perfil da família, os trabalhos desta aula ainda não ficam guardados no tablet. Faça esta entrega em casa ou chame a professora.',
    ).length,
  ).toBe(1)
  expect(screen.queryAllByRole('button', { name: 'Escolher nesta aula' }).length).toBe(0)
  // Nenhum rascunho da aula foi pedido.
  expect(calls.some((call) => call.url.startsWith('/api/escola/aulas/'))).toBe(false)
})

test('C3: o perfil de origem da escola continua com o editor (sem o texto do perfil da família)', async () => {
  mount({
    ...lesson,
    tabletLessonDrafts: 'available',
    blocks: [
      {
        id: 'd2d2d2d2-d2d2-4d2d-8d2d-d2d2d2d2d2d2',
        kind: 'molda',
        sortOrder: 1,
        blockRevision: 'm'.repeat(32),
        content: { kind: 'molda' },
      },
    ],
  } as unknown as LessonDetailView)
  await screen.findByRole('button', { name: 'Concluir aula' })
  expect(screen.queryAllByText(/Com o seu perfil da família/).length).toBe(0)
})

test('C2: a aula da prova do navegador, com o mesmo BFF falso, vai da parte do texto ao quiz', async () => {
  // A aula e o BFF falso de `tests/escola-aula-browser.mjs`. Aula sem partes de autor: o player
  // monta "texto" e "Faça o quiz" (duas partes), e o quiz abre pela apresentação ("Começar!").
  const { LESSON, schoolTabletApi } = await import('./fixtures/school-tablet-runner.mjs')
  const posts: { method: string; path: string; session: string | null }[] = []
  const api = schoolTabletApi(posts)
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://kids.test')
      const raw = typeof init?.body === 'string' ? init.body : ''
      const request = {
        method: init?.method ?? 'GET',
        headers: { 'x-sz-session': new Headers(init?.headers).get('x-sz-session') ?? undefined },
        async *[Symbol.asyncIterator]() {
          if (raw) yield raw
        },
      }
      return new Promise<Response>((resolve) => {
        void api(request, url, (body: unknown, status = 200) =>
          resolve(Response.json(body, { status })),
        )
      })
    },
    { preconnect: originalFetch.preconnect },
  )
  mount(LESSON)
  await waitFor(() =>
    expect(screen.queryAllByText('O farol acende quando a chave está com você.').length > 0).toBe(
      true,
    ),
  )
  expect(screen.queryAllByText('Quando o farol acende?').length).toBe(0)
  fireEvent.click(await screen.findByRole('button', { name: 'Próxima parte' }))
  await waitFor(() => expect(screen.queryAllByText('Hora do desafio!').length > 0).toBe(true))
  const concluir = screen.getByRole('button', { name: 'Concluir aula' }) as HTMLButtonElement
  expect(concluir.disabled).toBe(true)
  expect(screen.queryAllByText('Passe no quiz da aula para concluir').length > 0).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Começar!' }))
  await waitFor(() => expect(screen.queryAllByText('Quando o farol acende?').length > 0).toBe(true))
  // A troca de parte foi gravada pelo BFF do crachá, com a prova da sessão.
  expect(
    posts.some(
      (post) =>
        post.method === 'POST' &&
        post.path === `/api/escola/membros/lessons/${AULA}/navigation` &&
        post.session === SESSAO,
    ),
  ).toBe(true)
  expect(posts.every((post) => post.session === SESSAO)).toBe(true)
  expect(posts.some((post) => post.path.startsWith('/api/members/'))).toBe(false)
})

test('C2b: a aula com Python da prova do navegador monta o bloco do Estúdio, com o mural e a galeria da aula', async () => {
  // A aula e as respostas da página de `tests/escola-aula-browser.mjs` (o módulo compartilhado com
  // o fixture do navegador) na frente do mesmo BFF falso. Antes da correção, o parser dos blocos
  // recusava o documento Python (sem `index.html`) e o bloco do Estúdio sumia da aula.
  const { schoolTabletApi } = await import('./fixtures/school-tablet-runner.mjs')
  const { BLOCO_PYTHON, schoolPythonLesson } = await import(
    './fixtures/school-tablet-python-lesson'
  )
  const { lesson: python, answer } = await schoolPythonLesson(SESSAO)
  const posts: {
    method: string
    path: string
    session: string | null
    body?: { subject?: { id?: string } } | null
  }[] = []
  const api = schoolTabletApi(posts)
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://kids.test')
      const raw = typeof init?.body === 'string' ? init.body : ''
      const request = {
        method: init?.method ?? 'GET',
        headers: { 'x-sz-session': new Headers(init?.headers).get('x-sz-session') ?? undefined },
        async *[Symbol.asyncIterator]() {
          if (raw) yield raw
        },
      }
      // Como no navegador: o servidor da prova grava (e responde), e a página responde antes.
      const recorded = await new Promise<Response>((resolve) => {
        void api(request, url, (body: unknown, status = 200) =>
          resolve(Response.json(body, { status })),
        )
      })
      // O endereço do executor como no navegador da prova (`127.0.0.1`): só `https` ou o local.
      return (await answer(url.pathname, init, 'http://localhost')) ?? recorded
    },
    { preconnect: originalFetch.preconnect },
  )
  // O rascunho local do Estúdio vive no IndexedDB do navegador (aqui, o de mentira).
  const idb = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB'),
    keyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange')
  Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true })
  Object.defineProperty(globalThis, 'IDBKeyRange', { value: IDBKeyRange, configurable: true })
  try {
    // A galeria aparece antes da importação do Estúdio e do preparo do IndexedDB.
    // Cada etapa espera o próprio sinal de prontidão, inclusive com o pacote ainda fora do cache.
    const carregamento = { timeout: 10_000 }
    mount(python)
    // D3: a galeria da aula escolhe entre os trabalhos desta aula (nunca a galeria de casa).
    await waitFor(
      () => expect(screen.queryAllByRole('button', { name: 'Escolher nesta aula' }).length).toBe(1),
      carregamento,
    )
    expect(screen.queryAllByText(/galeria de casa/).length).toBe(0)
    // O bloco do Estúdio está na aula, no lugar do "Compartilhar": D2, o Python vai ao mural da
    // escola com a mesma régua do Clássico ("Mandar para o mural da escola").
    await waitFor(
      () =>
        expect(
          screen.queryAllByRole('button', { name: 'Mandar para o mural da escola' }).length,
        ).toBe(1),
      carregamento,
    )
    expect(screen.queryAllByRole('button', { name: /Compartilhar/ }).length).toBe(0)
    expect(
      posts.some(
        (post) =>
          post.path ===
            `/api/escola/membros/lessons/${python.id}/blocks/${BLOCO_PYTHON}/studio-context` &&
          post.session === SESSAO,
      ),
    ).toBe(true)
    expect(posts.every((post) => post.session === SESSAO)).toBe(true)
    // O ambiente Python sai pelo BFF do crachá e o bloco fica pronto (a mesma régua da prova).
    const runtime = `/api/escola/membros/lessons/${python.id}/blocks/${BLOCO_PYTHON}/studio-runtime`
    await waitFor(
      () => expect(posts.some((post) => post.path === runtime)).toBe(true),
      carregamento,
    )
    const block = () => document.getElementById(`lesson-block-${BLOCO_PYTHON}`)?.textContent ?? ''
    await waitFor(() => expect(block().includes('Preparando o jogo')).toBe(false), carregamento)
    expect(
      /Não foi possível preparar o ambiente Python|Seu acesso mudou|O ambiente Python mudou/.test(
        block(),
      ),
    ).toBe(false)
    const asked = posts.find((post) => post.path === runtime)
    expect(asked?.session).toBe(SESSAO)
    expect(asked?.body?.subject?.id).toBe(`sz-lesson-studio-${SESSAO}-${BLOCO_PYTHON}`)
    expect(posts.some((post) => post.path.startsWith('/api/members/'))).toBe(false)
  } finally {
    if (idb) Object.defineProperty(globalThis, 'indexedDB', idb)
    else Reflect.deleteProperty(globalThis, 'indexedDB')
    if (keyRange) Object.defineProperty(globalThis, 'IDBKeyRange', keyRange)
    else Reflect.deleteProperty(globalThis, 'IDBKeyRange')
  }
}, 30_000)
