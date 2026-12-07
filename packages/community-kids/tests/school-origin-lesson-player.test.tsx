import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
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
 * pedido. Compara textos e booleanos.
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
afterEach(() => {
  globalThis.fetch = originalFetch
  calls.length = 0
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
      expect(screen.queryAllByText(/Não conseguimos recuperar de onde você parou/).length).toBe(1),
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
    expect(screen.queryAllByText(/Não conseguimos recuperar de onde você parou/).length).toBe(0)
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
    const { disposeSchoolOriginLessonDraftCloudsForTests } = await import(
      '@sistemazero/member-shell/lib/school-lesson-draft-transport'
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
      await disposeSchoolOriginLessonDraftCloudsForTests()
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
