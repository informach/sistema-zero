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
const { PlatformProvider } = await import('../src/components/admin/platform-provider')
const { FamiliasClient } = await import('../src/app/admin/familias/familias-client')
const { FamiliaClient } = await import('../src/app/admin/familias/[familyId]/familia-client')

const FAMILY = '11111111-1111-4111-8111-111111111111'
const MARIANA = '22222222-2222-4222-8222-222222222222'
const THEO = '33333333-3333-4333-8333-333333333333'
const originalFetch = globalThis.fetch

const detail = {
  familyId: FAMILY,
  state: 'active',
  createdAt: '2026-01-10T12:00:00.000Z',
  guardians: [
    {
      userId: MARIANA,
      name: 'Mariana Almeida',
      email: 'mariana@exemplo.com',
      permissions: ['manage_family', 'manage_billing'],
      principal: true,
      since: '2026-01-10T12:00:00.000Z',
    },
  ],
  children: [{ profileId: THEO, name: 'Theo', nickname: 'Raio Azul', ageYears: 9 }],
  devices: [
    {
      deviceId: '44444444-4444-4444-8444-444444444444',
      createdAt: '2026-02-01T12:00:00.000Z',
      expiresAt: '2099-06-01T12:00:00.000Z',
      retiredAt: null,
      profiles: [
        {
          profileId: THEO,
          name: 'Theo',
          label: 'Tablet da sala',
          lastUsedAt: null,
          revokedAt: new Date(Date.now() - 3_600_000).toISOString(),
        },
      ],
    },
  ],
}

function stub(routes: Record<string, unknown>) {
  const asked: string[] = []
  globalThis.fetch = ((input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input)
    asked.push(url)
    const key = Object.keys(routes).find((prefix) => url.startsWith(prefix))
    return Promise.resolve(
      new Response(JSON.stringify(key ? routes[key] : {}), {
        status: key ? 200 : 404,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
  return asked
}

async function montar(node: React.ReactElement) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () =>
    root.render(<PlatformProvider initialPlatform="kids">{node}</PlatformProvider>),
  )
  for (let i = 0; i < 6; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  return { container, root }
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Famílias', () => {
  test('a busca mostra a família pelo titular, os responsáveis e as crianças com idade', async () => {
    const asked = stub({ '/api/familias': { items: [detail], total: 1 } })
    const { container, root } = await montar(<FamiliasClient />)
    const link = container.querySelector(`a[href="/admin/familias/${FAMILY}"]`)
    expect(link?.textContent).toBe('Família de Mariana Almeida')
    expect(container.textContent).toContain('mariana@exemplo.com')
    expect(container.textContent).toContain('Raio Azul, 9 anos')
    expect(asked[0]).toBe('/api/familias?limit=20&offset=0')
    await act(async () => root.unmount())
  })

  test('a ficha junta pessoas, aparelho, o que aconteceu, acesso, crédito e atendimento', async () => {
    stub({
      [`/api/familias/${FAMILY}/acesso`]: {
        truncated: false,
        sources: [
          {
            kind: 'purchase',
            id: '55555555-5555-4555-8555-555555555555',
            state: 'active',
            profileCapacity: 2,
            updatedAt: '2026-02-01T12:00:00.000Z',
            ending: null,
          },
        ],
        allocations: [],
      },
      [`/api/familias/${FAMILY}`]: detail,
      '/api/payments/transactions': { items: [], total: 0, limit: 10, offset: 0 },
      [`/api/familias/creditos/${MARIANA}`]: {
        accountId: MARIANA,
        balances: [{ consumerId: 'funnel', availableCents: 19700, reservedCents: 0 }],
      },
      '/api/admin/referrals/acquisitions': { items: [] },
      '/api/familias/atendimento': {
        tickets: [
          {
            id: 't1',
            subject: 'Não consigo entrar no Kids do Theo',
            status: 'open',
            createdAt: '2026-03-03T10:00:00.000Z',
          },
        ],
      },
      [`/api/access-rights/profiles/${THEO}`]: {
        profileId: THEO,
        sources: [],
        grants: [],
        allocations: [],
        works: [],
        decisions: [],
      },
    })
    const { container, root } = await montar(
      <FamiliaClient familyId={FAMILY} canWrite helpdeskAppUrl="https://atendimento.test" />,
    )
    const text = (container.textContent ?? '').replace(/ /g, ' ')
    expect(container.querySelector('h1')?.textContent).toBe('Família de Mariana Almeida')
    expect(text).toContain('Titular')
    expect(text).toContain('Cuida da família · Cuida dos pagamentos')
    expect(text).toContain('Raio Azul (Theo)')
    expect(text).toContain('Theo foi desligado do aparelho "Tablet da sala"')
    expect(text).toContain('Compra')
    expect(text).toContain('até 2 crianças')
    expect(text).toContain('Crédito disponível: R$ 197,00')
    expect(text).toContain('Não consigo entrar no Kids do Theo')
    const ticket = container.querySelector('a[href="https://atendimento.test/tickets/t1"]')
    expect(ticket?.getAttribute('target')).toBe('_blank')
    // Conceder e revogar ficam na ficha (por criança, dentro do "fontes e concessões").
    expect(text).toContain('Raio Azul: fontes e concessões')
    expect(text).toContain('Linha do tempo')
    await act(async () => root.unmount())
  })

  test('quem só lê vê a faixa e o "Conceder curso" apagado', async () => {
    stub({
      [`/api/familias/${FAMILY}/acesso`]: { truncated: false, sources: [], allocations: [] },
      [`/api/familias/${FAMILY}`]: { ...detail, devices: [] },
      '/api/payments/transactions': { items: [], total: 0, limit: 10, offset: 0 },
      [`/api/familias/creditos/${MARIANA}`]: { accountId: MARIANA, balances: [] },
      '/api/admin/referrals/acquisitions': { items: [] },
      '/api/familias/atendimento': { tickets: [] },
    })
    const { container, root } = await montar(
      <FamiliaClient familyId={FAMILY} canWrite={false} helpdeskAppUrl={null} />,
    )
    expect(container.querySelector('[role="note"]')?.textContent).toContain('Só leitura')
    const conceder = [...container.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Conceder curso',
    ) as HTMLButtonElement
    expect(conceder.disabled).toBe(true)
    await act(async () => root.unmount())
  })
})
