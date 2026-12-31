import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SubscribeClient } from '../src/components/familia/account/subscribe/subscribe-client'
import { EMPTY_PAYER } from '../src/lib/family-subscribe'
import {
  orderId,
  orderView,
  payer,
  quoteView,
  sourcePaymentId,
  viewerId,
} from './fixtures/family-subscribe'

/**
 * A tela `/conta/assinar`: cota pela conta da página, mostra o resumo com o crédito do curso,
 * confere quem paga antes de enviar, pede com o aceite por componente e acompanha o pedido. Sem
 * resposta do pedido, "Conferir o pedido" repete o MESMO corpo com a MESMA chave.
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

function renderClient(over: Partial<Parameters<typeof SubscribeClient>[0]> = {}) {
  return render(
    <SubscribeClient
      viewerId={viewerId}
      initialPlan="anual"
      initialOrderId={null}
      initialPayer={EMPTY_PAYER}
      {...over}
    />,
  )
}

describe('a tela de assinar o pacote', () => {
  test('a semana não gera pedido nem adia a cobrança de uma assinatura voluntária', async () => {
    install({
      '/assinatura/cotacao': () => Response.json(quoteView()),
      '/experimentar?status=1': () =>
        Response.json({ state: 'active', endsAt: new Date(Date.now() + 86400000).toISOString() }),
      '/card-config': () =>
        Response.json({ available: false, accountIdentifier: null, environment: 'sandbox' }),
    })
    renderClient()
    expect(await screen.findByText(/o pagamento é solicitado hoje/)).toBeTruthy()
    expect(posts('/pedido')).toHaveLength(0)
  })

  test('só pede os dados do pagador e a configuração do cartão com cotação disponível', async () => {
    let enabled = false
    install({
      '/assinatura/cotacao': () =>
        enabled
          ? Response.json(quoteView())
          : Response.json(
              { error: { code: 'FAMILY_ORDER_CONFLICT', message: 'Assinatura indisponível.' } },
              { status: 409 },
            ),
      '/card-config': () =>
        Response.json({ available: false, accountIdentifier: null, environment: 'sandbox' }),
    })
    renderClient()
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(screen.queryByLabelText('CPF') === null).toBe(true)
    expect(calls.some(({ path }) => path.endsWith('/card-config'))).toBe(false)
    enabled = true
    fireEvent.click(retry)
    expect(await screen.findByLabelText('CPF')).toBeTruthy()
    await waitFor(() =>
      expect(calls.filter(({ path }) => path.endsWith('/card-config'))).toHaveLength(1),
    )
    expect(posts('/pedido')).toHaveLength(0)
  })

  test('anual no Pix com o crédito do curso: pede e mostra o Pix para pagar', async () => {
    install({
      '/assinatura/cotacao': () => Response.json(quoteView()),
      '/assinatura/pedido': () => Response.json(orderView()),
      '/assinatura/estado': () => Response.json(orderView()),
      '/card-config': () =>
        Response.json({ available: false, accountIdentifier: null, environment: 'sandbox' }),
    })
    renderClient()
    expect(await screen.findByText('Pacote da família por 12 meses')).toBeTruthy()
    expect(posts('/cotacao')[0]).toEqual({
      path: '/api/familia/conta/assinatura/cotacao',
      method: 'POST',
      viewer: viewerId,
      body: { plano: 'anual', extras: 0 },
    })
    expect(screen.getByText('7 dias para desistir da compra.')).toBeTruthy()
    // Mesa da família, lote 6 (prancha Assinar): o crédito usável já vem aplicado, com a
    // opção de não usar agora.
    expect(screen.getByText(/Crédito do seu curso avulso/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Assinar e pagar R\$ 2\.993,00/ })).toBeTruthy()
    const semCredito = screen.getByRole('checkbox', { name: 'Não usar o crédito agora' })
    fireEvent.click(semCredito)
    expect(screen.getByRole('button', { name: /Assinar e pagar R\$ 3\.190,00/ })).toBeTruthy()
    fireEvent.click(semCredito)
    expect(screen.getByRole('button', { name: /Assinar e pagar R\$ 2\.993,00/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Pix' }))
    fillPayer()
    fireEvent.click(screen.getByRole('checkbox', { name: /Li e aceito/ }))
    fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
    expect(await screen.findByText('Falta pagar o Pix')).toBeTruthy()
    expect(screen.getByText('A pagar')).toBeTruthy()
    const [order] = posts('/pedido')
    expect(order?.viewer).toBe(viewerId)
    const body = order?.body as Record<string, unknown>
    expect(body).toEqual({
      idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/),
      quoteId: quoteView().quoteId,
      checkoutContextId: quoteView().checkoutContextId,
      acceptances: [
        {
          componentId: quoteView().components[0]?.componentId,
          termsVersion: 'termos-familia-2026-12',
          termsSha256: 'a'.repeat(64),
        },
      ],
      courseCredit: { sourcePaymentId, expectedCreditCents: 19_700 },
      payer,
      payment: { kind: 'pix' },
    })
    expect(screen.getByLabelText('Pix copia e cola')).toBeTruthy()
    expect(window.location.search).toBe(`?pedido=${orderId}`)
  })

  test('sem os dados de quem paga ou sem o aceite, nada é enviado', async () => {
    install({ '/assinatura/cotacao': () => Response.json(quoteView()) })
    renderClient()
    await screen.findByText('Pacote da família por 12 meses')
    fireEvent.click(screen.getByRole('radio', { name: 'Pix' }))
    fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
    expect(await screen.findByText(/Faltam alguns dados de quem paga/)).toBeTruthy()
    expect(screen.getByText('Confira o CPF.')).toBeTruthy()
    fillPayer()
    fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
    expect(await screen.findByText(/marque que leu e aceita os termos/)).toBeTruthy()
    expect(posts('/pedido')).toHaveLength(0)
  })

  test('sem resposta do pedido, conferir repete o mesmo corpo com a mesma chave', async () => {
    let attempts = 0
    install({
      '/assinatura/cotacao': () => Response.json(quoteView({ courseCredits: [] })),
      '/assinatura/pedido': () =>
        ++attempts === 1
          ? Response.json({ error: { code: 'SERVICE_UNAVAILABLE', message: 'x' } }, { status: 503 })
          : Response.json(orderView()),
      '/assinatura/estado': () => Response.json(orderView()),
    })
    renderClient()
    await screen.findByText('Pacote da família por 12 meses')
    fireEvent.click(screen.getByRole('radio', { name: 'Pix' }))
    fillPayer()
    fireEvent.click(screen.getByRole('checkbox', { name: /Li e aceito/ }))
    fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
    expect(await screen.findByText(/Não tivemos a resposta do pedido/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Conferir o pedido' }))
    expect(await screen.findByText('Falta pagar o Pix')).toBeTruthy()
    const [first, second] = posts('/pedido')
    expect(second?.body).toEqual(first?.body)
  })

  test('a recusa do funil aparece e o pedido seguinte usa outra chave', async () => {
    install({
      '/assinatura/cotacao': () => Response.json(quoteView({ courseCredits: [] })),
      '/assinatura/pedido': () =>
        Response.json(
          {
            error: {
              code: 'FAMILY_ORDER_CONFLICT',
              message: 'A família já tem uma assinatura vigente.',
            },
          },
          { status: 409 },
        ),
    })
    renderClient()
    await screen.findByText('Pacote da família por 12 meses')
    fireEvent.click(screen.getByRole('radio', { name: 'Pix' }))
    fillPayer()
    fireEvent.click(screen.getByRole('checkbox', { name: /Li e aceito/ }))
    fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
    expect(await screen.findByText('A família já tem uma assinatura vigente.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
    await waitFor(() => expect(posts('/pedido').length).toBe(2))
    const [first, second] = posts('/pedido') as [Call, Call]
    expect((first.body as { idempotencyKey: string }).idempotencyKey).not.toBe(
      (second.body as { idempotencyKey: string }).idempotencyKey,
    )
  })

  test('mensal é só no cartão: sem a escolha do Pix e com os campos do cartão', async () => {
    install({
      '/assinatura/cotacao': () =>
        Response.json(
          quoteView({
            plano: 'mensal',
            paymentMethods: ['card'],
            totalCents: 29_700,
            components: [
              {
                ...quoteView().components[0]!,
                description: 'Pacote da família por mês',
                grossCents: 29_700,
                netCents: 29_700,
                recurring: true,
                paymentMethods: ['card'],
              },
            ],
          }),
        ),
      '/card-config': () =>
        Response.json({ available: true, accountIdentifier: 'conta', environment: 'sandbox' }),
    })
    renderClient({ initialPlan: 'mensal' })
    expect(await screen.findByText('Pacote da família por mês')).toBeTruthy()
    expect(posts('/cotacao')[0]?.body).toEqual({ plano: 'mensal', extras: 0 })
    expect(screen.queryByRole('radio', { name: 'Pix' }) === null).toBe(true)
    expect(screen.getByText('Esta condição é paga no cartão de crédito.')).toBeTruthy()
    expect(screen.getByLabelText('Número do cartão')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Mais uma' }))
    await waitFor(() => expect(posts('/cotacao').length).toBe(2))
    fireEvent.click(screen.getByRole('button', { name: 'Mais uma' }))
    await waitFor(() => expect(posts('/cotacao').length).toBe(3))
    expect(posts('/cotacao')[2]?.body).toEqual({ plano: 'mensal', extras: 2 })
    fireEvent.click(screen.getByRole('button', { name: 'Menos uma' }))
    await waitFor(() => expect(posts('/cotacao').length).toBe(4))
    expect(posts('/cotacao')[3]?.body).toEqual({ plano: 'mensal', extras: 1 })
  })

  for (const change of ['extras', 'expired'] as const) {
    test(`FAM52: aceite anterior não autoriza outra cotação (${change})`, async () => {
      let quotes = 0
      install({
        '/assinatura/cotacao': () => {
          quotes++
          return Response.json(
            quoteView({
              quoteId: quotes === 1 ? quoteView().quoteId : 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
              expiresAt:
                change === 'expired' && quotes === 1
                  ? '2020-01-01T00:00:00.000Z'
                  : quoteView().expiresAt,
            }),
          )
        },
        '/assinatura/pedido': () => Response.json(orderView()),
      })
      renderClient()
      await screen.findByText('Pacote da família por 12 meses')
      fireEvent.click(screen.getByRole('radio', { name: 'Pix' }))
      fillPayer()
      fireEvent.click(screen.getByRole('checkbox', { name: /Li e aceito/ }))
      if (change === 'extras') {
        fireEvent.click(screen.getByRole('button', { name: 'Mais uma' }))
      } else {
        fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
      }
      await waitFor(() => expect(quotes).toBe(2))
      await screen.findByText('Pacote da família por 12 meses')
      expect(
        (screen.getByRole('checkbox', { name: /Li e aceito/ }) as HTMLInputElement).checked,
      ).toBe(false)
      fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
      expect(await screen.findByText(/marque que leu e aceita os termos/)).toBeTruthy()
      expect(posts('/pedido')).toHaveLength(0)
      fireEvent.click(screen.getByRole('checkbox', { name: /Li e aceito/ }))
      fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
      await screen.findByText('Falta pagar o Pix')
      expect((posts('/pedido')[0]?.body as { quoteId: string }).quoteId).toBe(
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      )
    })
  }

  test('FAM54: uma falha temporária no acompanhamento fica visível e a consulta se recupera', async () => {
    let reads = 0
    install({
      '/assinatura/estado': () => {
        reads++
        return reads === 2
          ? Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
          : Response.json(orderView())
      },
    })
    renderClient({ initialOrderId: orderId })
    await screen.findByText('Falta pagar o Pix')
    await waitFor(() => expect(reads).toBe(2), { timeout: 7000 })
    expect(await screen.findByRole('alert')).toBeTruthy()
    await waitFor(() => expect(reads).toBeGreaterThanOrEqual(3), { timeout: 7000 })
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  }, 18000)

  test('FAM64: resposta anterior não troca assinatura liberada por Pix pendente', async () => {
    let reads = 0
    let finishOlder: ((response: Response) => void) | undefined
    const done = orderView({
      state: 'fulfilled',
      charges: [],
      components: orderView().components.map((item) => ({ ...item, paid: true, delivered: true })),
    })
    install({
      '/assinatura/estado': () => {
        reads++
        if (reads === 2)
          return new Promise<Response>((resolve) => {
            finishOlder = resolve
          })
        return Response.json(reads >= 3 ? done : orderView())
      },
    })
    renderClient({ initialOrderId: orderId })
    await screen.findByText('Falta pagar o Pix')
    fireEvent.click(screen.getByRole('button', { name: 'Já paguei, conferir' }))
    await waitFor(() => expect(reads).toBe(2))
    await screen.findByText('Assinatura liberada', {}, { timeout: 8000 })
    await act(async () => {
      finishOlder?.(Response.json(orderView()))
    })
    expect(screen.queryByText('Falta pagar o Pix') === null).toBe(true)
    expect(screen.getByText('Assinatura liberada')).toBeTruthy()
  }, 14000)

  for (const kind of ['viewer', 'unmount'] as const) {
    test(`FAM55: dados e resposta do adulto anterior não atravessam ${kind}`, async () => {
      let finishOrder: ((response: Response) => void) | undefined
      install({
        '/assinatura/cotacao': () => Response.json(quoteView()),
        '/assinatura/pedido': () =>
          new Promise<Response>((resolve) => {
            finishOrder = resolve
          }),
      })
      const view = renderClient()
      await screen.findByText('Pacote da família por 12 meses')
      fireEvent.click(screen.getByRole('radio', { name: 'Pix' }))
      fillPayer()
      fireEvent.click(screen.getByRole('checkbox', { name: /Li e aceito/ }))
      fireEvent.click(screen.getByRole('button', { name: /Assinar e pagar/ }))
      await waitFor(() => expect(posts('/pedido')).toHaveLength(1))
      if (kind === 'viewer') {
        view.rerender(
          <SubscribeClient
            viewerId="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
            initialPlan="anual"
            initialOrderId={null}
            initialPayer={EMPTY_PAYER}
          />,
        )
        await screen.findByText('Pacote da família por 12 meses')
        expect((screen.getByLabelText('Nome completo') as HTMLInputElement).value).toBe('')
      } else view.unmount()
      await act(async () => {
        finishOrder?.(Response.json(orderView()))
      })
      expect(window.location.search).toBe('')
      expect(screen.queryByText('Falta pagar o Pix') === null).toBe(true)
    })
  }

  test('pedido em análise mostra um único total e permite acompanhar sem pagar de novo', async () => {
    install({
      '/assinatura/estado': () =>
        Response.json(
          orderView({
            charges: [],
            saleTotalCents: 29700,
            newMoneyCents: 29700,
            appliedCreditCents: 0,
          }),
        ),
    })
    renderClient({ initialOrderId: orderId })
    expect(
      (await screen.findByRole('link', { name: 'Acompanhar em Compras' })).getAttribute('href'),
    ).toBe('/conta/compras')
    expect(screen.queryByText('Valor do pedido')).toBeNull()
    expect(screen.getByText('Valor da cobrança')).toBeTruthy()
    expect(screen.queryByText('Fazer um pedido novo')).toBeNull()
    expect(posts('/pedido')).toHaveLength(0)
  })

  test('pagamento confirmado não pede outro pagamento durante a liberação', async () => {
    install({
      '/assinatura/estado': () =>
        Response.json(orderView({ state: 'paid_pending_fulfillment', charges: [] })),
    })
    renderClient({ initialOrderId: orderId })
    expect(await screen.findByText('Pagamento confirmado')).toBeTruthy()
    expect(screen.getByText('Valor pago')).toBeTruthy()
    expect(screen.getByText('Valor do pedido')).toBeTruthy()
    expect(screen.getByText('Crédito do curso avulso')).toBeTruthy()
    expect(screen.queryByText('A pagar')).toBeNull()
  })

  test('com o pedido na URL, acompanha e mostra a assinatura liberada', async () => {
    install({
      '/assinatura/estado': () =>
        Response.json(
          orderView({
            state: 'fulfilled',
            charges: [],
            components: [
              {
                ...orderView().components[0]!,
                paid: true,
                delivered: true,
                period: {
                  startsAt: '2026-12-04T15:00:00.000Z',
                  endsAt: '2027-12-04T15:00:00.000Z',
                },
              },
            ],
          }),
        ),
    })
    renderClient({ initialOrderId: orderId })
    expect(await screen.findByText('Assinatura liberada')).toBeTruthy()
    expect(screen.queryByText('A pagar')).toBeNull()
    expect(screen.getByText('Valor pago')).toBeTruthy()
    expect(screen.getByText('Valor do pedido')).toBeTruthy()
    expect(screen.getByText('Crédito do curso avulso')).toBeTruthy()
    expect(posts('/estado')[0]?.body).toEqual({ orderId })
    expect(posts('/cotacao')).toHaveLength(0)
    expect(calls.some(({ path }) => path.endsWith('/card-config'))).toBe(false)
    expect(screen.getByText('Liberado')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Começar pelos meus cursos' }).getAttribute('href'),
    ).toBe('/aprender')
    expect(screen.getByRole('link', { name: 'Ir para Minha família' }).getAttribute('href')).toBe(
      '/minha-familia',
    )
  })
})
