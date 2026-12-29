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

const base: PaymentRow = {
  id: '10000000-0000-4000-8000-000000000013',
  consumerId: 'funnel',
  version: 2,
  status: 'PAID',
  method: 'CREDIT_CARD',
  amountInCents: '29700',
  currency: 'BRL',
  description: 'Assinatura familiar',
  metadata: {},
  provider: 'EFI',
  providerPaymentId: '987',
  txid: null,
  failureReason: null,
  subscriptionId: null,
  expiresAt: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  paidAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
  customer: { name: 'Ana', email: 'ana@teste.invalid', document: '52998224725', phone: null },
  refundedAt: null,
  providerRefundId: null,
  refundOperation: null,
  guarantee: null,
}

async function open(payment: PaymentRow) {
  const originalFetch = globalThis.fetch
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0]) => {
      const url = new URL(String(input), 'http://admin.test')
      if (url.pathname === `/api/payments/transactions/${payment.id}`) return Response.json(payment)
      if (url.pathname === '/api/payments/transactions')
        return Response.json({ items: [payment], total: 1, limit: 50, offset: 0 })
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
  const listText = row.textContent ?? ''
  await act(async () => {
    row.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  })
  const refundButton = [...document.querySelectorAll('button')].some(
    (item) => item.textContent?.trim() === 'Estornar',
  )
  const text = document.body.textContent ?? ''
  await act(async () => root.unmount())
  container.remove()
  globalThis.fetch = originalFetch
  return { listText, refundButton, text }
}

test('MP-13: contestação a conferir mostra o motivo e não oferece outro estorno', async () => {
  const view = await open({
    ...base,
    chargebackReview: { observedAt: '2026-12-20T10:00:00.000Z', reason: 'CREDIT_LINKED' },
  })
  expect(view.listText).toContain('Contestação a conferir')
  expect(view.text).toContain('Esta venda financia um crédito que ainda não foi devolvido')
  expect(view.refundButton).toBe(false)
})

test('MP-13: venda contestada mostra a devolução da operadora e o acesso revogado', async () => {
  const view = await open({
    ...base,
    status: 'REFUNDED',
    refundedAt: '2026-12-20T10:00:00.000Z',
    chargeback: { observedAt: '2026-12-20T10:00:00.000Z' },
  })
  expect(view.listText).toContain('Contestada no cartão')
  expect(view.text).toContain('O acesso que esta venda concedeu foi revogado.')
  expect(view.refundButton).toBe(false)
})

test('sem contestação, a venda paga continua estornável', async () => {
  const view = await open(base)
  expect(view.refundButton).toBe(true)
  expect(view.text).not.toContain('Contestação no cartão')
})
