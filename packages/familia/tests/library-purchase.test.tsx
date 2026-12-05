import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LibraryPurchaseClient } from '../src/components/familia/account/subscribe/library-purchase-client'
import { LibraryOffers } from '../src/components/familia/learn/libraries/library-offers'
import { bibliotecaAvulsaHref } from '../src/lib/familia-routes'
import {
  acceptancesOf,
  EMPTY_PAYER,
  guaranteeText,
  libraryTerms,
  readLibraryPurchase,
} from '../src/lib/family-subscribe'
import {
  libraryId,
  libraryOffersView,
  libraryQuoteView,
  orderId,
  orderView,
  payer,
  viewerId,
} from './fixtures/family-subscribe'

/**
 * A biblioteca avulsa pela conta (proposta Família: "avulsos para não assinantes"): a vitrine na
 * aba Bibliotecas, a compra em `/conta/biblioteca` pela cotação do Catalog e o pedido na mesma
 * porta da assinatura, sem crédito do curso. Quem assina não vê nada à venda.
 */
const originalFetch = globalThis.fetch
type Call = { path: string; method: string; viewer: string | null; body: unknown }
let calls: Call[] = []

function install(routes: Record<string, (body: unknown) => Response | Promise<Response>>) {
  calls = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null
      calls.push({
        path,
        method: init?.method ?? 'GET',
        viewer: new Headers(init?.headers).get('x-sz-viewer'),
        body,
      })
      const route = Object.entries(routes).find(([suffix]) => path.endsWith(suffix))
      return route
        ? route[1](body)
        : Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
}

afterEach(() => {
  globalThis.fetch = originalFetch
  window.history.replaceState(null, '', '/')
})

const posts = (suffix: string) =>
  calls.filter((call) => call.method === 'POST' && call.path.endsWith(suffix))

const request = { libraryId, slug: 'school', plano: 'anual' } as const

function fillPayer() {
  const set = (label: string | RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  set('Nome completo', payer.name)
  set('CPF', '529.982.247-25')
  set('Data de nascimento', payer.birth)
  set('Telefone com DDD', '(11) 99999-8888')
  set('CEP', '01001-000')
  set('Rua', payer.address.street)
  set('Número', payer.address.number)
  set('Bairro', payer.address.neighborhood)
  set('Cidade', payer.address.city)
  set('Estado', payer.address.state)
}

const libraryOrder = (over: Parameters<typeof orderView>[0] = {}) =>
  orderView({
    saleTotalCents: 19_900,
    appliedCreditCents: 0,
    newMoneyCents: 19_900,
    components: [
      {
        ...orderView().components[0]!,
        componentId: libraryQuoteView().component.componentId,
        description: libraryQuoteView().component.description,
      },
    ],
    ...over,
  })

describe('biblioteca avulsa: as regras', () => {
  test('a escolha da vitrine na URL e o endereço da compra', () => {
    expect(
      readLibraryPurchase({ biblioteca: libraryId.toUpperCase(), slug: 'school', plano: 'anual' }),
    ).toEqual(request)
    for (const params of [
      { biblioteca: 'x', slug: 'school', plano: 'anual' },
      { biblioteca: libraryId, slug: 'Escola!', plano: 'anual' },
      { biblioteca: libraryId, slug: 'school', plano: 'semestral' },
      { biblioteca: libraryId, slug: 'school' },
    ])
      expect(readLibraryPurchase(params)).toBeNull()
    expect(bibliotecaAvulsaHref({ libraryId, slug: 'school' }, 'mensal')).toBe(
      `/conta/biblioteca?biblioteca=${libraryId}&slug=school&plano=mensal`,
    )
  })

  test('o aceite e a garantia da única parte, como no pacote', () => {
    const terms = libraryTerms(libraryQuoteView())
    expect(acceptancesOf(terms)).toEqual([
      {
        componentId: libraryQuoteView().component.componentId,
        termsVersion: 'termos-familia-2026-12',
        termsSha256: 'a'.repeat(64),
      },
    ])
    expect(guaranteeText(terms)).toBe('7 dias para desistir da compra.')
  })
})

describe('biblioteca avulsa: a vitrine na aba', () => {
  test('quem não assina vê cada biblioteca com as condições à venda', async () => {
    install({ '/bibliotecas/vitrine': () => Response.json(libraryOffersView()) })
    render(<LibraryOffers viewerId={viewerId} />)
    expect(await screen.findByText('Atividades escolares')).toBeTruthy()
    expect(posts('/vitrine')[0]).toEqual({
      path: '/api/familia/conta/bibliotecas/vitrine',
      method: 'POST',
      viewer: viewerId,
      body: { limit: 20 },
    })
    expect(screen.getByRole('link', { name: /R\$ 199,00 por 12 meses/ }).getAttribute('href')).toBe(
      bibliotecaAvulsaHref({ libraryId, slug: 'school' }, 'anual'),
    )
    expect(screen.getByRole('link', { name: /R\$ 29,90 por mês/ }).getAttribute('href')).toBe(
      bibliotecaAvulsaHref({ libraryId, slug: 'school' }, 'mensal'),
    )
  })

  test('assinante vê "Incluído na sua assinatura" e nada à venda', async () => {
    install({
      '/bibliotecas/vitrine': () =>
        Response.json(libraryOffersView({ includedInSubscription: true, items: [] })),
    })
    render(<LibraryOffers viewerId={viewerId} />)
    expect(await screen.findByText(/Incluído na sua assinatura/)).toBeTruthy()
    expect(screen.queryByRole('link') === null).toBe(true)
  })

  test('a leitura que falha ou sai do contrato apresenta recusa explícita, nunca catálogo vazio', async () => {
    for (const reply of [
      () => Response.json({ error: { code: 'FAMILY_ORDER_CONFLICT' } }, { status: 409 }),
      () => Response.json({ items: [] }),
    ]) {
      install({ '/bibliotecas/vitrine': reply })
      const { unmount } = render(<LibraryOffers viewerId={viewerId} />)
      await waitFor(() => expect(calls.length).toBe(1))
      expect(await screen.findByRole('alert')).toBeTruthy()
      expect(screen.queryByText('Nenhuma biblioteca avulsa disponível nesta busca.')).toBeNull()
      unmount()
    }
  })
})

describe('biblioteca avulsa: a compra', () => {
  function renderPurchase(over: Partial<Parameters<typeof LibraryPurchaseClient>[0]> = {}) {
    return render(
      <LibraryPurchaseClient
        viewerId={viewerId}
        request={request}
        initialOrderId={null}
        initialPayer={EMPTY_PAYER}
        {...over}
      />,
    )
  }

  test('cota a escolha, pede no Pix sem crédito do curso e acompanha', async () => {
    install({
      '/bibliotecas/cotacao': () => Response.json(libraryQuoteView()),
      '/assinatura/pedido': () => Response.json(libraryOrder()),
      '/assinatura/estado': () => Response.json(libraryOrder()),
    })
    renderPurchase()
    expect(await screen.findByText('Biblioteca Atividades escolares por 12 meses')).toBeTruthy()
    expect(posts('/cotacao')[0]).toEqual({
      path: '/api/familia/conta/bibliotecas/cotacao',
      method: 'POST',
      viewer: viewerId,
      body: request,
    })
    expect(screen.getByText('7 dias para desistir da compra.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Comprar e pagar R\$ 199,00/ }))
    expect(await screen.findByText(/Faltam alguns dados de quem paga/)).toBeTruthy()
    fillPayer()
    fireEvent.click(screen.getByRole('button', { name: /Comprar e pagar/ }))
    expect(await screen.findByText(/marque que leu e aceita os termos/)).toBeTruthy()
    expect(posts('/pedido')).toHaveLength(0)
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: /Comprar e pagar/ }))
    expect(await screen.findByText('Falta pagar o Pix')).toBeTruthy()
    const [order] = posts('/pedido')
    expect(order?.path).toBe('/api/familia/conta/assinatura/pedido')
    expect(order?.viewer).toBe(viewerId)
    expect(order?.body).toEqual({
      idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/),
      quoteId: libraryQuoteView().quoteId,
      checkoutContextId: libraryQuoteView().checkoutContextId,
      acceptances: acceptancesOf(libraryTerms(libraryQuoteView())),
      courseCredit: null,
      payer,
      payment: { kind: 'pix' },
    })
    expect(window.location.search).toBe(`?pedido=${orderId}`)
  })

  test('assinante: "Incluído na sua assinatura", sem formulário nem pedido', async () => {
    install({
      '/bibliotecas/cotacao': () =>
        Response.json(
          { error: { code: 'NOT_ALLOWED', message: 'Incluído na sua assinatura.' } },
          { status: 422 },
        ),
    })
    renderPurchase()
    expect(await screen.findByText('Incluído na sua assinatura.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Voltar às bibliotecas' }).getAttribute('href')).toBe(
      '/aprender/bibliotecas',
    )
    expect(screen.queryByLabelText('Nome completo') === null).toBe(true)
    expect(posts('/pedido')).toHaveLength(0)
  })

  test('com o pedido na URL, acompanha sem cotar e mostra a biblioteca liberada', async () => {
    install({
      '/assinatura/estado': () =>
        Response.json(
          libraryOrder({
            state: 'fulfilled',
            charges: [],
            components: [
              {
                ...libraryOrder().components[0]!,
                paid: true,
                delivered: true,
                period: {
                  startsAt: '2026-12-05T15:00:00.000Z',
                  endsAt: '2027-12-05T15:00:00.000Z',
                },
              },
            ],
          }),
        ),
    })
    renderPurchase({ request: null, initialOrderId: orderId })
    expect(await screen.findByText('Biblioteca liberada')).toBeTruthy()
    expect(posts('/cotacao')).toHaveLength(0)
    expect(screen.getByRole('link', { name: 'Ir para as bibliotecas' }).getAttribute('href')).toBe(
      '/aprender/bibliotecas',
    )
  })
})
