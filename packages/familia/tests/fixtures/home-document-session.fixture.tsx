import { afterEach, expect, mock, test } from 'bun:test'
import {
  documentMatchesParentSession,
  parentSessionOf,
} from '@sistemazero/member-shell/lib/parent-session'
import {
  resetPageSessionIdForTests,
  sessionFetch,
} from '@sistemazero/member-shell/lib/session-fetch'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { render, screen, waitFor } from '@testing-library/react'
import { type ReactNode, Suspense, useEffect, useState } from 'react'

// Processo isolado: somente as leituras remotas e os invólucros visuais do layout são substituídos.
// O layout, a régua parental, o cartão e o transporte documental são os de produção.
mock.module('server-only', () => ({}))
// O layout consulta a disponibilidade da narração. A sessão aqui é simulada e
// a prova do vínculo parental não precisa de credenciais externas.
mock.module('@sistemazero/member-shell/lib/env', () => ({
  getEnv: () => ({ ELEVENLABS_API_KEY: undefined }),
}))
const passthrough = ({ children }: { children: ReactNode }) => children
mock.module('@/components/community/community-frame', () => ({ CommunityFrame: passthrough }))
mock.module('@/components/community/gamification-provider', () => ({
  AdultGamificationProvider: passthrough,
}))
mock.module('@/components/familia/band-names-provider', () => ({ BandNamesProvider: passthrough }))
mock.module('@sistemazero/member-shell/components/creator/pinta-account-session', () => ({
  PintaAccountSession: passthrough,
}))
mock.module('@/components/familia/parents/family-lock-listener', () => ({
  FamilyLockListener: () => null,
}))
mock.module('@/server/members', () => ({ getAvatarReadonly: async () => null }))
// O layout pergunta se a família tem criança e quais são (o bloco Crianças, Mesa da família).
mock.module('@/server/family-children', () => ({
  familyHasChildren: async () => true,
  readFrameChildren: async () => ({ temCrianca: true, criancas: [] }),
}))
mock.module('@/server/public-identity', () => ({ readPublicIdentityReadonly: async () => null }))
mock.module('@/server/shell-context', () => ({
  shell: {
    members: { getGamificationReadonly: async () => null, ageBandsReadonly: async () => null },
    gateway: { gatewayFetchReadonly: async () => null },
  },
}))
const session: SessionUser = {
  id: '22222222-2222-4222-8222-222222222222',
  regularSessionId: '33333333-3333-4333-8333-333333333333',
  email: 'qa@example.invalid',
  firstName: 'Bia',
  lastName: 'Silva',
  status: 'active',
  role: 'student',
}
let currentSession = session
mock.module('@/server/session', () => ({ getSession: async () => currentSession }))
const AppLayout = (await import('../../src/app/(app)/layout')).default
// O DOM de teste não executa Server Components assíncronos como o Next.
// Resolva a moldura real antes de montar os componentes de navegador.
async function renderLayout(children: ReactNode) {
  const layout = await AppLayout({ children })
  const frame = layout.props.children
  if (layout.type !== Suspense || typeof frame.type !== 'function')
    throw new Error('Moldura do layout inesperada')
  render(await frame.type(frame.props))
}

const profile = { id: '44444444-4444-4444-8444-444444444444', name: 'Lua', photoUrl: null }

/**
 * O Início agora lê a semana da criança no servidor (Mesa da família, lote 2). As leituras que
 * continuam no navegador (Minha família, a página da criança) usam o mesmo `sessionFetch`: este
 * leitor mínimo prova que a sessão do layout chega a elas.
 */
function ChildTimeReader({ id }: { id: string }) {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    void Promise.all([
      sessionFetch(`/api/familia/children/${id}/usage`).then((r) => r.json()),
      sessionFetch(`/api/familia/children/${id}/controls`).then((r) => r.json()),
    ]).then(([usage, controls]) => {
      if (!alive) return
      const minutes = Math.round(usage.usage.todaySeconds / 60)
      setText(`${minutes} min de ${controls.controls.dailyLimitMinutes} min`)
    })
    return () => {
      alive = false
    }
  }, [id])
  return text ? <p>{text}</p> : null
}
const originalFetch = globalThis.fetch
const previousHref = window.location.href
const happy = (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM

afterEach(() => {
  currentSession = session
  globalThis.fetch = originalFetch
  happy.setURL(previousHref)
  resetPageSessionIdForTests()
})

test('a sessão do layout chega às leituras da página inicial e não acompanha a troca do cookie', async () => {
  happy.setURL('https://familia.example.invalid/')
  resetPageSessionIdForTests()
  let authenticatedParent = parentSessionOf(session)!
  const statuses: number[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(new URL(String(input), window.location.href), init)
      if (!/\/(usage|controls)$/.test(new URL(request.url).pathname))
        return new Response(null, { status: 503 })
      if (!documentMatchesParentSession(request, authenticatedParent)) {
        statuses.push(409)
        return Response.json({ error: { code: 'SESSION_CHANGED' } }, { status: 409 })
      }
      statuses.push(200)
      return request.url.endsWith('/controls')
        ? Response.json({ controls: { dailyLimitMinutes: 30 } })
        : Response.json({
            usage: { todaySeconds: 1500, weekSeconds: 1500, activeDays: 1, days: [] },
          })
    },
    { preconnect: originalFetch.preconnect },
  )
  await renderLayout(<ChildTimeReader id={profile.id} />)
  await waitFor(() => expect(screen.queryByText('25 min de 30 min') !== null).toBe(true))
  expect(statuses).toEqual([200, 200])
  expect(document.querySelectorAll('meta[name="sz-session"]').length).toBe(1)
  authenticatedParent = {
    ...authenticatedParent,
    sessionId: '55555555-5555-4555-8555-555555555555',
  }
  const response = await sessionFetch(`/api/familia/children/${profile.id}/usage`)
  expect(response.status).toBe(409)
  expect((await response.json()).error.code).toBe('SESSION_CHANGED')
})

test('uma sessão sem sid verificado não recebe a prova parental', async () => {
  currentSession = { ...session, regularSessionId: undefined }
  await renderLayout(<p>Início</p>)
  expect(screen.getByText('Início')).toBeTruthy()
  expect(document.querySelectorAll('meta[name="sz-session"]').length).toBe(0)
})

test('o suporte não recebe a prova da sessão própria do responsável', async () => {
  currentSession = {
    ...session,
    act: { sub: session.id, email: 'equipe@example.invalid', name: 'Equipe', mode: 'readonly' },
  }
  await renderLayout(<p>Início</p>)
  expect(screen.getByText('Início')).toBeTruthy()
  expect(document.querySelectorAll('meta[name="sz-session"]').length).toBe(0)
})
