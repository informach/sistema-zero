import { afterAll, afterEach, beforeAll, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { SignJWT } from 'jose'
import { NextRequest } from 'next/server'
import type { ReactNode } from 'react'

const NativeResponse = globalThis.Response,
  nativeFetch = globalThis.fetch
GlobalRegistrator.register({ url: 'http://kids.test/' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
mock.module('server-only', () => ({}))
const pushes: string[] = []
mock.module('next/navigation', () => ({
  usePathname: () => '/bibliotecas',
  useRouter: () => ({ push: (url: string) => pushes.push(url), refresh() {} }),
}))
mock.module('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
mock.module('@/components/kids/mascot', () => ({ KidsMascot: () => null }))
const { cleanup, fireEvent, screen, waitFor } = await import('@testing-library/react')
const { renderNaFaixa } = await import('../support/plataforma')
const render = renderNaFaixa('explorador')
const { ToDoList } = await import('../../src/app/(app)/bibliotecas/to-do-list')
const { LibrariesHome } = await import('../../src/app/(app)/bibliotecas/libraries-home')
const { ContinueActivityCard } = await import('../../src/app/(app)/bibliotecas/libraries-entry')
const { ActivitySheet } = await import(
  '../../src/app/(app)/bibliotecas/atividade/[activityId]/activity-sheet'
)
const { proxy } = await import('../../src/proxy')
const { createActivityPlayerApi } = await import(
  '@sistemazero/member-shell/components/activity-library/activity-player-api'
)
const { ACCESS_COOKIE } = await import('../../src/lib/cookies')
const { PLAYER_IDS: id, playerView } = await import('./activity-player-view')
const SID_A = '84000000-0000-4000-8000-000000000001',
  SID_B = '84000000-0000-4000-8000-000000000002'
const pairId = '84000000-0000-4000-8000-000000000003'
const meta = document.createElement('meta')
meta.name = 'sz-session'
meta.content = SID_A
document.head.append(meta)
let cookieToken = '',
  tokenA = '',
  tokenB = '',
  backend = 0
const trace: { path: string; proof: string | null; status: number; body: unknown }[] = []
const rawFetch = nativeFetch
let server: ReturnType<typeof Bun.serve>
const library = {
  libraryId: id.library,
  title: 'Biblioteca',
  description: '',
  libraryLicenseId: id.license,
}
const suggestion = {
  suggestionId: id.close,
  libraryId: id.library,
  activityId: id.activity,
  revisionId: id.revision,
  variantId: id.variant,
  activityTitle: 'Sugestão privada',
  suggestedAt: '2026-12-04T00:00:00Z',
  attempt: null,
}
const attempt = {
  attemptId: id.attempt,
  activityId: id.activity,
  libraryId: id.library,
  activityTitle: 'Trabalho privado',
  state: 'paused',
  sharedSessionId: null,
  updatedAt: '2026-12-04T00:00:00Z',
}
const pair = {
  id: pairId,
  libraryId: id.library,
  activityId: id.activity,
  activityTitle: 'Dupla',
  revisionId: id.revision,
  variantId: id.variant,
  owner: { kind: 'family', familyId: id.family },
  operatorProfileId: null,
  version: 1,
  participants: [
    { profileId: id.profile, attemptId: null, status: 'invited' },
    { profileId: pairId, attemptId: null, status: 'invited' },
  ],
  createdAt: '2026-12-04T00:00:00Z',
}
beforeAll(async () => {
  // JWT sintético assinado: prova apenas a política HTTP real do proxy, não Auth/licença.
  const jwt = (sid: string) =>
    new SignJWT({
      sub: id.profile,
      kids: { kind: 'student', sessionId: sid, deviceId: id.library, grantId: id.activity },
      pfl: { id: id.profile, name: 'Criança' },
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('1h')
      .sign(new TextEncoder().encode('synthetic-document-proof-84-only'))
  tokenA = await jwt(SID_A)
  tokenB = await jwt(SID_B)
  cookieToken = tokenA
  server = Bun.serve({
    port: 0,
    async fetch(request) {
      const body = request.method === 'POST' ? await request.text() : null
      const next = new NextRequest(request.url, {
        method: request.method,
        headers: request.headers,
        ...(body !== null ? { body } : {}),
      })
      const gate = await proxy(next),
        url = new URL(request.url)
      trace.push({
        path: url.pathname,
        proof: request.headers.get('x-sz-session'),
        status: gate.status,
        body: body ? JSON.parse(body) : null,
      })
      if (gate.headers.get('x-middleware-next') !== '1') return gate
      backend++
      // Backend explicitamente sintético; alcançá-lo é o efeito observado.
      if (url.pathname.includes('/projetos/'))
        return NativeResponse.json({ revision: 1, sha256: 'a'.repeat(64), text: '{}', project: {} })
      if (url.pathname.endsWith('/para-fazer'))
        return NativeResponse.json({
          suggestions: [suggestion],
          hasMore: true,
          nextCursor: {
            profileId: id.profile,
            createdAt: '2026-12-04T00:00:00.000001Z',
            id: id.close,
          },
        })
      if (url.pathname === '/api/bibliotecas/duplas')
        return NativeResponse.json({ sessions: [pair], hasMore: false, nextCursor: null })
      if (url.pathname.includes('/acesso/')) return NativeResponse.json(library)
      if (url.pathname.endsWith('/entrar') || request.method === 'POST')
        return NativeResponse.json({ attempt: { id: id.attempt } })
      if (url.pathname.includes('/fichas/'))
        return NativeResponse.json({
          activityId: id.activity,
          libraryId: id.library,
          revisionId: id.revision,
          libraryAccess: library,
          withdrawn: false,
          variants: [],
          content: playerView().content,
        })
      if (url.pathname.endsWith('/tentativas')) return NativeResponse.json([])
      return NativeResponse.json({
        libraries: { items: [], hasMore: false, nextCursor: null },
        attempts: [attempt],
      })
    },
  })
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), server.url)
      const headers = new Headers(init?.headers)
      headers.set('cookie', `${ACCESS_COOKIE}=${cookieToken}`)
      headers.set('origin', server.url.origin)
      headers.set('host', server.url.host)
      return rawFetch(url, { ...init, headers })
    },
    { preconnect: rawFetch.preconnect },
  )
})
afterEach(() => {
  cleanup()
  trace.length = 0
  pushes.length = 0
  backend = 0
  cookieToken = tokenA
})
afterAll(() => {
  server?.stop(true)
  globalThis.fetch = rawFetch
  meta.remove()
  GlobalRegistrator.unregister()
})
test('84 RED: Para fazer envia prova original e cookie B não alcança backend nem cruza leitura', async () => {
  render(<ToDoList subjectKey="A" />)
  await screen.findByText('Sugestão privada')
  cookieToken = tokenB
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais sugestões' }))
  await waitFor(() => expect(trace.length).toBe(2))
  expect(backend).toBe(1)
  expect(trace.map((item) => item.proof)).toEqual([SID_A, SID_A])
  expect(trace[1]?.status).toBe(409)
  await screen.findByText(/Abra esta página novamente/)
  expect(screen.queryByText('Sugestão privada') === null).toBe(true)
})
test('84: join e start reais do componente passam a mesma prova pelo proxy, sem alterar corpo', async () => {
  const home = render(<LibrariesHome subjectKey="A" />)
  fireEvent.click(await screen.findByRole('button', { name: 'Fazer em dupla' }))
  await waitFor(() => expect(pushes.length).toBe(1))
  expect(trace.find((item) => item.path.endsWith('/entrar'))).toMatchObject({
    proof: SID_A,
    status: 200,
    body: { libraryLicenseId: id.license, operationId: expect.any(String) },
  })
  home.unmount()
  pushes.length = 0
  render(
    <ActivitySheet
      subjectKey="A"
      activityId={id.activity}
      revisionId={id.revision}
      libraryId={id.library}
    />,
  )
  fireEvent.click(await screen.findByRole('button', { name: 'Começar' }))
  await waitFor(() => expect(pushes.length).toBe(1))
  expect(trace.filter((item) => item.path.endsWith('/tentativas')).at(-1)).toMatchObject({
    proof: SID_A,
    status: 200,
    body: {
      revisionId: id.revision,
      variantId: id.variant,
      origin: { kind: 'family_library', libraryLicenseId: id.license },
      operationId: expect.any(String),
    },
  })
})
test('84: Continuar também recusa documento A com cookie B, sem segundo acesso ao backend', async () => {
  const view = render(<ContinueActivityCard subjectKey="A" />)
  await screen.findByText('Trabalho privado')
  cookieToken = tokenB
  view.rerender(<ContinueActivityCard subjectKey="B" />)
  await screen.findByText(/Sua sessão mudou/)
  expect(trace.at(-1)).toMatchObject({ proof: SID_A, status: 409 })
  expect(backend).toBe(1)
  expect(screen.queryByText('Trabalho privado') === null).toBe(true)
})

test('86: player salva e le o projeto com prova do documento; troca de estudo para antes do backend', async () => {
  const api = createActivityPlayerApi('/api/bibliotecas')
  const saved = await api.saveProject(id.attempt, id.close, 0, {}, id.variant)
  expect(saved.revision).toBe(1)
  expect(trace.at(-1)).toMatchObject({
    proof: SID_A,
    status: 200,
    body: { operationId: id.variant, expectedRevision: 0, project: {} },
  })
  expect((await api.loadProject(id.attempt, id.close)).revision).toBe(1)
  expect(backend).toBe(2)
  cookieToken = tokenB
  await expect(api.loadProject(id.attempt, id.close)).rejects.toMatchObject({ status: 409 })
  await expect(api.saveProject(id.attempt, id.close, 1, {}, id.variant)).rejects.toMatchObject({
    status: 409,
  })
  expect(trace.slice(-2).map((item) => item.proof)).toEqual([SID_A, SID_A])
  expect(backend).toBe(2)
})
