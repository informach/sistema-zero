import { afterEach, expect, test } from 'bun:test'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { ArquitetoAulaConcluida } from '../src/components/kids/arquiteto/arquiteto-aula'
import { ComRota } from './support/rota'

const originalFetch = globalThis.fetch
const fetchDouble = (reply: () => Promise<Response>): typeof fetch =>
  Object.assign(reply, { preconnect() {} })
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
const props = {
  aula: 'Duas soluções',
  curso: 'Meu jogo',
  ganhos: null,
  mostrarDias: false,
  mostrarLiga: true,
  feitos: [],
  publicacaoPendente: false,
  proximaHref: null,
  cursoHref: '/cursos/meu-jogo',
  onFechar() {},
}

test('Escape fecha a celebração pelo comando real do componente', () => {
  globalThis.fetch = fetchDouble(async () => Response.json({ league: null }))
  let closed = 0
  render(
    <ArquitetoAulaConcluida
      {...props}
      mostrarLiga={false}
      onFechar={() => {
        closed++
      }}
    />,
    { wrapper: ComRota },
  )
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(closed).toBe(1)
})

test('esconder o ranking retira também a posição já recebida na celebração', async () => {
  globalThis.fetch = fetchDouble(async () =>
    Response.json({ league: { tier: 'ouro', position: 4 } }),
  )
  const ui = render(<ArquitetoAulaConcluida {...props} />, { wrapper: ComRota })
  await ui.findByText('na liga')
  ui.rerender(<ArquitetoAulaConcluida {...props} mostrarLiga={false} />)
  expect(ui.queryByText('na liga') === null).toBe(true)
})

test('trocar de sessão retira a posição e invalida uma resposta ainda em trânsito', async () => {
  let respond: (value: Response) => void = () => {}
  globalThis.fetch = fetchDouble(
    () =>
      new Promise<Response>((resolve) => {
        respond = resolve
      }),
  )
  const ui = render(<ArquitetoAulaConcluida {...props} />, { wrapper: ComRota })
  await act(async () => {
    window.dispatchEvent(new Event('sz:session-changed'))
    respond(Response.json({ league: { tier: 'ouro', position: 4 } }))
  })
  expect(ui.queryByText('na liga') === null).toBe(true)
})
