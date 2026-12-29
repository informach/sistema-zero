import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { InvoiceDetail } from '../../src/lib/types'

GlobalRegistrator.register({ url: 'http://admin.test/admin/notas-fiscais' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { InvoiceDetailDialog } = await import(
  '../../src/app/admin/notas-fiscais/invoice-detail-dialog'
)
const id = '11111111-1111-4111-8111-111111111111'
const detail: InvoiceDetail = {
  invoice: {
    id,
    paymentId: '22222222-2222-4222-8222-222222222222',
    status: 'EMITTED',
    customer: { name: 'Responsável teste', email: 'test@example.invalid', document: '52998224725' },
    amountInCents: '3700',
    serviceDescription: 'Curso',
    guaranteeDays: 7,
    paidAt: '2026-12-01T12:00:00.000Z',
    scheduledFor: '2026-12-09T12:00:00.000Z',
    attempts: 1,
    lastError: null,
    skipReason: null,
    dpsSeries: '1',
    dpsNumber: '1',
    accessKey: '1'.repeat(50),
    competenceDate: '2026-12-01',
    ambiente: '2',
    emittedAt: '2026-12-09T12:00:00.000Z',
    cancelReason: null,
    cancelRequestedBy: null,
    cancelledAt: null,
    substitutesId: null,
    substitutedById: null,
    pdfStoredAt: null,
    emailSentAt: null,
    createdAt: '2026-12-01T12:00:00.000Z',
  },
  events: [],
}
const originalFetch = globalThis.fetch
const cleanup: Array<() => Promise<void>> = []
afterEach(async () => {
  for (const close of cleanup.splice(0)) await close()
  globalThis.fetch = originalFetch
})
const findButton = (element: HTMLElement, text: string) => {
  const button = [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)
  if (!button) throw new Error(`Missing button ${text}`)
  return button
}
async function mount(canWrite = true) {
  const writes: unknown[] = [],
    navigated: string[] = []
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const path = String(input)
      if ((init?.method ?? 'GET') === 'GET' && path === `/api/nfse/invoices/${id}`)
        return Response.json(detail)
      if (init?.method === 'POST' && path === `/api/nfse/invoices/${id}/substitute`) {
        writes.push(JSON.parse(String(init.body)))
        return Response.json({ id: '33333333-3333-4333-8333-333333333333' })
      }
      throw new Error(`Unexpected request ${path}`)
    },
    originalFetch,
  )
  const element = document.createElement('div')
  document.body.append(element)
  const root = createRoot(element)
  cleanup.push(async () => {
    await act(async () => root.unmount())
    element.remove()
  })
  await act(async () =>
    root.render(
      <InvoiceDetailDialog
        invoiceId={id}
        canWrite={canWrite}
        onClose={() => {}}
        onNavigate={(next) => navigated.push(next)}
        onChanged={async () => {}}
      />,
    ),
  )
  return { element, writes, navigated }
}

test('FAM72: ajustar só o valor exige escolha explícita, sem enviar valor nem alterar dados do comprador', async () => {
  const { element, writes, navigated } = await mount()
  await act(async () => findButton(element, 'Substituir').click())
  const submit = findButton(element, 'Emitir a nota nova')
  expect(submit.disabled).toBe(true)
  const checkbox = element.querySelector<HTMLInputElement>(
    'input[type="checkbox"][name="adjustToNetPaid"]',
  )
  expect(checkbox !== null).toBe(true)
  if (!checkbox) throw new Error('Missing explicit net adjustment')
  await act(async () => checkbox.click())
  expect(submit.disabled).toBe(false)
  expect(writes).toHaveLength(0)
  await act(async () => submit.click())
  expect(writes).toEqual([{ adjustToNetPaid: true }])
  expect(navigated).toEqual(['33333333-3333-4333-8333-333333333333'])
})

test('FAM72: leitura não apresenta ajuste ou ação de substituição', async () => {
  const { element, writes } = await mount(false)
  expect(
    [...element.querySelectorAll('button')].some((b) => b.textContent?.trim() === 'Substituir'),
  ).toBe(false)
  expect(element.querySelector('input[name="adjustToNetPaid"]') === null).toBe(true)
  expect(writes).toHaveLength(0)
})
