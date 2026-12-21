import { afterEach, expect, test } from 'bun:test'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { RecadosBell } from '../src/components/kids/recados-bell'
import { KidsTeacherUnreadProvider } from '../src/components/kids/teacher-unread-provider'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

test('as duas apresentações dos recados compartilham uma consulta', async () => {
  let reads = 0
  globalThis.fetch = Object.assign(
    async () => {
      reads++
      return Response.json({ count: 3 })
    },
    { preconnect() {} },
  )
  const view = render(
    <PathnameContext.Provider value="/criar">
      <KidsTeacherUnreadProvider viewerId="perfil-a">
        <RecadosBell variant="pill" />
        <RecadosBell />
      </KidsTeacherUnreadProvider>
    </PathnameContext.Provider>,
  )
  await waitFor(() => expect(reads).toBe(1))
  await waitFor(() =>
    expect(view.queryByRole('link', { name: '3 recados novos da equipe' }) !== null).toBe(true),
  )
  expect(view.queryByRole('link', { name: /^Recados da equipe\s*,\s*3 novos$/ }) !== null).toBe(
    true,
  )
  await act(async () => window.dispatchEvent(new Event('sz:teacher-unread')))
  expect(reads).toBe(2)
  await act(async () => window.dispatchEvent(new Event('sz:session-changed')))
  expect(view.queryByRole('link', { name: '3 recados novos da equipe' }) === null).toBe(true)
  await act(async () => window.dispatchEvent(new Event('sz:teacher-unread')))
  expect(reads).toBe(2)
})

test('a resposta tardia do perfil anterior não altera os dois selos do perfil atual', async () => {
  const first = Promise.withResolvers<Response>()
  let reads = 0
  globalThis.fetch = Object.assign(
    async () => {
      reads++
      return reads === 1 ? first.promise : Response.json({ count: 2 })
    },
    { preconnect() {} },
  )
  const chrome = (viewerId: string) => (
    <PathnameContext.Provider value="/criar">
      <KidsTeacherUnreadProvider viewerId={viewerId}>
        <RecadosBell variant="pill" />
        <RecadosBell />
      </KidsTeacherUnreadProvider>
    </PathnameContext.Provider>
  )
  const view = render(chrome('perfil-a'))
  expect(reads).toBe(1)
  view.rerender(chrome('perfil-b'))
  await waitFor(() =>
    expect(view.queryByRole('link', { name: '2 recados novos da equipe' }) !== null).toBe(true),
  )
  await act(async () => first.resolve(Response.json({ count: 7 })))
  expect(reads).toBe(2)
  expect(view.queryByRole('link', { name: '7 recados novos da equipe' }) === null).toBe(true)
  expect(view.queryByRole('link', { name: '2 recados novos da equipe' }) !== null).toBe(true)
})

test('foco e visibilidade compartilham a leitura em andamento, mas ler um recado força nova consulta', async () => {
  const first = Promise.withResolvers<Response>()
  let reads = 0
  let signal: AbortSignal | null | undefined
  globalThis.fetch = Object.assign(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (++reads === 1) {
        signal = init?.signal
        return first.promise
      }
      return Response.json({ count: 2 })
    },
    { preconnect: originalFetch.preconnect },
  )
  const view = render(
    <PathnameContext.Provider value="/criar">
      <KidsTeacherUnreadProvider viewerId="perfil-a">
        <RecadosBell />
      </KidsTeacherUnreadProvider>
    </PathnameContext.Provider>,
  )
  await act(async () => {
    window.dispatchEvent(new Event('focus'))
    document.dispatchEvent(new Event('visibilitychange'))
  })
  expect(reads).toBe(1)
  await act(async () => window.dispatchEvent(new Event('sz:teacher-unread')))
  expect(reads).toBe(2)
  expect(signal?.aborted).toBe(true)
  await act(async () => first.resolve(Response.json({ count: 7 })))
  expect(view.queryByRole('link', { name: '2 recados novos da equipe' }) !== null).toBe(true)
})
