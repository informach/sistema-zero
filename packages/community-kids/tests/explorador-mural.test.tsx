import { afterEach, expect, test } from 'bun:test'
import type { PedidoMural } from '@sistemazero/core/mural/pedidos'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { MuralMostrarExplorador } from '../src/components/kids/explorador/mural-mostrar'
import { ComunidadeFaixaContext, ShowcaseCard } from '../src/components/kids/kids-space-detail'
import { EspacoFechamentoDaFaixa } from '../src/components/kids/kids-space-sections'
import { criacoesDoIndice } from '../src/lib/mural-criacoes'
import type { HubThreadView } from '../src/lib/types'

// Mural do Explorador (proposta visual de 11/12/2026, pranchas P9 e P10): os cartões grandes com a
// capa, o nome, quem fez e o coração; o "Mostrar uma criação" com os três combinados e o pedido ao
// adulto; e o estado de cada pedido ("Esperando um adulto", "Aprovado pela família e enviado ao Mural", "Não foi
// desta vez").

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const CAPA = 'data:image/png;base64,iVBORw0KGgo='
const pedido = (estado: PedidoMural['estado'], extra: Partial<PedidoMural> = {}): PedidoMural => ({
  id: `00000000-0000-4000-8000-00000000000${['pendente', 'aprovado', 'recusado', 'publicado'].indexOf(estado)}`,
  projetoId: `jogo-${estado}`,
  titulo: `Jogo ${estado}`,
  capa: null,
  estado,
  recado: null,
  criadoEm: '2026-12-11T15:00:00.000Z',
  decididoEm: estado === 'pendente' ? null : '2026-12-11T16:00:00.000Z',
  ...extra,
})
const criacoes = [
  { projetoId: 'gato-na-praia', titulo: 'Gato na praia', capa: CAPA, atualizadoEm: '2026-12-11' },
]

test('o pedido só sai com os três combinados marcados e leva só o projeto', async () => {
  const pedidos: unknown[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    pedidos.push({ url: String(input), body: JSON.parse(String(init?.body)) })
    return Response.json({
      pedido: pedido('pendente', { projetoId: 'gato-na-praia', titulo: 'Gato na praia' }),
    })
  }) as typeof fetch
  const view = render(<MuralMostrarExplorador criacoes={criacoes} pedidosIniciais={[]} />)
  fireEvent.click(view.getByRole('button', { name: /Mostrar uma criação/ }))
  fireEvent.click(view.getByRole('button', { name: 'Gato na praia' }))
  expect(view.getByText('Antes de mostrar, confira com um adulto:')).toBeTruthy()
  const pedir = view.getByRole('button', { name: /Pedir para um adulto/ }) as HTMLButtonElement
  expect(pedir.disabled).toBe(true)
  const caixas = view.getAllByRole('checkbox')
  expect(caixas).toHaveLength(3)
  fireEvent.click(caixas[0]!)
  fireEvent.click(caixas[1]!)
  expect(pedir.disabled).toBe(true)
  fireEvent.click(caixas[2]!)
  expect(pedir.disabled).toBe(false)
  fireEvent.click(pedir)
  await waitFor(() => expect(view.queryByRole('status') !== null).toBe(true))
  expect(pedidos).toEqual([
    { url: '/api/mural/pedidos', body: { projetoId: 'gato-na-praia', combinados: true } },
  ])
  expect(view.getByRole('status').textContent).toContain('Pedido enviado!')
  expect(view.getByText('Esperando um adulto')).toBeTruthy()
})

test('sem jogo guardado, o convite para abrir o Estúdio', () => {
  const view = render(<MuralMostrarExplorador criacoes={[]} pedidosIniciais={[]} />)
  fireEvent.click(view.getByRole('button', { name: /Mostrar uma criação/ }))
  expect(view.getByText(/ainda não tem um jogo guardado/)).toBeTruthy()
  expect(view.getByRole('link', { name: /Abrir o Estúdio/ }).getAttribute('href')).toBe('/estudio')
})

test('cada estado do pedido com a frase dele; o aprovado leva ao Estúdio; a recusa traz o recado', () => {
  const view = render(
    <MuralMostrarExplorador
      criacoes={criacoes}
      pedidosIniciais={[
        pedido('pendente'),
        pedido('aprovado'),
        pedido('publicado'),
        pedido('recusado', { recado: 'Tire o seu nome do título.' }),
      ]}
    />,
  )
  expect(view.getByText('Esperando um adulto')).toBeTruthy()
  expect(view.getByText('Aprovado! Falta colocar no Mural')).toBeTruthy()
  expect(view.getByText('Aprovado pela família e enviado ao Mural')).toBeTruthy()
  expect(view.getByText('Não foi desta vez')).toBeTruthy()
  expect(view.getByText('Tire o seu nome do título.')).toBeTruthy()
  expect(view.getByRole('link', { name: /Colocar no Mural/ }).getAttribute('href')).toBe(
    '/estudio?projeto=jogo-aprovado',
  )
})

test('o recado do adulto aparece também no aprovado e no publicado; sem recado, nada a mais', () => {
  const view = render(
    <MuralMostrarExplorador
      criacoes={criacoes}
      pedidosIniciais={[
        pedido('aprovado', { recado: 'Adorei o farol!' }),
        pedido('publicado', { recado: 'Que jogo bonito.' }),
      ]}
    />,
  )
  expect(view.getByText('Recado de um adulto da sua família: “Adorei o farol!”')).toBeTruthy()
  expect(view.getByText('Recado de um adulto da sua família: “Que jogo bonito.”')).toBeTruthy()
  cleanup()
  const semRecado = render(
    <MuralMostrarExplorador
      criacoes={criacoes}
      pedidosIniciais={[pedido('aprovado'), pedido('publicado')]}
    />,
  )
  expect(semRecado.queryByText(/Recado de um adulto/) === null).toBe(true)
})

test('a recusa sem recado mostra a frase padrão; a leitura que falhou avisa', () => {
  const recusado = render(
    <MuralMostrarExplorador criacoes={criacoes} pedidosIniciais={[pedido('recusado')]} />,
  )
  expect(recusado.getByText(/preferiu não mostrar desta vez/)).toBeTruthy()
  cleanup()
  const falhou = render(<MuralMostrarExplorador criacoes={criacoes} pedidosIniciais={null} />)
  expect(falhou.getByText(/Não deu para ver os seus pedidos agora/)).toBeTruthy()
})

const post = {
  id: 't1',
  version: 1,
  channelId: 'mural',
  authorId: null,
  title: 'O peixe que pula',
  slug: 'o-peixe-que-pula',
  body: 'Uma descrição comprida do jogo.',
  isPinned: false,
  isLocked: false,
  status: 'published',
  pending: false,
  commentCount: 2,
  isShowcase: true,
  authorDisplayName: 'Ana',
  coverImageUrl: null,
  playId: null,
  playsCount: 0,
  reactions: [
    { emoji: '❤️', count: 9, reactedByMe: false },
    { emoji: '🔥', count: 3, reactedByMe: true },
  ],
} as unknown as HubThreadView

test('no Explorador o cartão é grande: nome, quem fez e o coração, sem o texto longo', () => {
  const view = render(
    <ComunidadeFaixaContext.Provider value="explorador">
      <ShowcaseCard thread={post} viewerId="v" onOpen={() => {}} />
    </ComunidadeFaixaContext.Provider>,
  )
  expect(view.getByText('O peixe que pula')).toBeTruthy()
  expect(view.getByText('Ana')).toBeTruthy()
  expect(view.getByText('Reações:').parentElement?.textContent).toContain('12')
  expect(view.queryByText('Uma descrição comprida do jogo.') === null).toBe(true)
  cleanup()
  // Nas outras faixas o cartão segue como era.
  const comum = render(
    <ComunidadeFaixaContext.Provider value="faisca">
      <ShowcaseCard thread={post} viewerId="v" onOpen={() => {}} />
    </ComunidadeFaixaContext.Provider>,
  )
  expect(comum.getByText('Uma descrição comprida do jogo.')).toBeTruthy()
})

test('o fechamento do Explorador aponta para o pedido, sem o "Publicar um jogo"', () => {
  const view = render(
    <EspacoFechamentoDaFaixa faixa="explorador" wall canPublish canInteract pedidoAoAdulto />,
  )
  expect(view.getByText(/peça para um adulto/)).toBeTruthy()
  expect(view.queryByRole('link', { name: /Publicar um jogo/ }) === null).toBe(true)
})

test('os jogos do índice da conta: só os vivos, com id do Estúdio e miniatura pequena', () => {
  expect(
    criacoesDoIndice({
      status: 200,
      body: {
        items: [
          { itemId: 'gato', name: 'Gato', itemUpdatedAt: '2026-12-11', thumb: CAPA },
          { itemId: 'velho', deletedAt: '2026-12-10' },
          { itemId: 'sem nome ok', name: 'Torto', itemUpdatedAt: '2026-12-11' },
          {
            itemId: 'fora',
            name: '  ',
            itemUpdatedAt: '2026-12-11',
            thumb: 'https://x.test/a.png',
          },
        ],
      },
    }),
  ).toEqual([
    { projetoId: 'gato', titulo: 'Gato', capa: CAPA, atualizadoEm: '2026-12-11' },
    { projetoId: 'fora', titulo: 'Meu jogo', capa: null, atualizadoEm: '2026-12-11' },
  ])
  expect(criacoesDoIndice({ status: 503, body: null })).toEqual([])
})
