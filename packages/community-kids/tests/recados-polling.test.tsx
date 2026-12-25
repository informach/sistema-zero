import { afterEach, expect, test } from 'bun:test'
import { act, cleanup, type RenderResult, render, waitFor } from '@testing-library/react'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { AtalhoDosRecados } from '../src/components/kids/moldura/atalhos'
import { KidsTeacherUnreadProvider } from '../src/components/kids/teacher-unread-provider'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

/** Quantos lugares (o menu do lado e o alto do celular) dizem que há `novos` recados. */
const links = (view: RenderResult, novos: number) =>
  view.queryAllByRole('link', { name: new RegExp(`^Recados ?, ${novos} novos$`) }).length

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
        <AtalhoDosRecados no="menu" pathname="/criar" />
        <AtalhoDosRecados no="topo" pathname="/criar" />
      </KidsTeacherUnreadProvider>
    </PathnameContext.Provider>,
  )
  await waitFor(() => expect(reads).toBe(1))
  await waitFor(() => expect(links(view, 3)).toBe(2))
  await act(async () => window.dispatchEvent(new Event('sz:teacher-unread')))
  expect(reads).toBe(2)
  await act(async () => window.dispatchEvent(new Event('sz:session-changed')))
  expect(links(view, 3)).toBe(0)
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
        <AtalhoDosRecados no="menu" pathname="/criar" />
        <AtalhoDosRecados no="topo" pathname="/criar" />
      </KidsTeacherUnreadProvider>
    </PathnameContext.Provider>
  )
  const view = render(chrome('perfil-a'))
  expect(reads).toBe(1)
  view.rerender(chrome('perfil-b'))
  await waitFor(() => expect(links(view, 2)).toBe(2))
  await act(async () => first.resolve(Response.json({ count: 7 })))
  expect(reads).toBe(2)
  expect(links(view, 7)).toBe(0)
  expect(links(view, 2)).toBe(2)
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
        <AtalhoDosRecados no="topo" pathname="/criar" />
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
  expect(links(view, 2)).toBe(1)
})
