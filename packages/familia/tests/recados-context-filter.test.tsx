import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import * as navigation from 'next/navigation'
import { RecadosView } from '../src/components/familia/recados/recados-view'
import { lerPedido, type RecadosLeitura, SEM_FALHAS } from '../src/lib/recados'
import {
  CONTADOR,
  conversaDaCrianca,
  conversaDaMariana,
  FAROL,
  LIDO_EM,
  leituraDosRecados,
  SOFIA,
  THEO,
} from './fixtures/recados-exemplo'

/**
 * Os Recados (Mesa da família, lote 6): a lista única (adulto e crianças), os filtros "De quem" e
 * "Assunto" no navegador, "Carregar mais" pelo cursor composto e a falha de cada fonte sozinha.
 * O cancelamento e a conversa da criança estão em `support-routing.test.tsx`.
 */
const originalFetch = globalThis.fetch
type JanelaDeTeste = { happyDOM: { setViewport(tamanho: { width: number }): void } }
const abrirEm = (width: number) =>
  (window as unknown as JanelaDeTeste).happyDOM.setViewport({ width })

// A lista e a conversa lado a lado existem a partir de 1280 px.
beforeEach(() => abrirEm(1440))
afterEach(() => {
  abrirEm(1024)
  cleanup()
  globalThis.fetch = originalFetch
  window.history.replaceState(null, '', '/')
})

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }

// O registro de módulos do Bun é um só para a suíte inteira: outros arquivos trocam o
// `next/navigation`, e os contextos do Next sozinhos não chegam aos ganchos. Este arquivo troca também.
let paramsAtuais = new URLSearchParams()
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => router,
  usePathname: () => '/recados',
  useSearchParams: () => paramsAtuais,
}))

/**
 * A conversa do adulto em prévia à direita (`/recados` no computador) lê a conversa dela pela rota
 * de sempre: estas leituras (e a marca de lida) ficam fora das contas da lista.
 */
type Marca = { url: URL; method: string }
let marcas: Marca[] = []
function daConversa(url: URL, method: string): Response | null {
  if (!url.pathname.startsWith('/api/members/teacher-threads/')) return null
  marcas.push({ url, method })
  return method === 'POST' ? Response.json({ ok: true }) : Response.json(conversaDaMariana())
}

function montar(leitura: RecadosLeitura, params = new URLSearchParams()) {
  paramsAtuais = params
  marcas = []
  if (globalThis.fetch === originalFetch) fakeFetch(() => new Response('{}', { status: 404 }))
  return render(
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value="/recados">
        <SearchParamsContext.Provider value={params as never}>
          <RecadosView leitura={leitura} voce="M">
            <p>Escolha uma conversa para ler</p>
          </RecadosView>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>,
  )
}

const lista = () => within(screen.getByRole('region', { name: 'Conversas' }))
const titulos = () =>
  lista()
    .queryAllByRole('listitem')
    .map((item) => item.querySelector('.font-extrabold:not(.text-muted-foreground)')?.textContent)
const filtro = (grupo: string, nome: string) =>
  within(screen.getByRole('group', { name: grupo })).getByRole('button', { name: nome })

function fakeFetch(handler: (url: URL) => Response) {
  const urls: URL[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'https://familia.test')
    const conversa = daConversa(url, init?.method ?? 'GET')
    if (conversa) return conversa
    urls.push(url)
    return handler(url)
  }) as unknown as typeof fetch
  return urls
}

describe('a lista única', () => {
  test('adulto e crianças por data, com "assunto · quem", dia, prévia, aula e "1 novo"', () => {
    montar(leituraDosRecados())
    expect(titulos()).toEqual([
      'Sobre a aula do farol',
      'Noite no farol, versão 2',
      'O contador não para',
      'Material do encontro',
      'Como apagar só uma parte',
    ])
    expect(screen.getByText('1 novo')).toBeTruthy()
    const [farol, , contador] = lista().getAllByRole('listitem')
    expect(farol?.textContent).toContain('Dúvida na aula · você')
    expect(farol?.textContent).toContain('Hoje')
    expect(farol?.textContent).toContain('Não lido')
    expect(contador?.textContent).toContain('Preciso de ajuda · Sofia')
    expect(contador?.textContent).toContain('Na aula 3 de Desafio do Primeiro Jogo')
    expect(contador?.textContent).toContain('Aguardando a equipe')
    expect(contador?.textContent).toContain('Seg')
    expect(
      lista()
        .getByRole('link', { name: /O contador não para/ })
        .getAttribute('href'),
    ).toBe(`/recados/crianca/${SOFIA}/${CONTADOR}`)
    // Os cartões das crianças ao lado da conversa aberta.
    expect(screen.getByRole('region', { name: 'Noite no farol, versão 2' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'O contador não para' })).toBeTruthy()
  })

  test('a conversa mais recente do adulto aparece à direita, e só mexer nela a marca como lida', async () => {
    montar(leituraDosRecados())
    // No lugar do vazio: a conversa do farol, com a linha dela em destaque no computador.
    expect(screen.queryByText('Escolha uma conversa para ler') === null).toBe(true)
    await screen.findByLabelText('Sua resposta')
    const farol = lista().getByRole('link', { name: /Sobre a aula do farol/ })
    expect(farol.className.includes('xl:bg-(--parte-conta-suave)')).toBe(true)
    expect(farol.getAttribute('aria-current')).toBe(null)
    expect(marcas.map(({ url, method }) => `${method} ${url.pathname}`)).toEqual([
      `GET /api/members/teacher-threads/${FAROL}`,
    ])
    // Aparecer não é ler: o "1 novo" fica até a pessoa mexer na conversa.
    expect(screen.getByText('1 novo')).toBeTruthy()
    fireEvent.focus(screen.getByLabelText('Sua resposta'))
    await waitFor(() => expect(screen.queryByText('1 novo') === null).toBe(true))
    expect(marcas.filter(({ method }) => method === 'POST').map(({ url }) => url.pathname)).toEqual(
      [`/api/members/teacher-threads/${FAROL}/read`],
    )
  })

  test('sem conversa do adulto no filtro, a direita volta a esperar a escolha', async () => {
    montar(leituraDosRecados())
    await screen.findByLabelText('Sua resposta')
    fireEvent.click(filtro('De quem', 'Theo'))
    expect(screen.getByText('Ver perfil de Theo')).toBeTruthy()
    expect(screen.queryByLabelText('Sua resposta') === null).toBe(true)
  })

  test('"De quem" e "Assunto" filtram no navegador e vão para o endereço', () => {
    montar(leituraDosRecados())
    fireEvent.click(filtro('De quem', 'Theo'))
    expect(titulos()).toEqual(['Noite no farol, versão 2', 'Como apagar só uma parte'])
    expect(new URL(window.location.href).searchParams.get('de')).toBe(THEO)
    expect(screen.queryByRole('region', { name: 'O contador não para' }) === null).toBe(true)

    fireEvent.click(filtro('Assunto', 'Ajuda do Pinta'))
    expect(titulos()).toEqual(['Como apagar só uma parte'])
    expect(new URL(window.location.href).searchParams.get('assunto')).toBe('pinta_recovery')

    fireEvent.click(filtro('De quem', 'Você'))
    expect(titulos()).toEqual([])
    expect(screen.getByText('Nenhum recado com este filtro.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ver todos os recados' }))
    expect(titulos()).toHaveLength(5)
    expect(window.location.search).toBe('')
  })

  test('o endereço antigo (`?child=`) abre já filtrado pela criança', () => {
    montar(leituraDosRecados(), new URLSearchParams({ child: SOFIA }))
    expect(titulos()).toEqual(['O contador não para'])
    expect(filtro('De quem', 'Sofia').getAttribute('aria-pressed')).toBe('true')
  })

  test('sem recado, a lista diz; sem criança, sem o filtro "De quem"', () => {
    montar(
      leituraDosRecados({
        criancas: [],
        itens: [],
        novos: 0,
        cursor: { adulto: null, criancas: {} },
      }),
    )
    expect(screen.getByText('Ainda não há recados.')).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'De quem' }) === null).toBe(true)
    expect(screen.queryByText(/^\d+ novos?$/) === null).toBe(true)
  })
})

describe('carregar mais', () => {
  test('pede só as fontes com página e junta por data', async () => {
    const urls = fakeFetch(() =>
      Response.json({
        itens: [
          {
            kind: 'crianca',
            childId: THEO,
            conversa: conversaDaCrianca('20000000-0000-4000-8000-000000000009', {
              title: 'O farol antigo',
              lastMessageAt: '2026-12-01T12:00:00.000Z',
            }),
          },
        ],
        seguinte: { criancas: { [THEO]: null } },
        falhas: { adulto: false, criancas: [], pedidos: [] },
      }),
    )
    montar(leituraDosRecados({ cursor: { adulto: null, criancas: { [THEO]: 1, [SOFIA]: null } } }))
    expect(titulos()).toHaveLength(5)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Carregar mais recados' }))
    })
    await waitFor(() => expect(titulos().at(-1)).toBe('O farol antigo'))
    expect(urls).toHaveLength(1)
    expect(urls[0]?.pathname).toBe('/api/familia/recados')
    expect(lerPedido(urls[0]?.searchParams.get('cursor'))).toEqual({ criancas: { [THEO]: 1 } })
    expect(screen.queryByRole('button', { name: 'Carregar mais recados' }) === null).toBe(true)
  })

  test('com o adulto ainda com página, o que é mais antigo que ele espera (a fronteira)', () => {
    montar(leituraDosRecados({ cursor: { adulto: 'c', criancas: {} } }))
    expect(titulos()).not.toContain('Como apagar só uma parte')
    fireEvent.click(filtro('De quem', 'Theo'))
    expect(titulos()).toContain('Como apagar só uma parte')
    expect(screen.queryByRole('button', { name: 'Carregar mais recados' }) === null).toBe(true)
  })
})

describe('cada fonte falha sozinha', () => {
  test('"Não deu para ler agora" por fonte; tentar de novo relê só aquela', async () => {
    const urls = fakeFetch(() =>
      Response.json({
        itens: [],
        seguinte: { criancas: { [SOFIA]: null } },
        falhas: { adulto: false, criancas: [], pedidos: [] },
      }),
    )
    montar(
      leituraDosRecados({
        novos: null,
        lidoEm: LIDO_EM,
        falhas: { ...SEM_FALHAS, adulto: true, criancas: [SOFIA] },
      }),
    )
    expect(screen.getByText('Não foi possível carregar suas conversas com a equipe.')).toBeTruthy()
    expect(screen.getByText('Não foi possível carregar as conversas de Sofia.')).toBeTruthy()
    expect(screen.getAllByText('Não deu para ler agora')).toHaveLength(2)
    expect(screen.queryByText(/^\d+ novos?$/) === null).toBe(true)
    const sofia = screen
      .getByText('Não foi possível carregar as conversas de Sofia.')
      .closest('[data-sz-falha]') as HTMLElement
    await act(async () => {
      fireEvent.click(within(sofia).getByRole('button', { name: /Tentar de novo/ }))
    })
    await waitFor(() =>
      expect(screen.queryByText('Não foi possível carregar as conversas de Sofia.') === null).toBe(
        true,
      ),
    )
    expect(lerPedido(urls[0]?.searchParams.get('cursor'))).toEqual({ criancas: { [SOFIA]: 0 } })
    expect(screen.getByText('Não foi possível carregar suas conversas com a equipe.')).toBeTruthy()
  })

  test('sem o diretório, as crianças não aparecem e a lista não diz "nenhum recado"', () => {
    montar(
      leituraDosRecados({
        criancas: [],
        itens: [],
        cursor: { adulto: null, criancas: {} },
        falhas: { ...SEM_FALHAS, diretorio: true },
      }),
    )
    expect(screen.getByText(/Não foi possível consultar os perfis das crianças/)).toBeTruthy()
    expect(screen.queryByText('Ainda não há recados.') === null).toBe(true)
  })
})
