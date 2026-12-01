import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { PaymentRow } from '../src/lib/types'

if (typeof document === 'undefined') GlobalRegistrator.register()
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { TransactionsClient } = await import(
  '../src/app/admin/pagamentos/transacoes/transactions-client'
)
const { PlatformProvider } = await import('../src/components/admin/platform-provider')
const { setPlatform } = await import('../src/components/admin/platform-store')

test.each([
  'SUCCEEDED',
  'SUPERSEDED',
] as const)('timeout busca estado seguro e painel acompanha confirmação posterior sem outro POST: %s', async (terminalState) => {
  const originalFetch = globalThis.fetch
  let phase: 'none' | 'unknown' | 'refunded' = 'none'
  let posts = 0
  let details = 0
  const base: PaymentRow = {
    id: '10000000-0000-4000-8000-000000000001',
    consumerId: 'funnel',
    version: 1,
    status: 'PAID',
    method: terminalState === 'SUPERSEDED' ? 'PIX' : 'CREDIT_CARD',
    amountInCents: '1000',
    currency: 'BRL',
    description: 'Compra',
    metadata: {},
    provider: 'EFI',
    providerPaymentId: terminalState === 'SUPERSEDED' ? '4edf0c0921fd4483868e4cb3a81db922' : '123',
    txid: terminalState === 'SUPERSEDED' ? '4edf0c0921fd4483868e4cb3a81db922' : null,
    failureReason: null,
    subscriptionId: null,
    expiresAt: null,
    createdAt: '2026-11-29T12:00:00.000Z',
    paidAt: '2026-11-29T12:00:00.000Z',
    updatedAt: '2026-11-29T12:00:00.000Z',
    customer: { name: 'Ana', email: 'ana@example.test', document: '52998224725', phone: null },
    refundedAt: null,
    providerRefundId: null,
    guarantee: null,
  }
  const current = (): PaymentRow => ({
    ...base,
    status: phase === 'refunded' ? 'REFUNDED' : 'PAID',
    version: phase === 'none' ? 1 : phase === 'unknown' ? 2 : 3,
    refundOperation:
      phase === 'none'
        ? null
        : {
            id: '20000000-0000-4000-8000-000000000002',
            state: phase === 'unknown' ? 'UNKNOWN' : terminalState,
            requestedAt: base.createdAt,
            observedAt: base.createdAt,
            completedAt: phase === 'refunded' ? base.createdAt : null,
          },
  })
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const url = new URL(String(input), 'http://admin.test')
      if (init?.method === 'POST' && url.pathname.endsWith('/refund')) {
        posts++
        phase = 'unknown'
        return Response.json(
          { error: { code: 'REFUND_IN_PROGRESS', message: 'Resultado pendente.' } },
          { status: 409 },
        )
      }
      if (url.pathname === `/api/payments/transactions/${base.id}`) {
        details++
        return Response.json(current())
      }
      if (url.pathname === '/api/payments/transactions')
        return Response.json({ items: [current()], total: 1, limit: 50, offset: 0 })
      if (url.pathname.startsWith('/api/nfse/')) return Response.json({ items: [], total: 0 })
      return Response.json(
        { error: { message: 'Resumo indisponível neste teste.' } },
        { status: 503 },
      )
    },
    { preconnect: () => {} },
  )
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const click = async (label: string) => {
    const button = [...document.querySelectorAll<HTMLButtonElement>('button')].find(
      (item) => item.textContent?.trim() === label,
    )
    if (!button) throw new Error(`Botão ausente: ${label}`)
    await act(async () => {
      button.click()
    })
  }
  try {
    setPlatform('kids')
    await act(async () =>
      root.render(
        <PlatformProvider initialPlatform="kids">
          <TransactionsClient currentRole="admin" />
        </PlatformProvider>,
      ),
    )
    await act(async () => {
      await Bun.sleep(350)
    })
    const row = container.querySelector('tbody tr')
    if (!row) throw new Error('Venda deve aparecer na lista.')
    await act(async () => {
      row.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    await click('Estornar')
    await click('Sim, estornar')
    expect(posts).toBe(1)
    expect(details).toBeGreaterThan(0)
    expect(document.body.textContent).toContain('Resultado não confirmado; aguardando conciliação')
    expect(
      [...document.querySelectorAll('button')].some(
        (item) => item.textContent?.trim() === 'Estornar',
      ),
    ).toBe(false)
    phase = 'refunded'
    await act(async () => {
      await Bun.sleep(5200)
    })
    expect(document.body.textContent).toContain(
      terminalState === 'SUPERSEDED'
        ? 'Devolução integral confirmada na operadora. O pedido anterior foi encerrado sem novo envio.'
        : 'Devolução confirmada',
    )
    expect(posts).toBe(1)
  } finally {
    await act(async () => root.unmount())
    container.remove()
    globalThis.fetch = originalFetch
  }
}, 15000)

test.each([
  false,
  true,
])('conferência financeira ou crédito em uso bloqueiam outro pedido sem simular registro: %s', async (reviewed) => {
  const originalFetch = globalThis.fetch
  let posts = 0,
    details = 0
  const row: PaymentRow = {
    id: '10000000-0000-4000-8000-000000000011',
    consumerId: 'funnel',
    version: 2,
    status: 'PAID',
    method: 'CREDIT_CARD',
    amountInCents: '6990',
    currency: 'BRL',
    description: 'Captura da origem',
    metadata: {},
    provider: 'EFI',
    providerPaymentId: 'source',
    txid: null,
    failureReason: null,
    subscriptionId: null,
    expiresAt: null,
    createdAt: '2026-11-29T12:00:00.000Z',
    paidAt: '2026-11-29T12:00:00.000Z',
    updatedAt: '2026-11-29T12:00:00.000Z',
    customer: { name: 'Ana', email: 'ana@example.test', document: '52998224725', phone: null },
    refundedAt: null,
    providerRefundId: null,
    guarantee: null,
    financialReviewPending: reviewed,
    refundOperation: reviewed
      ? {
          id: crypto.randomUUID(),
          state: 'REJECTED',
          requestedAt: '2026-11-29T12:00:00.000Z',
          observedAt: '2026-11-29T12:01:00.000Z',
          completedAt: '2026-11-29T12:01:00.000Z',
        }
      : null,
    planChangeCredit: reviewed
      ? null
      : {
          changeId: crypto.randomUUID(),
          targetSubscriptionId: crypto.randomUUID(),
          amountInCents: '6990',
          state: 'APPLIED',
        },
  }
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const url = new URL(String(input), 'http://admin.test')
      if (init?.method === 'POST' && url.pathname.endsWith('/refund')) {
        posts++
        return Response.json(
          {
            error: {
              code: 'CREDIT_IN_USE',
              message: 'Encerre o destino e confirme a devolução antes de estornar a origem.',
            },
          },
          { status: 409 },
        )
      }
      if (url.pathname === `/api/payments/transactions/${row.id}`) {
        details++
        return Response.json(row)
      }
      if (url.pathname === '/api/payments/transactions')
        return Response.json({ items: [row], total: 1, limit: 50, offset: 0 })
      if (url.pathname.startsWith('/api/nfse/')) return Response.json({ items: [], total: 0 })
      return Response.json({ error: { message: 'Resumo indisponível.' } }, { status: 503 })
    },
    { preconnect: () => {} },
  )
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const click = async (label: string) => {
    const button = [...document.querySelectorAll<HTMLButtonElement>('button')].find(
      (item) => item.textContent?.trim() === label,
    )
    if (!button) throw new Error(`Botão ausente: ${label}`)
    await act(async () => button.click())
  }
  try {
    setPlatform('kids')
    await act(async () =>
      root.render(
        <PlatformProvider initialPlatform="kids">
          <TransactionsClient currentRole="admin" />
        </PlatformProvider>,
      ),
    )
    await act(async () => {
      await Bun.sleep(350)
    })
    const selected = container.querySelector('tbody tr')
    if (!selected) throw new Error('Venda deve aparecer.')
    await act(async () => {
      selected.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    if (reviewed) {
      expect(document.body.textContent).toContain('Conferência financeira')
      expect(document.body.textContent).toContain('Novos pedidos de estorno estão bloqueados.')
      expect(
        [...document.querySelectorAll('button')].some(
          (item) => item.textContent?.trim() === 'Estornar',
        ),
      ).toBe(false)
      expect(posts).toBe(0)
      return
    }
    await click('Estornar')
    await click('Sim, estornar')
    expect(posts).toBe(1)
    expect(details).toBeGreaterThan(0)
    expect(document.body.textContent).toContain('Antes de estornar esta origem, encerre o destino')
    expect(document.body.textContent).not.toContain(
      'Resultado não confirmado; aguardando conciliação',
    )
    expect(document.body.textContent).not.toContain('Pedido registrado. Aguardando')
    expect(
      [...document.querySelectorAll('button')].some(
        (item) => item.textContent?.trim() === 'Estornar',
      ),
    ).toBe(true)
  } finally {
    await act(async () => root.unmount())
    container.remove()
    globalThis.fetch = originalFetch
  }
}, 5000)
