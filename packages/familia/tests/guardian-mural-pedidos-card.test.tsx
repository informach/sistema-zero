import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { GuardianMuralPedidosCard } from '../src/app/(app)/minha-familia/_components/guardian-mural-pedidos-card'

// Mural do Explorador (11/12/2026): o responsável vê os pedidos que esperam, com a capa e o nome, e
// aprova ou recusa (com recado curto opcional).

const originalFetch = globalThis.fetch
const crianca = '11111111-1111-4111-8111-111111111111'
const pedidoId = '22222222-2222-4222-8222-222222222222'
const CAPA = 'data:image/png;base64,iVBORw0KGgo='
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
const lista = {
  profileId: crianca,
  pedidos: [
    {
      id: pedidoId,
      titulo: 'Gato na praia',
      descricao: null,
      capa: CAPA,
      criadoEm: '2026-12-11T15:00:00.000Z',
    },
  ],
}

test('mostra o pedido com o nome e os combinados; aprovar tira da lista e avisa', async () => {
  const chamadas = install(async (chamada) =>
    chamada.method === 'POST'
      ? Response.json({ id: pedidoId, estado: 'aprovado' })
      : Response.json(lista),
  )
  render(<GuardianMuralPedidosCard profileId={crianca} />)
  expect(await screen.findByText('Gato na praia')).toBeTruthy()
  expect(screen.getByText(/sem o seu nome completo; sem foto de pessoas/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
  await waitFor(() => expect(screen.queryByRole('status') !== null).toBe(true))
  expect(screen.getByRole('status').textContent).toContain('aprovado')
  expect(screen.queryByText('Gato na praia') === null).toBe(true)
  expect(chamadas.map((item) => [item.method, item.url, item.body])).toEqual([
    ['GET', `/api/familia/children/${crianca}/mural-pedidos`, null],
    [
      'POST',
      `/api/familia/children/${crianca}/mural-pedidos/${pedidoId}/decisao`,
      { decisao: 'aprovar' },
    ],
  ])
})

test('recusar pede o recado opcional e o manda junto', async () => {
  const chamadas = install(async (chamada) =>
    chamada.method === 'POST'
      ? Response.json({ id: pedidoId, estado: 'recusado' })
      : Response.json(lista),
  )
  render(<GuardianMuralPedidosCard profileId={crianca} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Recusar' }))
  fireEvent.change(screen.getByLabelText('Recado para a criança (opcional)'), {
    target: { value: 'Vamos tirar o seu nome do título antes.' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Recusar' }))
  await waitFor(() => expect(screen.queryByRole('status') !== null).toBe(true))
  expect(chamadas[1]?.body).toEqual({
    decisao: 'recusar',
    recado: 'Vamos tirar o seu nome do título antes.',
  })
})

test('a decisão que não confirmou fica na tela com o aviso', async () => {
  install(async (chamada) =>
    chamada.method === 'POST'
      ? Response.json(
          { error: { message: 'Este pedido não está mais esperando. Abra a página de novo.' } },
          { status: 404 },
        )
      : Response.json(lista),
  )
  render(<GuardianMuralPedidosCard profileId={crianca} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Aprovar' }))
  expect((await screen.findByRole('alert')).textContent).toContain('não está mais esperando')
  expect(screen.getByText('Gato na praia')).toBeTruthy()
})

test('sem pedidos ou sem a guarda para decidir, o cartão não aparece; fora do ar, avisa', async () => {
  install(async () => Response.json({ profileId: crianca, pedidos: [] }))
  const vazio = render(<GuardianMuralPedidosCard profileId={crianca} />)
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(vazio.container.innerHTML).toBe('')
  cleanup()
  install(async () => new Response(null, { status: 404 }))
  const semGuarda = render(<GuardianMuralPedidosCard profileId={crianca} />)
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(semGuarda.container.innerHTML).toBe('')
  cleanup()
  install(async () => new Response(null, { status: 503 }))
  render(<GuardianMuralPedidosCard profileId={crianca} />)
  expect(await screen.findByText(/Não foi possível mostrar os pedidos agora/)).toBeTruthy()
})
