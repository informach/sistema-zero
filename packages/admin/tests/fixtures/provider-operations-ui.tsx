import { afterEach, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ProviderOperationsReview } = await import(
  '../../src/app/admin/pagamentos/operacoes/provider-operations-review'
)
const id = '550e8400-e29b-41d4-a716-446655440000'
const notification = {
  kind: 'NOTIFICATION',
  id,
  provider: 'EFI',
  state: 'REVIEW',
  requestedVersion: '9007199254740993',
  completedVersion: '0',
  attempts: 1,
  lastReason: 'SOURCE_MISSING',
  lastReceivedAt: '2026-11-30T12:00:00.000Z',
  lastAttemptAt: null,
  lastFinishedAt: null,
  nextAttemptAt: null,
  leaseUntil: null,
}
type Call = { url: string; method: string; body: unknown }
const originalFetch = globalThis.fetch
let root: ReturnType<typeof createRoot> | null = null
const calls: Call[] = []
let listFails = false,
  writeFails = false,
  writeGate: Promise<void> | null = null
function mockFetch() {
  calls.length = 0
  listFails = false
  writeFails = false
  writeGate = null
  globalThis.fetch = (async (url: string | URL | Request, options?: RequestInit) => {
    const path = String(url),
      method = options?.method ?? 'GET'
    calls.push({ url: path, method, body: options?.body ? JSON.parse(String(options.body)) : null })
    if (method === 'POST') {
      await writeGate
      if (writeFails) throw new Error('Network unavailable')
      return Response.json({ receiptId: id, requestedVersion: '9007199254740994' })
    }
    if (listFails)
      return Response.json(
        { error: { code: 'UPSTREAM_ERROR', message: 'Unavailable' } },
        { status: 502 },
      )
    const query = new URL(path, 'https://admin.example.invalid').searchParams
    return Response.json({
      items: query.get('kind') === 'NOTIFICATION' ? [notification] : [],
      total: query.get('kind') === 'NOTIFICATION' ? 1 : 0,
      limit: 20,
      offset: Number(query.get('offset') ?? '0'),
    })
  }) as typeof fetch
}
const flush = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
async function mount(canWrite = true) {
  const container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  await act(async () => root!.render(<ProviderOperationsReview canWrite={canWrite} />))
  await flush()
}
const button = () =>
  document.querySelector<HTMLButtonElement>(
    `button[aria-label="Pedir nova conferência do aviso ${id}"]`,
  )!
afterEach(async () => {
  await act(async () => root?.unmount())
  root = null
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})
test('separate empty/read-error states and readable status, without tokens or raw reason codes', async () => {
  mockFetch()
  await mount()
  expect(document.body.textContent).toContain('Nenhuma compra com resposta de envio pendente.')
  expect(document.body.textContent).toContain('A compra deste aviso ainda não foi localizada.')
  expect(document.body.textContent).not.toContain('SOURCE_MISSING')
  listFails = true
  const refresh = document.querySelector<HTMLButtonElement>(
    'button[aria-label="Atualizar avisos recebidos"]',
  )!
  await act(async () => refresh.click())
  await flush()
  expect(document.querySelector('[role="alert"]')?.textContent).toContain(
    'As conferências não carregaram',
  )
  expect(document.body.textContent).not.toContain('Nenhum aviso pendente')
})
test('staff reads but cannot request another bank read', async () => {
  mockFetch()
  await mount(false)
  expect(button().disabled).toBe(true)
  expect(document.body.textContent).toContain('Só leitura.')
  await act(async () => button().click())
  expect(calls.some((call) => call.method === 'POST')).toBe(false)
})
test('double click makes one exact read request and refreshes instead of resending after uncertain result', async () => {
  mockFetch()
  await mount()
  let release!: () => void
  writeGate = new Promise<void>((resolve) => {
    release = resolve
  })
  writeFails = true
  const action = button()
  await act(async () => {
    action.click()
    action.click()
  })
  expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1)
  expect(button().disabled).toBe(true)
  const posted = calls.find((call) => call.method === 'POST')!
  expect(posted.url).toBe(`/api/payments/creation-review/notifications/${id}/recheck`)
  expect(posted.body).toMatchObject({ expectedVersion: '9007199254740993' })
  expect(Object.keys(posted.body as object).sort()).toEqual(['expectedVersion', 'requestId'])
  await act(async () => release())
  await flush()
  expect(document.body.textContent).toContain('Não foi possível confirmar o pedido.')
  expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1)
  expect(
    calls.filter((call) => call.method === 'GET' && call.url.includes('NOTIFICATION')).length,
  ).toBe(2)
})
