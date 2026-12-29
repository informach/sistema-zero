import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/',
  )
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { TestAccountToggle, exclusionFor, exclusionsFor } = await import(
  '../src/components/admin/test-account-toggle'
)

/** "Conta de teste" (melhoria do admin, Lote 12). */
const ACCOUNT = '11111111-1111-4111-8111-111111111111'
const originalFetch = globalThis.fetch
const marca = {
  id: '22222222-2222-4222-8222-222222222222',
  accountUserId: null,
  email: 'mariana@exemplo.com',
  reason: 'Conta da equipe',
  markedBy: { userId: ACCOUNT, name: 'Helena' },
  markedAt: '2026-12-01T12:00:00.000Z',
}

const sent: { url: string; method: string; body: unknown }[] = []
function stub(exclusions: unknown[]) {
  sent.length = 0
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    if (init?.method && init.method !== 'GET')
      sent.push({ url, method: init.method, body: JSON.parse(String(init.body ?? 'null')) })
    return Promise.resolve(
      new Response(JSON.stringify(init?.method === 'POST' ? marca : { exclusions }), {
        status: init?.method === 'POST' ? 201 : 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
}

async function montar(props: {
  accountUserId: string | null
  email: string | null
  canWrite: boolean
}) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<TestAccountToggle {...props} />))
  for (let i = 0; i < 6; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  return { container, root }
}

function buttonNamed(name: string) {
  return [...document.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === name,
  ) as HTMLButtonElement
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('conta de teste', () => {
  test('acha a marcação pela conta ou pelo e-mail, sem diferenciar maiúsculas', () => {
    expect(exclusionFor([marca], { accountUserId: null, email: 'Mariana@Exemplo.com' })).toBe(marca)
    expect(exclusionFor([marca], { accountUserId: ACCOUNT, email: null })).toBeNull()
    // Marcada pela conta e pelo e-mail: as duas marcações valem (e as duas saem ao desmarcar).
    const pelaConta = { ...marca, id: crypto.randomUUID(), accountUserId: ACCOUNT, email: null }
    expect(
      exclusionsFor([marca, pelaConta], { accountUserId: ACCOUNT, email: 'mariana@exemplo.com' }),
    ).toHaveLength(2)
  })

  test('marcada: mostra quem marcou e o motivo; quem só lê vê o Desmarcar apagado', async () => {
    stub([marca])
    const { container, root } = await montar({
      accountUserId: ACCOUNT,
      email: 'mariana@exemplo.com',
      canWrite: false,
    })
    expect(container.textContent).toContain('Conta de teste')
    expect(container.textContent).toContain('Marcada por Helena')
    expect(container.textContent).toContain('Conta da equipe')
    expect(buttonNamed('Desmarcar').disabled).toBe(true)
    expect(container.textContent).toContain('Só a administração marca contas de teste.')
    await act(async () => root.unmount())
  })

  test('a administração marca com o motivo, pela conta e pelo e-mail', async () => {
    stub([])
    const { container, root } = await montar({
      accountUserId: ACCOUNT,
      email: 'mariana@exemplo.com',
      canWrite: true,
    })
    expect(container.textContent).toContain('Esta conta entra nos números de negócio.')
    await act(async () => buttonNamed('Marcar como conta de teste').click())
    const motivo = container.querySelector('#conta-teste-motivo') as HTMLInputElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setter?.call(motivo, 'Conta da equipe')
      motivo.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => buttonNamed('Marcar').click())
    for (let i = 0; i < 4; i += 1)
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
    expect(sent).toEqual([
      {
        url: '/api/admin/business/exclusions',
        method: 'POST',
        body: { accountUserId: ACCOUNT, email: 'mariana@exemplo.com', reason: 'Conta da equipe' },
      },
    ])
    await act(async () => root.unmount())
  })
})
