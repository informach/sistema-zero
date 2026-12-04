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
const { CaixaClient } = await import('../src/app/admin/caixa/caixa-client')
const { buildCaixa } = await import('../src/lib/caixa')

const originalFetch = globalThis.fetch
const HELENA = { userId: '11111111-1111-4111-8111-111111111111', name: 'Helena' }
const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
const NOW = new Date()
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString()

function caixa(failed = false) {
  const view = buildCaixa({
    sources: [
      {
        id: 'estudio',
        label: 'Projetos do Estúdio',
        queue: 'projetos',
        state: 'ok',
        total: 4,
        items: [
          {
            key: 'projetos:estudio:b1:p1',
            queue: 'projetos',
            origin: 'estudio',
            title: 'Corrida no castelo · Aula 3',
            who: 'Raio Azul',
            audience: 'kids',
            openedAt: hoursAgo(2),
            href: '/admin/professor/entregas?abrir=p1%3Ab1',
            accountId: '44444444-4444-4444-8444-444444444444',
          },
        ],
      },
      {
        id: 'atendimento',
        label: 'Atendimento',
        queue: 'ajuda',
        state: 'ok',
        total: null,
        items: [
          {
            key: 'ajuda:chamado:tk-1',
            queue: 'ajuda',
            origin: 'atendimento',
            title: 'Não consigo entrar no Kids do Theo',
            who: 'Mariana',
            audience: null,
            openedAt: hoursAgo(30),
            href: 'https://atendimento.test/tickets/tk-1',
            external: true,
          },
        ],
      },
      {
        id: 'recados',
        label: 'Recados',
        queue: 'recados',
        state: failed ? 'error' : 'ok',
        total: null,
        items: [],
      },
    ],
    queues: [
      {
        key: 'projetos',
        label: 'Projetos e revisões',
        owner: JULIO,
        substitute: HELENA,
        deadlineHours: 72,
        updatedBy: HELENA,
        updatedAt: NOW.toISOString(),
      },
      {
        key: 'ajuda',
        label: 'Ajuda',
        owner: HELENA,
        substitute: JULIO,
        deadlineHours: 24,
        updatedBy: HELENA,
        updatedAt: NOW.toISOString(),
      },
    ],
    absences: [],
    assignments: [],
    now: NOW,
  })
  return { ...view, help: { awaitingTeam: 2, oldestAt: hoursAgo(5) }, teamConfigPartial: false }
}

function stub(body: unknown) {
  const calls: { url: string; method: string; body: unknown }[] = []
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    calls.push({
      url,
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    })
    const payload = url.startsWith('/api/admin/caixa/fatos')
      ? { familyId: null, facts: [] }
      : url.startsWith('/api/team/members')
        ? {
            members: [HELENA, JULIO].map((person) => ({
              ...person,
              active: true,
              plannedHours: 24,
              reserveHours: 6,
              updatedBy: HELENA,
              updatedAt: NOW.toISOString(),
            })),
          }
        : url.startsWith('/api/team/assignments')
          ? {
              itemKey: 'x',
              queue: 'projetos',
              assignee: HELENA,
              assignedBy: HELENA,
              assignedAt: '',
            }
          : body
    return Promise.resolve(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
  return calls
}

async function montar(userId = HELENA.userId) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () =>
    root.render(<CaixaClient currentUser={{ id: userId, role: 'staff', admin: false }} />),
  )
  for (let i = 0; i < 4; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  return { container, root }
}

const tab = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll('[role="tab"]')].find((node) =>
    node.textContent?.startsWith(label),
  ) as HTMLButtonElement

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Caixa', () => {
  test('abas com contagem, itens pelo prazo e o primeiro aberto no painel', async () => {
    stub(caixa())
    const { container, root } = await montar()
    expect(tab(container, 'Tudo').textContent).toBe('Tudo5')
    expect(tab(container, 'Projetos e revisões').textContent).toContain('4')
    const rows = [...container.querySelectorAll('ul[aria-label="Itens da Caixa"] button')]
    // O chamado vence antes (24 h, aberto há 30 h): vem primeiro.
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Não consigo entrar'),
      expect.stringContaining('Corrida no castelo'),
    ])
    const panel = container.querySelector('[aria-label="Item aberto"]') as HTMLElement
    expect(panel.textContent).toContain('Responder no Atendimento')
    const external = panel.querySelector('a[target="_blank"]') as HTMLAnchorElement
    expect(external.getAttribute('href')).toBe('https://atendimento.test/tickets/tk-1')
    expect(external.getAttribute('rel')).toBe('noopener noreferrer')
    await act(async () => root.unmount())
  })

  test('"Comigo" mostra só o que está com a pessoa; a aba Ajuda conta os pedidos dos Recados', async () => {
    stub(caixa())
    const { container, root } = await montar(JULIO.userId)
    const dono = container.querySelector('#caixa-dono') as HTMLSelectElement
    await act(async () => {
      dono.value = 'meus'
      dono.dispatchEvent(new Event('change', { bubbles: true }))
    })
    const rows = [...container.querySelectorAll('ul[aria-label="Itens da Caixa"] button')]
    expect(rows).toHaveLength(1)
    expect(rows[0]?.textContent).toContain('Corrida no castelo')
    await act(async () => tab(container, 'Ajuda').click())
    expect(container.textContent).toContain(
      '2 pedidos de ajuda das crianças esperam a equipe e já estão na fila de Recados',
    )
    await act(async () => root.unmount())
  })

  test('passar o item manda a chave, a fila e a pessoa do cadastro', async () => {
    const calls = stub(caixa())
    const { container, root } = await montar()
    const rows = [...container.querySelectorAll('ul[aria-label="Itens da Caixa"] button')]
    await act(async () => (rows[1] as HTMLButtonElement).click())
    const select = container.querySelector('#caixa-passar') as HTMLSelectElement
    await act(async () => {
      select.value = HELENA.userId
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    const passar = [...container.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Passar',
    ) as HTMLButtonElement
    await act(async () => passar.click())
    const put = calls.find((call) => call.method === 'PUT')
    expect(put?.url).toBe('/api/team/assignments')
    expect(put?.body).toEqual({
      itemKey: 'projetos:estudio:b1:p1',
      queue: 'projetos',
      assignee: HELENA,
    })
    // "Abrir a família" leva à família da conta responsável.
    const familia = [...container.querySelectorAll('a')].find(
      (a) => a.textContent?.trim() === 'Abrir a família',
    )
    expect(familia?.getAttribute('href')).toBe(
      '/admin/familias/conta/44444444-4444-4444-8444-444444444444',
    )
    await act(async () => root.unmount())
  })

  test('fonte fora vira aviso com o nome dela e o número da fila ganha um "+"', async () => {
    stub(caixa(true))
    const { container, root } = await montar()
    expect(container.querySelector('[role="status"]')?.textContent).toContain(
      'Não carregou: Recados.',
    )
    expect(tab(container, 'Recados').textContent).toBe('Recados0+')
    await act(async () => root.unmount())
  })
})
