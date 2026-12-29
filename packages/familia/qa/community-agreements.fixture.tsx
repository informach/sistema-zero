import { afterEach, beforeEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { COMMUNITY_AGREEMENT } from '@sistemazero/core/community-agreements'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { CommunityAgreements } from '../src/components/familia/community/channel-look'
import { CommunityAgreementPanel } from '../src/components/familia/community/community-agreement-panel'
import { useCommunityAgreement } from '../src/components/familia/community/use-community-agreement'

if (typeof document === 'undefined') GlobalRegistrator.register()
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const original = globalThis.fetch
let calls: { method: string; body: Record<string, unknown> | null }[] = [],
  status = 200,
  accepted = false,
  wrongReceipt = false,
  wrongVersion = false,
  deferred: ((response: Response) => void) | undefined,
  delay = false
beforeEach(() => {
  calls = []
  status = 200
  accepted = false
  wrongReceipt = false
  wrongVersion = false
  deferred = undefined
  delay = false
  globalThis.fetch = Object.assign(
    async (_input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? 'GET',
        body = typeof init?.body === 'string' ? JSON.parse(init.body) : null
      calls.push({ method, body })
      if (method === 'POST' && delay)
        return new Promise<Response>((r) => {
          deferred = r
        })
      if (method === 'POST') accepted = true
      const receipt = accepted
        ? {
            operationId: wrongReceipt ? randomUUID() : (body?.operationId ?? randomUUID()),
            version: COMMUNITY_AGREEMENT.version,
            documentHash: COMMUNITY_AGREEMENT.documentHash,
            acceptedAt: new Date().toISOString(),
          }
        : null
      return Response.json(
        status === 200
          ? {
              document: wrongVersion
                ? { ...COMMUNITY_AGREEMENT, version: 'future-version' }
                : COMMUNITY_AGREEMENT,
              receipt,
            }
          : { error: { code: 'UNAVAILABLE' } },
        { status },
      )
    },
    { preconnect: original.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = original
  document.body.innerHTML = ''
})
async function mount(enabled = true) {
  let value: ReturnType<typeof useCommunityAgreement> | undefined
  const div = document.createElement('div')
  document.body.append(div)
  const root = createRoot(div)
  function Probe() {
    value = useCommunityAgreement(enabled, 'adult-community:viewer')
    return (
      <>
        <CommunityAgreements />
        <CommunityAgreementPanel
          phase={value.phase}
          onAccept={() => void value?.accept()}
          onRetry={() => void value?.refresh()}
        />
        <output data-ready={value.canParticipate} />
      </>
    )
  }
  await act(async () => root.render(<Probe />))
  const current = () => {
    if (!value) throw new Error('Hook ausente')
    return value
  }
  const close = async () => {
    await act(async () => root.unmount())
  }
  return { div, current, close }
}
async function waitFor(check: () => boolean) {
  const limit = Date.now() + 2000
  while (!check() && Date.now() < limit)
    await act(async () => {
      await Bun.sleep(5)
    })
  expect(check()).toBe(true)
}
test('primeira participação só após checkbox, texto canônico completo e ACK próprio', async () => {
  const p = await mount()
  try {
    await waitFor(() => p.current().phase === 'required')
    for (const line of COMMUNITY_AGREEMENT.text.split('\n'))
      expect(p.div.textContent).toContain(line)
    const button = p.div.querySelector('button'),
      checkbox = p.div.querySelector('input')
    expect(button?.disabled).toBe(true)
    expect(p.current().canParticipate).toBe(false)
    if (!checkbox || !button) throw new Error('Controles ausentes')
    await act(async () => checkbox.click())
    expect(button.disabled).toBe(false)
    await act(async () => button.click())
    await waitFor(() => p.current().phase === 'accepted')
    expect(p.current().canParticipate).toBe(true)
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1)
    expect(Object.keys(calls.find((c) => c.method === 'POST')?.body ?? {}).sort()).toEqual([
      'documentHash',
      'operationId',
      'version',
    ])
  } finally {
    await p.close()
  }
})
test('erro de fonte e ACK de outra operação não viram aceite', async () => {
  wrongVersion = true
  const p = await mount()
  try {
    await waitFor(() => p.current().phase === 'unavailable')
    expect(p.current().canParticipate).toBe(false)
    wrongVersion = false
    status = 503
    await act(async () => p.current().refresh())
    expect(p.current().phase).toBe('unavailable')
    status = 200
    await act(async () => p.current().refresh())
    await waitFor(() => p.current().phase === 'required')
    wrongReceipt = true
    await act(async () => p.current().accept())
    await waitFor(() => p.current().phase === 'unavailable')
    expect(p.current().canParticipate).toBe(false)
  } finally {
    await p.close()
  }
})
test('troca de sessão invalida ACK tardio; som em outra aba não invalida sessão', async () => {
  const p = await mount()
  try {
    await waitFor(() => p.current().phase === 'required')
    await act(async () => window.dispatchEvent(new StorageEvent('storage', { key: 'sound' })))
    expect(p.current().phase).toBe('required')
    delay = true
    await act(async () => {
      void p.current().accept()
      await Bun.sleep(1)
    })
    await waitFor(() => Boolean(deferred))
    await act(async () => window.dispatchEvent(new Event('sz:session-changed')))
    expect(p.current().phase).toBe('session_changed')
    const command = calls.find((c) => c.method === 'POST')?.body
    await act(async () => {
      deferred?.(
        Response.json({
          document: COMMUNITY_AGREEMENT,
          receipt: { ...command, acceptedAt: new Date().toISOString() },
        }),
      )
      await Bun.sleep(1)
    })
    expect(p.current().phase).toBe('session_changed')
    expect(p.current().canParticipate).toBe(false)
  } finally {
    await p.close()
  }
})
test('outros espaços não pedem aceite nem fazem RPC', async () => {
  const p = await mount(false)
  try {
    expect(p.current().canParticipate).toBe(true)
    expect(calls).toHaveLength(0)
  } finally {
    await p.close()
  }
})
