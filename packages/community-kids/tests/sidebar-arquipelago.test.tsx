import { afterAll, afterEach, beforeAll, expect, mock, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { type ReactNode, useContext } from 'react'
import type { SessionUserWithAvatar } from '../src/lib/types'

// No Bun, outros testes podem ter substituído a rota por um caminho fixo.
// Leia a rota da moldura em cada renderização e restaure o módulo ao sair.
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  usePathname: () => useContext(PathnameContext),
}))
const { AppSidebar } = await import('../src/components/kids/app-sidebar')
const { FocusModeProvider } = await import('../src/components/kids/focus-mode')
const { KidsTeacherUnreadProvider } = await import('../src/components/kids/teacher-unread-provider')

const viewerId = '11111111-1111-4111-8111-111111111111'
const user: SessionUserWithAvatar = {
  id: viewerId,
  email: '',
  firstName: 'Lia',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222', name: 'Lia' },
  avatarUrl: null,
}
const router = {
  push() {},
  replace() {},
  refresh() {},
  prefetch() {},
  back() {},
  forward() {},
} as never

const realFetch = globalThis.fetch
beforeAll(() => {
  globalThis.fetch = (async () => new Response('{}', { status: 404 })) as unknown as typeof fetch
})
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
  globalThis.fetch = realFetch
})
afterEach(cleanup)

function Moldura({ pathname, children }: { pathname: string; children: ReactNode }) {
  return (
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={pathname}>
        <KidsTeacherUnreadProvider viewerId={viewerId}>
          <FocusModeProvider viewerId={viewerId}>{children}</FocusModeProvider>
        </KidsTeacherUnreadProvider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

test('o Arquipélago do menu tem a cara dos outros itens: ladrilho na Faísca, traço no Realizador', () => {
  for (const [band, ladrilho] of [
    ['faisca', true],
    ['realizador', false],
  ] as const) {
    const view = render(
      <Moldura pathname="/arquipelago">
        <AppSidebar user={user} gamification={null} presentationBand={band} arquipelagoLiberado />
      </Moldura>,
    )
    const link = view.getByRole('link', { name: 'Arquipélago' })
    expect(link.getAttribute('href')).toBe('/arquipelago')
    expect(link.getAttribute('aria-current')).toBe('page')
    expect(link.querySelector('svg') !== null).toBe(true)
    expect(link.classList.contains('fx-menu-item')).toBe(ladrilho)
    expect(link.classList.contains('kids-marca')).toBe(!ladrilho)
    cleanup()
  }
})

test('sem a liberação o menu do computador não oferece o jogo', () => {
  const view = render(
    <Moldura pathname="/">
      <AppSidebar user={user} gamification={null} presentationBand="realizador" />
    </Moldura>,
  )
  expect(view.queryByRole('link', { name: 'Arquipélago' }) === null).toBe(true)
})
