import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { act } from 'react'

// O `test-setup.ts` do pacote já registra o DOM (preload): aqui só se fixa a origem do adulto.
if (GlobalRegistrator.isRegistered)
  (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM?.setURL(
    'https://community.test/',
  )
else GlobalRegistrator.register({ url: 'https://community.test/' })
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { createRoot } = await import('react-dom/client')
const { SubscriptionsSection } = await import('../../src/app/(app)/conta/compras/purchases-client')
const { FamilyRenewalSection } = await import(
  '../../src/components/familia/account/family-renewal-section'
)
const { fireEvent } = await import('@testing-library/react')
const nativeFetch = globalThis.fetch
let dispose: (() => Promise<void>) | undefined
afterEach(async () => {
  await dispose?.()
  globalThis.fetch = nativeFetch
})

test('adulto distingue leitura indisponível, lista com pagamento incerto e atualização sem cobrar', async () => {
  const calls: string[] = []
  let read = 0
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe('/api/payments/my/subscriptions')
      calls.push(init?.method ?? 'GET')
      if (++read !== 2) return Response.json({ error: { code: 'QA_UNAVAILABLE' } }, { status: 503 })
      return Response.json({
        items: [
          {
            id: 'qa-subscription',
            status: 'ACTIVE',
            amountInCents: '9700',
            currency: 'BRL',
            card: { brand: 'visa', last4: '4242' },
            intervalMonths: 1,
            repeats: null,
            cyclesCompleted: 2,
            lastChargeAt: null,
            description: 'Comunidade dos Criadores (adultos)',
            createdAt: '2026-10-01T12:00:00.000Z',
            canceledAt: null,
            cancelRequestedAt: null,
            pendingOperation: { kind: 'RETRY', state: 'UNKNOWN' },
            billing: { nextExecution: null, scheduleObservedAt: null, paidPeriod: null },
          },
        ],
      })
    },
    { preconnect: nativeFetch.preconnect },
  )
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  dispose = async () => {
    await act(async () => root.unmount())
    host.remove()
  }
  await act(async () => root.render(<SubscriptionsSection />))
  expect(host.querySelector('[role=alert]')?.textContent).toContain('Não foi possível consultar')
  const refresh = () => {
    const button = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Atualizar assinaturas',
    )
    if (!button) throw new Error('Missing refresh action')
    return button
  }
  await act(async () => refresh().click())
  expect(host.textContent).toContain('Não repita a cobrança')
  expect(host.textContent).toContain('Alterar cartão')
  expect(host.textContent).not.toContain('Conferir regularização')
  await act(async () => refresh().click())
  expect(host.querySelector('[role=alert]')).not.toBeNull()
  expect(host.textContent).not.toContain('Alterar cartão')
  expect(calls).toEqual(['GET', 'GET', 'GET'])
})

// Proposta Família, "Pausa mensal": cancelar a próxima renovação e lembrete em 30 ou 60 dias.
test('a família interrompe a renovação mensal com lembrete em 60 dias e preserva o período pago', async () => {
  const calls: { url: string; method: string; body: unknown }[] = []
  const viewerId = '22222222-aaaa-4222-8222-222222222222'
  const familyId = '44444444-aaaa-4444-8444-444444444444'
  const target = {
    orderId: '66666666-aaaa-4666-8666-666666666666',
    chargeId: '77777777-aaaa-4777-8777-777777777777',
    subscriptionId: '88888888-aaaa-4888-8888-888888888888',
  }
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? 'GET'
      const url = String(input)
      const body = init?.body ? JSON.parse(String(init.body)) : null
      calls.push({
        url,
        method,
        body,
      })
      expect(method).toBe('POST')
      expect(new Headers(init?.headers).get('x-sz-viewer')).toBe(viewerId)
      if (url.endsWith('/familias'))
        return Response.json({
          families: [
            {
              familyId,
              createdAt: '2026-12-01T12:00:00.000Z',
              adults: [{ nickname: 'Você', isViewer: true }],
            },
          ],
          nextCursor: null,
        })
      if (url.endsWith('/contratos'))
        return Response.json({
          familyId,
          items: [
            {
              target,
              label: 'Sistema Zero Família mensal',
              paidUntil: '2027-01-01T12:00:00.000Z',
              status: 'renewing',
              pauseAvailable: true,
            },
          ],
          nextCursor: null,
        })
      if (url === '/api/familia/conta/renovacao/cancelar') {
        return Response.json({
          operationId: body.operationId,
          familyId,
          target,
          state: 'requested',
          requestedAt: '2026-12-11T12:00:00.000Z',
          completedAt: null,
          reminderDays: body.reminderDays,
        })
      }
      throw new Error(`Unexpected family renewal request: ${url}`)
    },
    { preconnect: nativeFetch.preconnect },
  )
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  dispose = async () => {
    await act(async () => root.unmount())
    host.remove()
  }
  await act(async () => root.render(<FamilyRenewalSection viewerId={viewerId} />))
  const buttons = () => [...document.querySelectorAll('button')]
  const reminder = host.querySelector<HTMLSelectElement>('select[id*="88888888"]')
  if (!reminder) throw new Error('Missing family reminder selection')
  await act(async () => fireEvent.change(reminder, { target: { value: '60' } }))
  const open = buttons().find((b) => b.textContent === 'Interromper renovação')
  if (!open) throw new Error('Missing family renewal action')
  await act(async () => open.click())
  expect(document.body.textContent).toContain('O acesso já pago continua até')
  expect(document.body.textContent).toContain('60 dias após o período pago')
  expect(document.body.textContent).toContain('Nada volta a cobrar sem uma nova contratação')
  const confirm = buttons().find((b) => b.textContent === 'Confirmar interrupção')
  if (!confirm) throw new Error('Missing confirm action')
  expect(confirm.disabled).toBe(true)
  const consent = document.querySelector<HTMLInputElement>('input[type="checkbox"]')
  if (!consent) throw new Error('Missing explicit family renewal confirmation')
  await act(async () => fireEvent.click(consent))
  await act(async () => confirm.click())
  expect(calls.filter((call) => call.url.endsWith('/cancelar'))).toEqual([
    {
      url: '/api/familia/conta/renovacao/cancelar',
      method: 'POST',
      body: {
        operationId: expect.any(String),
        familyId,
        target,
        confirmed: true,
        reminderDays: 60,
      },
    },
  ])
  expect(host.textContent).toContain('Pedido registrado. Acompanhe aqui a confirmação')
  expect(host.textContent).toContain('Interrupção em confirmação')
  expect(host.textContent).toContain('Período pago até')
  expect(buttons().some((b) => b.textContent === 'Interromper renovação')).toBe(false)
})

test('sem a pausa disponível (anual ou payments antigo), o botão não aparece', async () => {
  globalThis.fetch = Object.assign(
    async () =>
      Response.json({
        items: [
          {
            id: 'qa-annual',
            status: 'ACTIVE',
            amountInCents: '319000',
            currency: 'BRL',
            card: { brand: 'visa', last4: '4242' },
            intervalMonths: 12,
            repeats: null,
            cyclesCompleted: 1,
            lastChargeAt: null,
            description: 'Sistema Zero Família anual',
            createdAt: '2026-11-20T12:00:00.000Z',
            canceledAt: null,
            cancelRequestedAt: null,
            pendingOperation: null,
            billing: { nextExecution: null, scheduleObservedAt: null, paidPeriod: null },
          },
        ],
      }),
    { preconnect: nativeFetch.preconnect },
  )
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  dispose = async () => {
    await act(async () => root.unmount())
    host.remove()
  }
  await act(async () => root.render(<SubscriptionsSection />))
  expect(host.textContent).toContain('Cancelar assinatura')
  expect([...host.querySelectorAll('button')].some((b) => b.textContent === 'Pausar')).toBe(false)
})
