import { afterAll, describe, expect, mock, test } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { useContext } from 'react'

/**
 * Virada, lote V6: o player da aula da família segue a leitura da aula (o servidor decide).
 * `canonical_subject`: o rascunho do bloco vai ao transporte de todo sujeito
 * (`/api/criacoes/aulas/...`), com as duas provas da sessão. Sem o campo (`legacy`): a nuvem V1 de
 * sempre (`/api/creations/lesson-*`), sem nenhum pedido canônico. Compara textos e booleanos.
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
const originalFetch = globalThis.fetch

async function openWith(source: 'canonical_subject' | undefined) {
  const { FocusModeProvider } = await import(
    '@sistemazero/member-shell/components/creator/focus-mode'
  )
  const { LessonParityPreview } = await import(
    '../../member-shell/tests/browser/lesson-parity-context'
  )
  const { course: page } = await import('../../member-shell/tests/browser/lesson-parity-data')
  const data = await import('./fixtures/school-origin-lesson-data.mjs')
  const { resetPageSessionIdForTests } = await import('@sistemazero/member-shell/lib/session-fetch')
  const { disposeSchoolOriginLessonDraftCloudsForTests } = await import(
    '@sistemazero/member-shell/lib/school-lesson-draft-transport'
  )
  const { lessonDraftSource: _school, ...family } = data.HOME_LESSON
  const lesson = source ? { ...family, lessonDraftSource: source } : family
  const SESSAO = '44444444-dddd-4444-8444-444444444444'
  const seen: { url: string; method: string; session: string | null; viewer: string | null }[] = []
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
      if (url.pathname === data.HOME_LESSON_PATH) return Response.json(lesson)
      if (url.pathname.endsWith('/navigation')) return Response.json({ sectionId: null })
      if (url.pathname.includes('/rascunhos/')) return Response.json({ item: null })
      if (url.pathname.startsWith('/api/creations/lesson-'))
        return Response.json({ error: { code: 'CREATION_NOT_FOUND' } }, { status: 404 })
      return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
    }),
    { preconnect: originalFetch.preconnect },
  )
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
  const view = render(
    <LessonParityPreview>
      <FocusModeProvider viewerId={data.PERFIL}>
        <LessonCompletionRefreshProvider>
          <LessonPlayer
            course={page}
            lesson={lesson}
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
  return {
    data,
    seen,
    SESSAO,
    async close() {
      view.unmount()
      await disposeSchoolOriginLessonDraftCloudsForTests()
      meta.remove()
      resetPageSessionIdForTests()
      happy.setURL(previousUrl)
      globalThis.fetch = originalFetch
      if (idb) Object.defineProperty(globalThis, 'indexedDB', idb)
      else Reflect.deleteProperty(globalThis, 'indexedDB')
      if (keyRange) Object.defineProperty(globalThis, 'IDBKeyRange', keyRange)
      else Reflect.deleteProperty(globalThis, 'IDBKeyRange')
    },
  }
}

describe('virada, lote V6: o player da família pela fonte que a leitura da aula diz', () => {
  test('canonical_subject: o rascunho do Pinta vai ao transporte de todo sujeito, com as duas provas', async () => {
    const page = await openWith('canonical_subject')
    try {
      const draft = `/api/criacoes/aulas/${page.data.AULA}/rascunhos/lesson-pinta/${page.data.BLOCO_PINTA}`
      await waitFor(() =>
        expect(screen.queryAllByRole('button', { name: 'Enviar meu desenho' }).length).toBe(1),
      )
      await waitFor(
        () =>
          expect(page.seen.some((call) => call.url === draft && call.method === 'GET')).toBe(true),
        { timeout: 10_000 },
      )
      const read = page.seen.find((call) => call.url === draft)
      expect(read?.session).toBe(page.SESSAO)
      expect(read?.viewer).toBe(page.data.PERFIL)
      expect(page.seen.some((call) => call.url.startsWith('/api/creations/'))).toBe(false)
      // Não é o transporte da casa da escola.
      expect(page.seen.some((call) => call.url.startsWith(`/api/aulas/`))).toBe(false)
    } finally {
      await page.close()
    }
  }, 30_000)

  test('sem o campo (legacy): a nuvem V1 de sempre, nenhum pedido canônico', async () => {
    const page = await openWith(undefined)
    try {
      await waitFor(() =>
        expect(screen.queryAllByRole('button', { name: 'Enviar meu desenho' }).length).toBe(1),
      )
      await waitFor(
        () =>
          expect(
            page.seen.some((call) =>
              call.url.startsWith(`/api/creations/lesson-pinta/${page.data.BLOCO_PINTA}`),
            ),
          ).toBe(true),
        { timeout: 10_000 },
      )
      expect(page.seen.some((call) => call.url.startsWith('/api/criacoes/'))).toBe(false)
      expect(page.seen.some((call) => call.url.includes('/rascunhos/'))).toBe(false)
    } finally {
      await page.close()
    }
  }, 30_000)
})
