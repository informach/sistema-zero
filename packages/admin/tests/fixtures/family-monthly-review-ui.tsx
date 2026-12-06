import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type {
  FamilyRiderReviewItem,
  RecurringAmountReviewDetail,
  RecurringAmountReviewItem,
} from '@sistemazero/core/commerce/family-order'

GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  usePathname: () => '/admin/pagamentos/mensalidade-familia',
}))
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { MonthlyReviewClient } = await import(
  '../../src/app/admin/pagamentos/mensalidade-familia/monthly-review-client'
)

const SUBSCRIPTION = '33333333-3333-4333-8333-333333333333'
const amount: RecurringAmountReviewItem = {
  subscriptionId: SUBSCRIPTION,
  consumerId: 'funnel',
  key: 'rider:o:c:join:1',
  fromCents: 29700,
  toCents: 34690,
  itemName: 'Assinatura familiar + 1 criança extra',
  requestedAt: '2026-12-04T12:00:00.000Z',
  reviewedAt: '2026-12-04T12:01:00.000Z',
  note: 'Cobrança no meio da troca.',
  currentCents: 29700,
  subscriptionStatus: 'active',
  customerEmail: 'familia@example.invalid',
}
const rider = (overrides: Partial<FamilyRiderReviewItem> = {}): FamilyRiderReviewItem => ({
  orderId: '11111111-1111-4111-8111-111111111111',
  componentId: '22222222-2222-4222-8222-222222222222',
  familyId: '44444444-4444-4444-8444-444444444444',
  monthlyCents: 4990,
  direction: 'join',
  key: 'rider:o:c:join:2',
  subscriptionId: SUBSCRIPTION,
  note: 'A Efí respondeu outro valor.',
  joinedAt: null,
  leaveRequestedAt: null,
  updatedAt: '2026-12-04T12:00:00.000Z',
  ...overrides,
})
const detail: RecurringAmountReviewDetail = {
  change: amount,
  provider: { status: 'active', amountCents: 34690, nextExecution: '2027-01-04', newCharges: [] },
  canConfirm: true,
  canRestore: false,
}

const originalFetch = globalThis.fetch
const close: Array<() => Promise<void>> = []
const requests: { path: string; method: string; body: unknown }[] = []
let amounts: RecurringAmountReviewItem[]
let riders: FamilyRiderReviewItem[]
let failRiders: boolean
let paginated = false
let failMore = false
beforeEach(() => {
  requests.length = 0
  amounts = [amount]
  riders = [rider()]
  failRiders = false
  paginated = false
  failMore = false
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const path = String(input)
      const method = init?.method ?? 'GET'
      requests.push({
        path,
        method,
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      })
      const base = '/api/payments/mensalidade-familia'
      const url = new URL(path, 'https://admin.invalid')
      if (url.pathname === `${base}/payments`) {
        const cursor = url.searchParams.get('cursor')
        if (cursor && failMore)
          return Response.json(
            { error: { message: 'Página financeira indisponível QA' } },
            { status: 503 },
          )

        const offset = cursor ? Number(cursor.slice(1)) : 0
        const all = Array.from({ length: 101 }, (_, i) => ({
          ...amount,
          key: i === 100 ? 'last-101' : `page-${i}`,
        }))
        return Response.json({
          items: paginated ? all.slice(offset, offset + 50) : amounts,
          nextCursor: paginated && offset + 50 < all.length ? `c${offset + 50}` : null,
        })
      }
      if (url.pathname === `${base}/extras`) {
        if (failRiders)
          return Response.json({ error: { message: 'O funil não respondeu QA' } }, { status: 502 })
        const cursor = url.searchParams.get('after')
        const offset = cursor ? Number(JSON.parse(cursor).componentId.slice(-12)) + 1 : 0
        const all = Array.from({ length: 101 }, (_, i) =>
          rider({
            key: i === 100 ? 'last-101' : `page-${i}`,
            componentId: `22222222-2222-4222-8222-${String(i).padStart(12, '0')}`,
          }),
        )
        const last = all[offset + 24]
        return Response.json({
          items: paginated ? all.slice(offset, offset + 25) : riders,
          nextCursor:
            paginated && offset + 25 < all.length && last
              ? {
                  updatedAt: '2026-12-04T12:00:00.000001Z',
                  orderId: last.orderId,
                  componentId: last.componentId,
                }
              : null,
        })
      }
      if (path === `${base}/payments/${SUBSCRIPTION}`) return Response.json(detail)
      if (path === `${base}/payments/${SUBSCRIPTION}/resolve`) {
        amounts = []
        return Response.json(detail)
      }
      if (path === `${base}/extras/retry`)
        return Response.json({
          orderId: riders[0]!.orderId,
          componentId: riders[0]!.componentId,
          state: 'joining',
          note: null,
        })
      if (path === `${base}/extras/end`)
        return Response.json({
          orderId: riders[0]!.orderId,
          componentId: riders[0]!.componentId,
          state: 'ended',
          note: 'Encerrada pela equipe: x',
        })
      throw new Error(`Unexpected QA request ${method} ${path}`)
    },
    originalFetch,
  )
})
afterEach(async () => {
  for (const dispose of close.splice(0)) await dispose()
  globalThis.fetch = originalFetch
})

async function mount(canWrite = true) {
  const element = document.createElement('div')
  document.body.append(element)
  const root = createRoot(element)
  close.push(async () => {
    await act(async () => root.unmount())
    element.remove()
  })
  await act(async () => {
    root.render(<MonthlyReviewClient canWrite={canWrite} />)
  })
  return element
}
const buttons = (element: HTMLElement, start: string) =>
  [...element.querySelectorAll('button')].filter((item) =>
    item.textContent?.trim().startsWith(start),
  )
function button(element: HTMLElement, start: string) {
  const found = buttons(element, start)[0]
  if (!found) throw new Error(`Missing QA button ${start}`)
  return found
}
async function click(target: HTMLElement) {
  await act(async () => {
    target.click()
  })
}
async function type(target: HTMLTextAreaElement, value: string) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
    setter?.call(target, value)
    target.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
const writes = () => requests.filter((request) => request.method === 'POST')

test('quem só lê vê as duas filas sem nenhum botão de mudança', async () => {
  const element = await mount(false)
  expect(element.textContent).toContain('Só leitura.')
  expect(element.textContent).toContain('familia@example.invalid')
  expect(element.textContent).toContain('Entrando na mensalidade')
  expect(buttons(element, 'Conferir de novo').length).toBe(0)
  expect(buttons(element, 'Encerrar a extra').length).toBe(0)
  await click(button(element, 'Ler a Efí agora'))
  expect(element.textContent).toContain('A Efí cobra')
  expect(buttons(element, 'Fica o valor').length).toBe(0)
  expect(writes()).toHaveLength(0)
})

test('fechar no Payments exige ler a Efí e a nota, e manda a chave do item', async () => {
  riders = []
  const element = await mount()
  await click(button(element, 'Ler a Efí agora'))
  const confirm = button(element, 'Fica o valor novo')
  expect(confirm.disabled).toBe(true)
  expect(button(element, 'Fica o valor anterior').disabled).toBe(true)
  await type(element.querySelector('textarea')!, '  Conferi a cobrança na Efí.  ')
  expect(confirm.disabled).toBe(false)
  expect(button(element, 'Fica o valor anterior').disabled).toBe(true)
  await click(confirm)
  expect(writes()).toEqual([
    {
      path: `/api/payments/mensalidade-familia/payments/${SUBSCRIPTION}/resolve`,
      method: 'POST',
      body: {
        consumerId: 'funnel',
        key: amount.key,
        resolution: 'new_amount',
        note: 'Conferi a cobrança na Efí.',
      },
    },
  ])
  expect(element.textContent).toContain('Nenhuma mensalidade em revisão.')
})

test('extra presa na revisão da Efí espera; conferir de novo manda a mesma chave', async () => {
  riders = [rider({ key: amount.key })]
  let element = await mount()
  expect(element.textContent).toContain('Feche lá primeiro')
  expect(button(element, 'Conferir de novo').disabled).toBe(true)
  for (const dispose of close.splice(0)) await dispose()
  amounts = []
  requests.length = 0
  element = await mount()
  await click(button(element, 'Conferir de novo'))
  expect(writes()).toEqual([
    {
      path: '/api/payments/mensalidade-familia/extras/retry',
      method: 'POST',
      body: { orderId: riders[0]!.orderId, componentId: riders[0]!.componentId, key: amount.key },
    },
  ])
  expect(element.textContent).toContain('A criança extra vai entrar na mensalidade')
})

test('encerrar só aparece para a extra que nunca entrou e pede a nota', async () => {
  amounts = []
  riders = [
    rider(),
    rider({
      componentId: '55555555-5555-4555-8555-555555555555',
      direction: 'leave',
      joinedAt: '2026-11-01T12:00:00.000Z',
      key: 'rider:o:d:leave:3',
    }),
  ]
  const element = await mount()
  expect(buttons(element, 'Encerrar a extra').length).toBe(1)
  await click(button(element, 'Encerrar a extra'))
  const end = button(element, 'Confirmar o encerramento')
  expect(end.disabled).toBe(true)
  await type(element.querySelector('textarea')!, 'A Efí nunca cobrou esta extra.')
  await click(end)
  expect(writes()).toEqual([
    {
      path: '/api/payments/mensalidade-familia/extras/end',
      method: 'POST',
      body: {
        orderId: riders[0]!.orderId,
        componentId: riders[0]!.componentId,
        key: riders[0]!.key,
        note: 'A Efí nunca cobrou esta extra.',
      },
    },
  ])
})

test('fila que não carrega diz o motivo, sem fingir que está vazia', async () => {
  failRiders = true
  const element = await mount()
  expect(element.textContent).toContain('O funil não respondeu QA')
  expect(element.textContent?.includes('Nenhuma criança extra em conferência.')).toBe(false)
})

test('continuação explícita nas duas filas, sem fetch-all; erro mantém página anterior', async () => {
  paginated = true
  const element = await mount(false)
  expect(requests.filter((r) => r.method === 'GET')).toHaveLength(2)
  expect(element.textContent).not.toContain('last-101')
  failMore = true
  await click(button(element, 'Carregar mais mensalidades'))
  expect(element.textContent).toContain('Página financeira indisponível QA')
  expect(element.textContent).toContain('page-0')
  failMore = false
  await click(button(element, 'Carregar mais mensalidades'))
  expect(element.textContent).not.toContain('last-101')
  await click(button(element, 'Carregar mais mensalidades'))
  for (let i = 0; i < 4; i++) await click(button(element, 'Carregar mais extras'))
  expect(requests.some((r) => r.path.includes('cursor=c50'))).toBe(true)
  expect(requests.some((r) => r.path.includes('after='))).toBe(true)
  expect(element.textContent).toContain('last-101')
  expect(buttons(element, 'Carregar mais').length).toBe(0)
})
