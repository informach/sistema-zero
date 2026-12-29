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
  expect(host.querySelector('[role=alert]')?.textContent).toContain(
    'Não deu para ler as suas assinaturas agora.',
  )
  const refresh = () => {
    const button = [...host.querySelectorAll('button')].find(
      // Na falha, o "Tentar de novo" da falha parcial (lote 7); com a lista, "Atualizar assinaturas".
      (b) => b.textContent === 'Atualizar assinaturas' || b.textContent === 'Tentar de novo',
    )
    if (!button) throw new Error('Missing refresh action')
    return button
  }
  await act(async () => refresh().click())
  expect(host.textContent).toContain('Não repita a cobrança')
  expect(host.textContent).toContain('Trocar o cartão')
  expect(host.textContent).not.toContain('Conferir regularização')
  await act(async () => refresh().click())
  expect(host.querySelector('[role=alert]')).not.toBeNull()
  expect(host.textContent).not.toContain('Trocar o cartão')
  expect(calls).toEqual(['GET', 'GET', 'GET'])
})

// Proposta Família, "Pausa mensal": cancelar a próxima renovação e lembrete em 30 ou 60 dias.
test('a família pausa o mensal com o lembrete escolhido e vê a data do lembrete', async () => {
  const calls: { url: string; method: string; body: unknown }[] = []
  let paused = false
  const base = {
    id: 'qa-family-monthly',
    status: 'ACTIVE',
    amountInCents: '29700',
    currency: 'BRL',
    card: { brand: 'visa', last4: '4242' },
    intervalMonths: 1,
    repeats: null,
    cyclesCompleted: 1,
    lastChargeAt: null,
    description: 'Sistema Zero Família',
    createdAt: '2026-11-20T12:00:00.000Z',
    canceledAt: null,
    pendingOperation: null,
    billing: { nextExecution: null, scheduleObservedAt: null, paidPeriod: null },
  }
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? 'GET'
      calls.push({
        url: String(input),
        method,
        body: init?.body ? JSON.parse(String(init.body)) : null,
      })
      if (method === 'POST') {
        paused = true
        return Response.json({
          subscription: base,
          reminder: { days: 60, remindAt: '2027-02-18T03:00:00.000Z' },
        })
      }
      return Response.json({
        items: [
          paused
            ? {
                ...base,
                status: 'CANCELED',
                canceledAt: '2026-12-04T15:00:00.000Z',
                cancelRequestedAt: '2026-12-04T15:00:00.000Z',
                pause: {
                  available: false,
                  reminder: { days: 60, remindAt: '2027-02-18T03:00:00.000Z' },
                },
              }
            : { ...base, cancelRequestedAt: null, pause: { available: true, reminder: null } },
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
  const buttons = () => [...document.querySelectorAll('button')]
  const open = buttons().find((b) => b.textContent === 'Pausar')
  if (!open) throw new Error('Missing pause action')
  await act(async () => open.click())
  expect(document.body.textContent).toContain(
    'O período já pago fica preservado. Confira a validade em Compras.',
  )
  expect(document.body.textContent).toContain('A pausa interrompe as renovações.')
  expect(document.body.textContent).toContain(
    'Para voltar, você precisa confirmar uma nova assinatura.',
  )
  const sixty = [...document.querySelectorAll<HTMLInputElement>('input[name=pause-days]')].find(
    (input) => input.value === '60',
  )
  if (!sixty) throw new Error('Missing 60 days option')
  await act(async () => sixty.click())
  const confirm = buttons()
    .filter((b) => b.textContent === 'Pausar')
    .at(-1)
  if (!confirm) throw new Error('Missing confirm action')
  await act(async () => confirm.click())
  expect(calls.filter((call) => call.method === 'POST')).toEqual([
    {
      url: '/api/payments/my/subscriptions/qa-family-monthly/pause',
      method: 'POST',
      body: { reminderDays: 60 },
    },
  ])
  expect(host.textContent).toContain('Lembrete por e-mail em 18/02/2027')
  expect(host.textContent).toContain('Nenhuma reativação automática.')
  expect(host.textContent).not.toContain('Aguarde a confirmação da operadora')
  expect(buttons().some((b) => b.textContent === 'Pausar')).toBe(false)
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
  expect(host.textContent).toContain('Cancelar a renovação')
  expect([...host.querySelectorAll('button')].some((b) => b.textContent === 'Pausar')).toBe(false)
})
