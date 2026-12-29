import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import * as navigation from 'next/navigation'
import type { ReactNode } from 'react'
import { ConversaDaCrianca } from '../src/components/familia/recados/conversa-da-crianca'
import { RecadosView } from '../src/components/familia/recados/recados-view'
import { lerPedido, type RecadoItem } from '../src/lib/recados'
import {
  CONTADOR,
  CRIANCAS,
  conversaDaCrianca,
  conversaDaMariana,
  conversaDoTheo,
  GUARDADO,
  leituraDosRecados,
  NOITE,
  pedidoGuardado,
  recadosDaPrancha,
  SOFIA,
  THEO,
} from './fixtures/recados-exemplo'

/**
 * Os pedidos de ajuda das crianças nos Recados (Mesa da família, lote 6; antes em
 * `/minha-familia/recados`): cancelar o guardado pela versão, o já entregue pelo estado visto
 * (`expected`), o 409 que relê e avisa, e a conversa da criança só para ler, com "falado" e as
 * mensagens anteriores. Nada aqui marca leitura: o responsável só acompanha.
 */
const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

let refreshes = 0
const router = {
  back() {},
  forward() {},
  refresh() {
    refreshes += 1
  },
  push() {},
  replace() {},
  prefetch() {},
}

// O registro de módulos do Bun é um só para a suíte inteira: outros arquivos trocam o
// `next/navigation`, e os contextos do Next sozinhos não chegam aos ganchos. Este arquivo troca também.
let caminhoAtual = '/recados'
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => router,
  usePathname: () => caminhoAtual,
  useSearchParams: () => new URLSearchParams(),
}))

function comRoteador(pathname: string, children: ReactNode) {
  caminhoAtual = pathname
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          {children}
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

type Call = { url: URL; method: string; body: unknown }
function fakeFetch(handler: (call: Call) => Response) {
  const calls: Call[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = {
      url: new URL(String(input), 'https://familia.test'),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    // A conversa do adulto em prévia à direita (`/recados`) lê a dela: fora das contas daqui.
    if (call.url.pathname.startsWith('/api/members/teacher-threads/'))
      return call.method === 'POST'
        ? Response.json({ ok: true })
        : Response.json(conversaDaMariana())
    calls.push(call)
    return handler(call)
  }) as unknown as typeof fetch
  return calls
}

const vazio = (falhas = { adulto: false, criancas: [], pedidos: [] }) =>
  Response.json({ itens: [], seguinte: { criancas: {} }, falhas })

describe('cancelar o pedido de uma criança', () => {
  test('o guardado: pela versão, e a lista relê os pedidos daquela criança', async () => {
    const itens: RecadoItem[] = [
      ...recadosDaPrancha(),
      { kind: 'guardado', childId: SOFIA, pedido: pedidoGuardado() },
    ]
    const calls = fakeFetch((call) =>
      call.method === 'POST'
        ? Response.json({ ...pedidoGuardado(), state: 'canceled', body: null })
        : vazio(),
    )
    render(
      comRoteador(
        '/recados',
        <RecadosView leitura={leituraDosRecados({ itens })} voce="M">
          {null}
        </RecadosView>,
      ),
    )
    const cartao = within(screen.getByRole('region', { name: 'Preciso de ajuda' }))
    expect(cartao.getByText('Guardado com a família')).toBeTruthy()
    expect(cartao.getByText(/ainda não chegou à equipe/)).toBeTruthy()
    fireEvent.click(cartao.getByRole('button', { name: 'Cancelar o pedido' }))
    await act(async () => {
      fireEvent.click(cartao.getByRole('button', { name: 'Sim, cancelar pedido' }))
    })
    await screen.findByText('Pedido cancelado.')
    const [post, releitura] = calls
    expect(post?.url.pathname).toBe(
      `/api/familia/children/${SOFIA}/pedidos-de-ajuda/${GUARDADO}/cancelar`,
    )
    expect(post?.body).toEqual({ expectedVersion: 1 })
    expect(lerPedido(releitura?.url.searchParams.get('cursor'))).toEqual({ pedidos: [SOFIA] })
    // O guardado saiu; o cartão da Sofia volta a ser o pedido entregue que ainda espera.
    expect(screen.queryByText('Guardado com a família') === null).toBe(true)
    expect(screen.getByRole('region', { name: 'O contador não para' })).toBeTruthy()
  })

  test('o entregue: só com `withdrawable`, pelo estado que o responsável viu', async () => {
    const calls = fakeFetch(() =>
      Response.json(
        conversaDaCrianca(CONTADOR, {
          title: 'O contador não para',
          contextType: 'general',
          workflowStatus: 'resolved',
          lastMessageAt: '2026-12-14T19:30:00.000Z',
          createdAt: '2026-12-14T19:30:00.000Z',
          lastMessageSequence: 2,
          withdrawable: false,
        }),
      ),
    )
    render(
      comRoteador(
        '/recados',
        <RecadosView leitura={leituraDosRecados()} voce="M">
          {null}
        </RecadosView>,
      ),
    )
    // O Theo não tem pedido esperando: o cartão dele é só para ler, sem cancelar.
    const theo = within(screen.getByRole('region', { name: 'Noite no farol, versão 2' }))
    expect(theo.queryByRole('button', { name: 'Cancelar o pedido' }) === null).toBe(true)
    expect(theo.getByText(/Só Theo e a equipe podem responder/)).toBeTruthy()
    const sofia = within(screen.getByRole('region', { name: 'O contador não para' }))
    expect(sofia.getByText('Pedido de segunda')).toBeTruthy()
    expect(sofia.getByText(/Sofia pediu ajuda na aula 3 de Desafio do Primeiro Jogo/)).toBeTruthy()
    expect(sofia.getByText('Ver perfil de Sofia')).toBeTruthy()
    fireEvent.click(sofia.getByRole('button', { name: 'Cancelar o pedido' }))
    await act(async () => {
      fireEvent.click(sofia.getByRole('button', { name: 'Sim, cancelar pedido' }))
    })
    await screen.findByText('Pedido cancelado.')
    expect(calls).toHaveLength(1)
    expect(calls[0]?.url.pathname).toBe(
      `/api/familia/children/${SOFIA}/recados/${CONTADOR}/cancelar`,
    )
    expect(calls[0]?.body).toEqual({
      expected: { lastMessageSequence: 1, workflowStatus: 'waiting_teacher' },
    })
    const linha = screen.getByRole('link', { name: /O contador não para/ })
    expect(linha.textContent?.includes('Aguardando a equipe')).toBe(false)
  })

  test('409: o pedido mudou, a lista relê aquela criança e avisa', async () => {
    const calls = fakeFetch((call) =>
      call.method === 'POST'
        ? Response.json(
            { error: { code: 'CONVERSATION_CHANGED', message: 'mudou' } },
            { status: 409 },
          )
        : vazio(),
    )
    render(
      comRoteador(
        '/recados',
        <RecadosView leitura={leituraDosRecados()} voce="M">
          {null}
        </RecadosView>,
      ),
    )
    const sofia = within(screen.getByRole('region', { name: 'O contador não para' }))
    fireEvent.click(sofia.getByRole('button', { name: 'Cancelar o pedido' }))
    await act(async () => {
      fireEvent.click(sofia.getByRole('button', { name: 'Sim, cancelar pedido' }))
    })
    await screen.findByText('O pedido mudou enquanto você olhava. Atualizamos a lista.')
    expect(lerPedido(calls[1]?.url.searchParams.get('cursor'))).toEqual({
      pedidos: [SOFIA],
      criancas: { [SOFIA]: 0 },
    })
  })

  test('a rota fora: avisa e não muda nada', async () => {
    fakeFetch(() => new Response('{}', { status: 503 }))
    render(
      comRoteador(
        '/recados',
        <RecadosView leitura={leituraDosRecados()} voce="M">
          {null}
        </RecadosView>,
      ),
    )
    const sofia = within(screen.getByRole('region', { name: 'O contador não para' }))
    fireEvent.click(sofia.getByRole('button', { name: 'Cancelar o pedido' }))
    await act(async () => {
      fireEvent.click(sofia.getByRole('button', { name: 'Sim, cancelar pedido' }))
    })
    await screen.findByText('Não deu para cancelar agora. Tente de novo.')
    expect(sofia.getByRole('button', { name: 'Cancelar o pedido' })).toBeTruthy()
  })
})

describe('a conversa da criança', () => {
  const theo = CRIANCAS[0] as (typeof CRIANCAS)[number]

  test('só para ler, com "falado" e as mensagens anteriores sem perder as recentes', async () => {
    const calls = fakeFetch(() =>
      Response.json({
        ...conversaDoTheo(),
        messages: [
          {
            id: '50000000-0000-4000-8000-000000000000',
            authorRole: 'student',
            authorName: null,
            body: 'Comecei o farol.',
            spoken: false,
            createdAt: '2026-12-10T12:00:00.000Z',
          },
        ],
        hasMore: false,
        nextCursor: null,
      }),
    )
    render(
      comRoteador(
        `/recados/crianca/${THEO}/${NOITE}`,
        <ConversaDaCrianca crianca={theo} inicial={conversaDoTheo()} />,
      ),
    )
    expect(screen.getByRole('heading', { name: 'Noite no farol, versão 2' })).toBeTruthy()
    expect(screen.getByText('Desafio do Primeiro Jogo · aula 4')).toBeTruthy()
    expect(
      screen.getByText('Você pode ler esta conversa. Só Theo e a equipe podem responder.'),
    ).toBeTruthy()
    expect(screen.getByText('falado')).toBeTruthy()
    expect(screen.queryByRole('textbox') === null).toBe(true)
    expect(screen.getByText('Para conversar com Theo')).toBeTruthy()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Carregar mensagens anteriores' }))
    })
    await screen.findByText('Comecei o farol.')
    expect(screen.getByText('Mandei a versão 2 do farol, agora a luz pisca.')).toBeTruthy()
    expect(calls[0]?.url.pathname).toBe(`/api/familia/children/${THEO}/recados/${NOITE}`)
    expect(calls[0]?.url.searchParams.get('before')).toBe('antes-do-farol')
    expect(calls.every((call) => call.method === 'GET')).toBe(true)
    expect(screen.queryByRole('button', { name: 'Carregar mensagens anteriores' }) === null).toBe(
      true,
    )
  })

  test('o pedido que mudou (409): relê a conversa, avisa e atualiza a lista', async () => {
    refreshes = 0
    const esperando = conversaDoTheo({
      conversation: conversaDaCrianca(NOITE, {
        workflowStatus: 'waiting_teacher',
        withdrawable: true,
        lastMessageSequence: 1,
      }),
    })
    const calls = fakeFetch((call) =>
      call.method === 'POST'
        ? Response.json({ error: { code: 'CONVERSATION_CHANGED', message: 'x' } }, { status: 409 })
        : Response.json(conversaDoTheo()),
    )
    render(
      comRoteador(
        `/recados/crianca/${THEO}/${NOITE}`,
        <ConversaDaCrianca crianca={theo} inicial={esperando} />,
      ),
    )
    expect(screen.getByText('Aguardando a equipe')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar o pedido' }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sim, cancelar pedido' }))
    })
    await screen.findByText('O pedido mudou enquanto você olhava. Atualizamos a lista.')
    await waitFor(() => expect(refreshes).toBe(1))
    expect(calls.map((call) => call.method)).toEqual(['POST', 'GET'])
    expect(screen.getByText('Respondido')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Cancelar o pedido' }) === null).toBe(true)
  })
})
