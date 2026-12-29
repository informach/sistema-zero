import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import { LESSON_GALLERY_WORKS_COPY } from '@sistemazero/member-shell/components/lesson-gallery-works'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useContext } from 'react'
import {
  SCHOOL_ORIGIN_DELIVERY_UNAVAILABLE,
  SCHOOL_ORIGIN_PREPARING,
  schoolOriginLessonPlayer,
} from '../src/lib/school-origin-lesson'
import type { CourseDetailView, LessonDetailView } from '../src/lib/types'

/**
 * Revisão do C3b (Sistema Zero Escola): o player da aula EM CASA do perfil que a família assumiu
 * da escola segue a leitura da aula (o servidor decide). `canonical`: o envio do desenho do Pinta
 * vai ao BFF do objeto canônico (`/api/aulas/:aula/entregas/pinta/:bloco`) e, desde o D3, a galeria
 * da aula também (`/api/aulas/:aula/entregas/galeria/:bloco`). `school_origin_preparing`: o perfil ainda não foi admitido, nenhum escritor guardaria, então
 * o Estúdio, o Pinta e o Molda mostram o texto do preparo no lugar do editor e nenhum rascunho é
 * pedido. Galeria da aula em casa (09/12/2026): com `creationSource: 'canonical_subject'` na leitura
 * (a fonte global em `canonical`), a galeria é a de sempre, listando do canônico; sem o campo
 * (`legacy`, `frozen`), a galeria da aula do D3. Compara textos e booleanos.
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
const { LessonPlayer } = await import(
  '../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
)
const { LessonCompletionRefreshProvider } = await import(
  '../src/components/kids/lesson-completion-refresh'
)
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})

const AULA = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'
const PERFIL = '22222222-cccc-4222-8222-222222222222'
const course: CourseDetailView = {
  slug: 'farol',
  title: 'O farol',
  subtitle: null,
  description: null,
  coverImageUrl: null,
  access: { accessType: 'enrollment', expiresAt: null },
  progress: { completedLessons: 0, totalLessons: 1, percent: 0, lastCompletedAt: null },
  continueLessonId: AULA,
  myRating: null,
  salesPageUrl: null,
  modules: [],
}
const editor = (id: string, kind: 'pinta' | 'molda', extra: Record<string, unknown> = {}) => ({
  id,
  kind,
  sortOrder: 1,
  blockRevision: 'r'.repeat(32),
  content:
    kind === 'pinta'
      ? { kind, initialAsset: null, purpose: 'submission', ...extra }
      : { kind, start: { kind: 'empty' }, modelName: 'peca' },
})

const calls: string[] = []
const originalFetch = globalThis.fetch
// Desmontar pode iniciar a última gravação. Espere o descarte ainda com o BFF
// do próprio caso, inclusive quando só se verificou a releitura da aula.
async function encerrarPlayer() {
  cleanup()
  const { disposeSchoolOriginLessonDraftCloudsForTests } = await import(
    '@sistemazero/member-shell/lib/school-lesson-draft-transport'
  )
  await disposeSchoolOriginLessonDraftCloudsForTests()
}
afterEach(async () => {
  try {
    await encerrarPlayer()
  } finally {
    globalThis.fetch = originalFetch
    calls.length = 0
  }
})

function mount(lesson: LessonDetailView) {
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL) => {
      calls.push(String(input))
      // A releitura da aula devolve a mesma leitura (o servidor decide o campo).
      if (String(input) === `/api/members/courses/${course.slug}/lessons/${AULA}`)
        return Response.json(lesson)
      if (String(input).endsWith('/navigation')) return Response.json({ sectionId: null })
      return Response.json({})
    }),
    { preconnect: originalFetch.preconnect },
  )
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
      <PathnameContext.Provider value={`/cursos/${course.slug}/aulas/${AULA}`}>
        <LessonCompletionRefreshProvider>
          <LessonPlayer
            course={course}
            lesson={lesson}
            nextLessonHref={null}
            viewerId={PERFIL}
            viewerWatermark={null}
            ratingViewer={{ name: 'Raio Azul', age: null, avatarUrl: null }}
            shareUrl={null}
            lessonDraftsEnabled
          />
        </LessonCompletionRefreshProvider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>,
  )
}

describe('revisão do C3b: o player de casa do perfil assumido da escola', () => {
  test('canonical: o desenho do Pinta e a galeria da aula vão aos BFFs do objeto canônico', () => {
    const options = schoolOriginLessonPlayer('canonical')
    expect(options.pintaDeliveryUrl?.(AULA, 'b/1')).toBe(`/api/aulas/${AULA}/entregas/pinta/b%2F1`)
    // D3: a galeria escolhe entre os trabalhos desta aula, pelo BFF de casa.
    expect(options.lessonGallery?.url?.(AULA, 'g/1')).toBe(
      `/api/aulas/${AULA}/entregas/galeria/g%2F1`,
    )
    expect(options.deliveryUnavailable === undefined).toBe(true)
    expect(options.editorUnavailable === undefined).toBe(true)
    // O perfil criado pela família (sem o campo) segue com o player de sempre.
    expect(schoolOriginLessonPlayer(undefined)).toEqual({})
  })

  test('school_origin_preparing: o editor não abre, o texto do preparo aparece e nenhum rascunho é pedido', async () => {
    mount({
      id: AULA,
      slug: AULA,
      title: 'O farol em casa',
      courseSlug: course.slug,
      moduleId: 'unidade',
      estimatedMinutes: null,
      completed: false,
      positionSeconds: null,
      attachments: [],
      lessonDraftSource: 'school_origin_preparing',
      blocks: [
        editor('d1d1d1d1-d1d1-4d1d-8d1d-d1d1d1d1d1d1', 'pinta'),
        editor('e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1', 'molda'),
        editor('f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1', 'pinta', {
          gallery: { minItems: 1, maxItems: 2 },
        }),
      ],
    } as unknown as LessonDetailView)
    await waitFor(() => expect(screen.queryAllByText(SCHOOL_ORIGIN_PREPARING).length).toBe(2))
    expect(screen.queryAllByText(SCHOOL_ORIGIN_DELIVERY_UNAVAILABLE.gallery).length).toBe(1)
    expect(
      calls.some(
        (url) =>
          url.startsWith('/api/aulas/') ||
          url.startsWith('/api/creations') ||
          url.includes('/rascunhos/'),
      ),
    ).toBe(false)
  })

  test('a página da prova de casa: a releitura da aula ao montar recebe a mesma aula e o player abre', async () => {
    const { FocusModeProvider } = await import(
      '@sistemazero/member-shell/components/creator/focus-mode'
    )
    const { LessonParityPreview } = await import(
      '../../member-shell/tests/browser/lesson-parity-context'
    )
    const { course: page } = await import('../../member-shell/tests/browser/lesson-parity-data')
    const data = await import('./fixtures/school-origin-lesson-data.mjs')
    // O curso da página é o da aula compartilhada (a releitura vai ao slug dele).
    expect(page.slug).toBe(data.COURSE_SLUG)
    expect(data.HOME_LESSON.courseSlug).toBe(page.slug)
    expect(data.HOME_LESSON.lessonDraftSource).toBe('canonical')
    const tree = () => (
      <LessonParityPreview>
        <FocusModeProvider viewerId={data.PERFIL}>
          <LessonCompletionRefreshProvider>
            <LessonPlayer
              course={page}
              lesson={data.HOME_LESSON}
              nextLessonHref={null}
              viewerWatermark={null}
              viewerId={data.PERFIL}
              ratingViewer={{ name: 'Raio Azul', age: null, avatarUrl: null }}
              shareUrl={null}
              lessonDraftsEnabled
            />
          </LessonCompletionRefreshProvider>
        </FocusModeProvider>
      </LessonParityPreview>
    )
    /** O BFF falso da prova de navegador: a releitura só é respondida com `answerRead`. */
    const stub = (answerRead: boolean) =>
      Object.assign(
        mock(async (input: RequestInfo | URL) => {
          const url = String(input)
          calls.push(url)
          if (answerRead && url === data.HOME_LESSON_PATH) return Response.json(data.HOME_LESSON)
          if (url.endsWith('/navigation')) return Response.json({ sectionId: null })
          if (url.includes('/rascunhos/')) return Response.json({ item: null })
          return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
        }),
        { preconnect: originalFetch.preconnect },
      )
    // Sem a releitura respondida, o player cai no recado de recuperar o progresso (o que o CI viu).
    globalThis.fetch = stub(false)
    const broken = render(tree())
    await waitFor(() =>
      expect(screen.queryAllByText(/Não deu para carregar seu progresso/).length).toBe(1),
    )
    broken.unmount()
    calls.length = 0
    // Com a mesma aula na releitura, a aula abre.
    globalThis.fetch = stub(true)
    render(tree())
    await waitFor(() =>
      expect(screen.queryAllByText('Desenhe a luz do farol do seu jeito.').length).toBe(1),
    )
    expect(calls.includes(data.HOME_LESSON_PATH)).toBe(true)
    expect(screen.queryAllByText(/Não deu para carregar seu progresso/).length).toBe(0)
  })

  test('a página da prova de casa: o bloco do Pinta monta e lê o rascunho no BFF canônico, com as duas provas da sessão', async () => {
    const { FocusModeProvider } = await import(
      '@sistemazero/member-shell/components/creator/focus-mode'
    )
    const { LessonParityPreview } = await import(
      '../../member-shell/tests/browser/lesson-parity-context'
    )
    const { course: page } = await import('../../member-shell/tests/browser/lesson-parity-data')
    const data = await import('./fixtures/school-origin-lesson-data.mjs')
    const { resetPageSessionIdForTests } = await import(
      '@sistemazero/member-shell/lib/session-fetch'
    )
    const SESSAO = '44444444-cccc-4444-8444-444444444444'
    const draft = `/api/aulas/${data.AULA}/rascunhos/lesson-pinta/${data.BLOCO_PINTA}`
    const seen: { url: string; method: string; session: string | null; viewer: string | null }[] =
      []
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input), location.href)
        const headers = new Headers(init?.headers)
        seen.push({
          url: url.pathname,
          method: init?.method ?? 'GET',
          session: headers.get('x-sz-session'),
          viewer: headers.get('x-sz-viewer'),
        })
        if (url.pathname === data.HOME_LESSON_PATH) return Response.json(data.HOME_LESSON)
        if (url.pathname.endsWith('/navigation')) return Response.json({ sectionId: null })
        if (url.pathname === draft) return Response.json({ item: null })
        return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
      }),
      { preconnect: originalFetch.preconnect },
    )
    // A página de casa tem endereço de verdade (o `sessionFetch` resolve o caminho contra ele) e
    // declara a sessão do perfil (a mesma meta da prova de navegador); o rascunho local do Pinta
    // vive no IndexedDB (aqui, o de mentira). Tudo volta ao fim, inclusive a prova que o
    // `sessionFetch` guarda na primeira leitura: ela começa e termina como num documento novo
    // (esquecida, ela assinava os pedidos dos arquivos seguintes, run 47655861472).
    const happy = (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM,
      previousUrl = location.href
    happy.setURL(`http://kids.test/cursos/${page.slug}/aulas/${data.AULA}`)
    const meta = document.createElement('meta')
    meta.name = 'sz-session'
    meta.content = SESSAO
    document.head.append(meta)
    resetPageSessionIdForTests()
    const idb = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB'),
      keyRange = Object.getOwnPropertyDescriptor(globalThis, 'IDBKeyRange')
    Object.defineProperty(globalThis, 'indexedDB', { value: new IDBFactory(), configurable: true })
    Object.defineProperty(globalThis, 'IDBKeyRange', { value: IDBKeyRange, configurable: true })
    try {
      render(
        <LessonParityPreview>
          <FocusModeProvider viewerId={data.PERFIL}>
            <LessonCompletionRefreshProvider>
              <LessonPlayer
                course={page}
                lesson={data.HOME_LESSON}
                nextLessonHref={null}
                viewerWatermark={null}
                viewerId={data.PERFIL}
                ratingViewer={{ name: 'Raio Azul', age: null, avatarUrl: null }}
                shareUrl={null}
                lessonDraftsEnabled
              />
            </LessonCompletionRefreshProvider>
          </FocusModeProvider>
        </LessonParityPreview>,
      )
      // O bloco do Pinta está na aula (com `initialAsset: null` fora da galeria ele sumia).
      await waitFor(() =>
        expect(screen.queryAllByRole('button', { name: 'Enviar meu desenho' }).length).toBe(1),
      )
      // O sinal de verdade: o pedido do rascunho ao BFF do escritor canônico, com as duas provas.
      await waitFor(
        () => expect(seen.some((call) => call.url === draft && call.method === 'GET')).toBe(true),
        { timeout: 10_000 },
      )
      const read = seen.find((call) => call.url === draft && call.method === 'GET')
      // A prova da página é a sessão que o documento declarou.
      expect(read?.session).toBe(SESSAO)
      expect(read?.viewer).toBe(data.PERFIL)
      expect(
        seen.some(
          (call) => call.url.startsWith('/api/creations') || call.url.startsWith('/api/escola/'),
        ),
      ).toBe(false)
    } finally {
      // A nuvem do rascunho de casa sobrevive ao player: desligada aqui, com o `fetch` deste caso,
      // a nova tentativa da subida recusada não sai no arquivo seguinte (run 47756432413).
      await encerrarPlayer()
      meta.remove()
      resetPageSessionIdForTests()
      happy.setURL(previousUrl)
      if (idb) Object.defineProperty(globalThis, 'indexedDB', idb)
      else Reflect.deleteProperty(globalThis, 'indexedDB')
      if (keyRange) Object.defineProperty(globalThis, 'IDBKeyRange', keyRange)
      else Reflect.deleteProperty(globalThis, 'IDBKeyRange')
    }
  }, 30_000)
})

describe('galeria da aula em casa: a galeria de sempre com a fonte em canonical', () => {
  const GALERIA = 'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2'
  const galleryLesson = (extra: Partial<LessonDetailView>) =>
    ({
      id: AULA,
      slug: AULA,
      title: 'O farol em casa',
      courseSlug: course.slug,
      moduleId: 'unidade',
      estimatedMinutes: null,
      completed: false,
      positionSeconds: null,
      attachments: [],
      lessonDraftSource: 'canonical',
      blocks: [editor(GALERIA, 'pinta', { gallery: { minItems: 1, maxItems: 1 } })],
      ...extra,
    }) as unknown as LessonDetailView

  /** O BFF falso de casa: a releitura, a lista do canônico e a entrega da galeria de sempre. */
  function mountGallery(lesson: LessonDetailView) {
    const seen: { url: string; method: string; body: unknown; viewer: string | null }[] = []
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input), 'http://kids.test')
        seen.push({
          url: url.pathname,
          method: init?.method ?? 'GET',
          body: typeof init?.body === 'string' && init.body ? JSON.parse(init.body) : null,
          viewer: new Headers(init?.headers).get('x-sz-viewer'),
        })
        if (url.pathname === `/api/members/courses/${course.slug}/lessons/${AULA}`)
          return Response.json(lesson)
        if (url.pathname.endsWith('/navigation')) return Response.json({ sectionId: null })
        if (url.pathname === '/api/criacoes/livres/pinta')
          return Response.json({
            items: [
              {
                itemId: 'dino',
                name: 'Meu dino',
                kind: 'pixel-sprite',
                revision: 3,
                thumb: null,
                itemUpdatedAt: '2026-12-09T10:00:00.000Z',
              },
            ],
            nextCursor: null,
          })
        if (url.pathname.endsWith('/gallery-delivery') && init?.method === 'POST')
          return Response.json({ submittedAt: '2026-12-09T10:00:00.000Z' })
        return Response.json({ error: { code: 'NOT_IN_FIXTURE' } }, { status: 404 })
      }),
      { preconnect: originalFetch.preconnect },
    )
    const router = {
      back() {},
      forward() {},
      push() {},
      replace() {},
      prefetch() {},
      refresh() {},
      bfcacheId: 'test',
    }
    render(
      <AppRouterContext.Provider value={router}>
        <PathnameContext.Provider value={`/cursos/${course.slug}/aulas/${AULA}`}>
          <LessonCompletionRefreshProvider>
            <LessonPlayer
              course={course}
              lesson={lesson}
              nextLessonHref={null}
              viewerId={PERFIL}
              viewerWatermark={null}
              ratingViewer={{ name: 'Raio Azul', age: null, avatarUrl: null }}
              shareUrl={null}
              lessonDraftsEnabled
            />
          </LessonCompletionRefreshProvider>
        </PathnameContext.Provider>
      </AppRouterContext.Provider>,
    )
    return seen
  }

  test('as opções do player pelos dois campos da leitura (os três casos)', () => {
    // canonical: a galeria de sempre do canônico; o envio do desenho segue pelo BFF de casa (C3b).
    const canonical = schoolOriginLessonPlayer('canonical', 'canonical_subject')
    expect(canonical.lessonGallery === undefined).toBe(true)
    expect(canonical.creationSource).toBe('canonical')
    expect(canonical.pintaDeliveryUrl?.(AULA, 'b/1')).toBe(
      `/api/aulas/${AULA}/entregas/pinta/b%2F1`,
    )
    expect(canonical.deliveryUnavailable === undefined).toBe(true)
    expect(canonical.editorUnavailable === undefined).toBe(true)
    // legacy e frozen (sem o campo): a galeria da aula do D3, como antes.
    const legacy = schoolOriginLessonPlayer('canonical')
    expect(legacy.lessonGallery?.url?.(AULA, 'g/1')).toBe(
      `/api/aulas/${AULA}/entregas/galeria/g%2F1`,
    )
    expect(legacy.creationSource === undefined).toBe(true)
    // O perfil ainda em preparo segue com o texto do preparo, também em canonical.
    expect(schoolOriginLessonPlayer('school_origin_preparing', 'canonical_subject')).toEqual(
      schoolOriginLessonPlayer('school_origin_preparing'),
    )
    // O perfil criado pela família não passa por aqui.
    expect(schoolOriginLessonPlayer(undefined, 'canonical_subject')).toEqual({})
    expect(schoolOriginLessonPlayer('canonical_subject')).toEqual({})
  })

  test('canonical: a galeria de sempre lista do canônico e entrega pela rota de sempre, nunca pelo D3', async () => {
    const seen = mountGallery(galleryLesson({ creationSource: 'canonical_subject' }))
    const choose = await screen.findByRole('button', { name: 'Escolher no Pinta' })
    expect(
      screen.queryAllByRole('button', { name: LESSON_GALLERY_WORKS_COPY.escolher }).length,
    ).toBe(0)
    fireEvent.click(choose)
    await waitFor(() => expect(screen.queryAllByLabelText('Meu dino').length).toBe(1))
    fireEvent.click(screen.getByLabelText('Meu dino'))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar (1)' }))
    await waitFor(() =>
      expect(
        seen.some((call) => call.method === 'POST' && call.url.endsWith('/gallery-delivery')),
      ).toBe(true),
    )
    // A lista veio do armazenamento canônico (a porta da V6), com o perfil da aba.
    const list = seen.find((call) => call.url === '/api/criacoes/livres/pinta')
    expect(list?.viewer).toBe(PERFIL)
    const sent = seen.filter((call) => call.method === 'POST' && call.url.includes('/blocks/'))
    expect(sent.map((call) => call.url)).toEqual([
      `/api/members/lessons/${AULA}/blocks/${GALERIA}/gallery-delivery`,
    ])
    expect((sent[0]?.body as { items?: unknown }).items).toEqual([{ itemId: 'dino', revision: 3 }])
    expect(sent[0]?.viewer).toBe(PERFIL)
    // Nada vai ao BFF da galeria da aula, à lista V1 nem aos rascunhos da aula.
    expect(seen.some((call) => call.url.startsWith(`/api/aulas/${AULA}/entregas/`))).toBe(false)
    expect(seen.some((call) => call.url.startsWith('/api/members/creations'))).toBe(false)
    expect(
      seen
        .filter((call) => call.url.includes('/rascunhos/'))
        .map(({ method, url }) => [method, url]),
    ).toEqual([])
  })

  test('legacy e frozen (sem o campo): a galeria da aula do D3, como antes', async () => {
    const seen = mountGallery(galleryLesson({}))
    await waitFor(() =>
      expect(
        screen.queryAllByRole('button', { name: LESSON_GALLERY_WORKS_COPY.escolher }).length,
      ).toBe(1),
    )
    expect(screen.queryAllByRole('button', { name: 'Escolher no Pinta' }).length).toBe(0)
    expect(seen.some((call) => call.url.startsWith('/api/criacoes/'))).toBe(false)
    expect(seen.some((call) => call.url.endsWith('/gallery-delivery'))).toBe(false)
  })
})
