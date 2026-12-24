import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'

// O "Tentar de novo" relê a página pelo roteador: o registro de módulos do Bun é um só, então
// este arquivo também troca o `next/navigation`.
let refreshes = 0
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({
    back() {},
    forward() {},
    push() {},
    replace() {},
    prefetch() {},
    refresh: () => {
      refreshes += 1
    },
  }),
}))
const { PedidosDoMural, quandoPediu } = await import(
  '../src/components/familia/crianca/pedido-mural'
)

// Os pedidos do Mural na Semana da criança e o diálogo da prancha PedidoMural (Mesa da família,
// lote 3): ver o pedido, aprovar ou dizer "Agora não", com o recado curto opcional nos dois.

const originalFetch = globalThis.fetch
const id = '11111111-1111-4111-8111-111111111111'
const pedidoId = '22222222-2222-4222-8222-222222222222'
const CAPA = 'data:image/png;base64,iVBORw0KGgo='
const crianca = { id, name: 'Theo', band: null, photoUrl: null }
type Chamada = { url: string; method: string; body: unknown }
function install(handler: (chamada: Chamada) => Promise<Response>) {
  const chamadas: Chamada[] = []
  globalThis.fetch = Object.assign(
    (input: RequestInfo | URL, init?: RequestInit) => {
      const chamada = {
        url: String(input),
        method: init?.method ?? 'GET',
        body: init?.body ? JSON.parse(String(init.body)) : null,
      }
      chamadas.push(chamada)
      return handler(chamada)
    },
    { preconnect: originalFetch.preconnect },
  )
  return chamadas
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
function lista(apelidoPublico?: string | null) {
  return {
    state: 'ok' as const,
    value: {
      profileId: id,
      ...(apelidoPublico !== undefined ? { apelidoPublico } : {}),
      pedidos: [
        {
          id: pedidoId,
          titulo: 'Gato na praia',
          descricao: null,
          capa: CAPA,
          criadoEm: '2026-12-11T15:00:00.000Z',
        },
      ],
    },
  }
}

test('quando pediu: o dia e a hora de São Paulo', () => {
  const now = new Date('2026-12-11T20:00:00.000Z')
  expect(quandoPediu('2026-12-11T15:00:00.000Z', now)).toBe('hoje, 12h00')
  expect(quandoPediu('2026-12-10T15:00:00.000Z', now)).toBe('ontem, 12h00')
})

test('o pedido abre o diálogo; aprovar sem recado vai sem o campo e tira da lista', async () => {
  const chamadas = install(async () => Response.json({ id: pedidoId, estado: 'aprovado' }))
  render(<PedidosDoMural crianca={crianca} pedidos={lista('Gato Veloz')} />)
  expect(screen.getByText('Gato na praia', { selector: 'b' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Ver o pedido Gato na praia' }))
  const dialog = screen.getByRole('dialog', {
    name: 'Theo quer mostrar um jogo no Mural dos Criadores',
  })
  expect(within(dialog).getByText('Gato Veloz', { exact: false })).toBeTruthy()
  expect(dialog.textContent).toContain('Confiram juntos se o jogo e a capa')
  // Não há como jogar antes de publicar: o botão da prancha fica de fora.
  expect(within(dialog).queryByRole('button', { name: /Jogar/ }) === null).toBe(true)
  fireEvent.click(within(dialog).getByRole('button', { name: 'Aprovar' }))
  await waitFor(() => expect(screen.queryByRole('status') !== null).toBe(true))
  expect(screen.getByRole('status').textContent).toContain('aprovado')
  expect(screen.queryByRole('dialog') === null).toBe(true)
  expect(chamadas).toEqual([
    {
      url: `/api/familia/children/${id}/mural-pedidos/${pedidoId}/decisao`,
      method: 'POST',
      body: { decisao: 'aprovar' },
    },
  ])
})

test('sem o apelido do Mural, a linha do apelido some', () => {
  install(async () => Response.json({}))
  render(<PedidosDoMural crianca={crianca} pedidos={lista(null)} abrir={pedidoId} />)
  const dialog = screen.getByRole('dialog')
  expect(dialog.textContent).toContain('O jogo vai para o Mural.')
  expect(dialog.textContent?.includes('O apelido')).toBe(false)
})

test('"Agora não" manda o recado, e a criança vê o recado escrito', async () => {
  const chamadas = install(async () => Response.json({ id: pedidoId, estado: 'recusado' }))
  render(<PedidosDoMural crianca={crianca} pedidos={lista()} abrir={pedidoId} />)
  const dialog = screen.getByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText('Recado para Theo (opcional)'), {
    target: { value: 'Vamos tirar o seu nome do título antes.' },
  })
  expect(dialog.textContent).toContain('Vamos tirar o seu nome do título antes.')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Agora não' }))
  await waitFor(() => expect(screen.queryByRole('status') !== null).toBe(true))
  expect(chamadas[0]?.body).toEqual({
    decisao: 'recusar',
    recado: 'Vamos tirar o seu nome do título antes.',
  })
})

test('aprovar com recado manda o recado junto', async () => {
  const chamadas = install(async () => Response.json({ id: pedidoId, estado: 'aprovado' }))
  render(<PedidosDoMural crianca={crianca} pedidos={lista()} abrir={pedidoId} />)
  fireEvent.change(screen.getByLabelText('Recado para Theo (opcional)'), {
    target: { value: 'Adorei!' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
  await waitFor(() => expect(chamadas.length).toBe(1))
  expect(chamadas[0]?.body).toEqual({ decisao: 'aprovar', recado: 'Adorei!' })
})

test('a decisão que não confirmou fica no diálogo com o aviso', async () => {
  install(async () =>
    Response.json(
      { error: { message: 'Este pedido não está mais esperando. Abra a página de novo.' } },
      { status: 404 },
    ),
  )
  render(<PedidosDoMural crianca={crianca} pedidos={lista()} abrir={pedidoId} />)
  fireEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
  expect((await screen.findByRole('alert')).textContent).toContain('não está mais esperando')
  expect(screen.getByRole('dialog')).toBeTruthy()
})

test('sem pedido o cartão não aparece; a leitura que falhou diz que não deu para ler', () => {
  const vazio = render(
    <PedidosDoMural
      crianca={crianca}
      pedidos={{ state: 'ok', value: { profileId: id, pedidos: [] } }}
    />,
  )
  expect(vazio.container.innerHTML).toBe('')
  cleanup()
  render(<PedidosDoMural crianca={crianca} pedidos={{ state: 'falhou' }} />)
  expect(screen.getByText('Não deu para ler agora')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(refreshes).toBe(1)
})

test('um aviso automático na Semana informa sem pedir uma segunda aprovação', () => {
  const base = lista()
  render(
    <PedidosDoMural
      crianca={crianca}
      pedidos={{
        ...base,
        value: {
          ...base.value,
          pedidos: [],
          avisos: [
            { titulo: 'Jogo de teste', playId: pedidoId, publicadoEm: '2026-12-11T15:00:00.000Z' },
          ],
        },
      }}
    />,
  )
  expect(screen.getByText(/Publicações automáticas de Theo/)).toBeTruthy()
  expect(screen.getByText(/Jogo de teste/)).toBeTruthy()
  expect(screen.queryByText('Precisa de você')).toBeNull()
  expect(screen.queryByRole('button', { name: /Aprovar|Ver o pedido/ })).toBeNull()
})
