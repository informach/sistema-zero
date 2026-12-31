import { afterEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PedidosKids } from '../src/components/familia/home/acesso-kids'
import { ContaComKids } from '../src/components/familia/home/conta-com-kids'

const original = globalThis.fetch
const viewer = crypto.randomUUID()
const item = {
  id: crypto.randomUUID(),
  familyId: crypto.randomUUID(),
  profileId: crypto.randomUUID(),
  name: 'Lua',
  topic: 'molda',
  createdAt: new Date().toISOString(),
}
const inbox = (id: string | null, compact = false) => (
  <AppRouterContext.Provider value={{} as never}>
    <ContaComKids viewer={id}>
      <PedidosKids inbox compact={compact} />
    </ContaComKids>
  </AppRouterContext.Provider>
)
function install(handler: (options?: RequestInit) => Promise<Response>) {
  globalThis.fetch = Object.assign(
    mock((_input: RequestInfo | URL, options?: RequestInit) =>
      String(_input).endsWith('/ajuda-kids')
        ? handler(options)
        : Promise.resolve(Response.json({}, { status: 503 })),
    ),
    { preconnect: original.preconnect },
  )
}
afterEach(() => {
  globalThis.fetch = original
})

test('Pedidos do Kids só lê uma vez enquanto o navegador volta à aba e esquece a conta anterior', async () => {
  let reads = 0
  const pending = Promise.withResolvers<Response>()
  install(async () => {
    reads++
    return pending.promise
  })
  const view = render(inbox(null, true))
  expect(reads).toBe(0)
  view.rerender(inbox(viewer, true))
  fireEvent(document, new Event('visibilitychange'))
  fireEvent(document, new Event('visibilitychange'))
  expect(reads).toBe(1)
  await act(async () => pending.resolve(Response.json({ viewer, items: [item] })))
  expect(await screen.findByText('Lua quer usar o Molda')).toBeTruthy()
  view.rerender(inbox(null, true))
  expect(screen.queryByText('Lua quer usar o Molda')).toBeNull()
})
test('a decisão usa o retorno da própria conta sem repetir a leitura', async () => {
  let reads = 0
  const posts: unknown[] = []
  install(async (options) => {
    if (options?.method === 'POST') {
      posts.push([
        new Headers(options.headers).get('x-sz-viewer'),
        JSON.parse(String(options.body)),
      ])
      return Response.json({ viewer, items: [] })
    }
    reads++
    return Response.json({ viewer, items: [item] })
  })
  render(inbox(viewer))
  fireEvent.click(await screen.findByRole('button', { name: 'Agora não' }))
  expect(await screen.findByText(/Pedido encerrado/)).toBeTruthy()
  expect(screen.queryByText('Lua quer usar o Molda')).toBeNull()
  expect(posts).toEqual([[viewer, { id: item.id, decision: 'later' }]])
  expect(reads).toBe(1)
})

test('a aba volta a atualizar após a leitura e reconcilia uma decisão com resposta de outra sessão', async () => {
  let reads = 0
  install(async (options) => {
    if (options?.method === 'POST') return Response.json({ viewer: crypto.randomUUID(), items: [] })
    reads++
    return Response.json({ viewer, items: [{ ...item, name: 'Lua ' + reads }] })
  })
  render(inbox(viewer))
  expect(await screen.findByText('Lua 1 quer usar o Molda')).toBeTruthy()
  fireEvent(document, new Event('visibilitychange'))
  expect(await screen.findByText('Lua 2 quer usar o Molda')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Agora não' }))
  expect(await screen.findByText(/Não consegui confirmar/)).toBeTruthy()
  expect(await screen.findByText('Lua 3 quer usar o Molda')).toBeTruthy()
  expect(reads).toBe(3)
})
