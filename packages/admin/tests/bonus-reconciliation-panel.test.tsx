import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { BonusReconciliationView } from '@sistemazero/core/referrals/bonus-reconciliation'

if (typeof document === 'undefined') GlobalRegistrator.register()
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { BonusReconciliationPanel, bonusMoney, canRecordBonusPayment } = await import(
  '../src/app/admin/embaixadores/bonus-reconciliation-panel'
)
const close: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const cleanup of close.splice(0)) await cleanup()
})
const view: BonusReconciliationView = {
  originalBonusCents: 26000,
  effectiveBonusCents: 13000,
  paidBonusCents: 26000,
  contractualOutstandingCents: 13000,
  settledCents: 0,
  reviewState: 'ready',
  paidAmountKind: 'recorded',
  ledgerVersion: '7',
  asOf: new Date().toISOString(),
}

test('actual React statement separates original/net/paid and contractual balance; unknown is never displayed as zero', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  close.push(async () => {
    await act(async () => root.unmount())
    host.remove()
  })
  await act(async () =>
    root.render(
      <BonusReconciliationPanel
        id="00000000-0000-4000-8000-000000000001"
        status="paid"
        onClose={() => {}}
        onChanged={() => {}}
        get={async () => ({ reconciliation: view, unresolvedRefundIds: [], entries: [] })}
        send={async () => {
          throw new Error('no auto effect')
        }}
      />,
    ),
  )
  expect(host.textContent?.includes('Diferença contratual restante')).toBe(true)
  expect(host.textContent?.replace(/\s/g, ' ').includes('R$ 130,00')).toBe(true)
  expect(host.textContent?.replace(/\s/g, ' ').includes('R$ 260,00')).toBe(true)
  expect(host.textContent?.includes('descontos automáticos')).toBe(true)
  expect(bonusMoney(null)).toBe('Em conferência')
  expect(canRecordBonusPayment(view, 'paid')).toBe(false)
  expect(canRecordBonusPayment({ ...view, paidBonusCents: null }, 'pending')).toBe(false)
  expect(canRecordBonusPayment({ ...view, paidBonusCents: null }, 'eligible')).toBe(true)
})
test('lost ACK retries the identical auditable settlement; no automatic action on load', async () => {
  const calls: { path: string; body: unknown }[] = []
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  close.push(async () => {
    await act(async () => root.unmount())
    host.remove()
  })
  await act(async () =>
    root.render(
      <BonusReconciliationPanel
        id="00000000-0000-4000-8000-000000000001"
        status="paid"
        onClose={() => {}}
        onChanged={() => {}}
        get={async () => ({ reconciliation: view, unresolvedRefundIds: [], entries: [] })}
        send={async (path, _method, body) => {
          calls.push({ path, body })
          throw { status: 503 }
        }}
      />,
    ),
  )
  expect(calls.length).toBe(0)
  const inputs = host.querySelectorAll('input')
  const reference = inputs.item(0)
  const amount = inputs.item(1)
  if (!reference || !amount) throw new Error('inputs missing')
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
  if (!setter) throw new Error('native input setter missing')
  await act(async () => {
    setter.call(reference, 'Acordo externo documentado')
    reference.dispatchEvent(new Event('input', { bubbles: true }))
    setter.call(amount, '130,00')
    amount.dispatchEvent(new Event('input', { bubbles: true }))
  })
  const settle = [...host.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('acerto contratual já concluído'),
  )
  if (!settle) throw new Error('settle button missing')
  await act(async () => settle.click())
  const retry = [...host.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('mesmo ato pendente'),
  )
  if (!retry) throw new Error('retry button missing')
  await act(async () => retry.click())
  expect(calls.length).toBe(2)
  expect(calls[0]).toEqual(calls[1])
  expect(calls[0]?.path.endsWith('/settle')).toBe(true)
})
