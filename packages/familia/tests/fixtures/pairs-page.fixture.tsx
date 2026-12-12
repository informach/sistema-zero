import { afterEach, expect, mock, test } from 'bun:test'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Página/guard SSR reais; sessão e diretório controlados, sem prova Auth/guarda.
const own: SessionUser = {
  id: '87000000-0000-4000-8000-000000000001',
  regularSessionId: '87000000-0000-4000-8000-000000000002',
  email: 'synthetic@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
}
let session: SessionUser | null = own
let reads = 0,
  unavailable = false
mock.module('server-only', () => ({}))
mock.module('next/navigation', () => ({
  usePathname: () => '/minha-familia/duplas',
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`)
  },
}))
mock.module('@/server/session', () => ({ getSession: async () => session }))
mock.module('@/server/parent-learner-directory', () => ({
  readParentLearnerDirectory: async () => {
    reads++
    if (unavailable) throw new Error('Diretório fora')
    return {
      kind: 'ok',
      value: [
        {
          kind: 'legacy_profile',
          profile: { id: '87000000-0000-4000-8000-000000000004', name: 'Lua' },
        },
        {
          kind: 'legacy_profile',
          profile: { id: '87000000-0000-4000-8000-000000000005', name: 'Teo' },
        },
      ],
    }
  },
}))
mock.module('../../src/app/(app)/minha-familia/_components/parent-shell', () => ({
  ParentShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}))
const { default: Page } = await import('../../src/app/(app)/minha-familia/duplas/page')
afterEach(() => {
  session = own
  reads = 0
  unavailable = false
})
test('87 SSR: sessão própria renderiza cliente sem transformar leitura indisponível em ausência', async () => {
  const html = renderToStaticMarkup(await Page())
  expect(html.includes('Nova dupla')).toBe(true)
  expect(html.includes('Lua')).toBe(true)
  expect(html.includes(own.regularSessionId ?? 'missing')).toBe(false)
  expect(reads).toBe(1)
  unavailable = true
  const error = renderToStaticMarkup(await Page())
  expect(error.includes('role="alert"')).toBe(true)
  expect(error.includes('Nova dupla')).toBe(false)
})
test('87 SSR: suporte preserva a recusa da página; a consulta readonly é da borda própria', async () => {
  session = { ...own, act: { sub: '87000000-0000-4000-8000-000000000009', mode: 'readonly' } }
  const result = await Page().then(
    () => null,
    (error: unknown) => error,
  )
  expect(result instanceof Error && result.message === 'redirect:/login').toBe(true)
  expect(reads).toBe(0)
})
