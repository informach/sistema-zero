import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { Capacidade } = await import('../src/app/admin/conteudo/multiplayer/capacidade')
const { MultiplayerCostCard } = await import('../src/app/admin/ia/multiplayer-cost-card')

// MP-54: a capacidade das salas (aba Uso) e o custo medido (Negócio › Custos de uso).

const capacidade = {
  activeRooms: 21,
  basis: 'provisional',
  certifiedRooms: null,
  openRooms: 20,
  utilization: 20 / 21,
  level: 'expand',
  nodes: [
    { code: 'abcdef01', state: 'ready', rooms: 12, slots: 32, self: true },
    { code: '12345678', state: 'draining', rooms: 8, slots: 32, self: false },
  ],
  nodesKnown: true,
  refusalsLast24h: [
    { cause: 'global-rooms', count: 3 },
    { cause: 'node-memory', count: 1 },
  ],
  cost: {
    month: '2026-12',
    since: '2026-12-24T10:00:00.000Z',
    measured: {
      cpuSeconds: 120,
      memoryGbSeconds: 3600,
      egressBytes: 1000,
      journalBytes: 10,
      journalWrites: 1,
      logBytes: 5,
    },
    roomHours: 4.5,
    components: [
      { component: 'cpu', usd: 0.0009, brl: 0.01 },
      { component: 'memory', usd: 0.0139, brl: 0.08 },
    ],
    totalBrl: 90,
    projectedMonthBrl: 120,
    budgetBrl: 100,
    budgetUse: 0.9,
    budgetLevel: 'limit',
    tariffs: {
      checkedOn: '2026-12-24',
      usdBrl: 5.6568,
      sources: ['https://docs.railway.com/reference/pricing/plans'],
    },
  },
  generatedAt: '2026-12-24T12:00:00.000Z',
}

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

function serve(status = 200) {
  const urls: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    urls.push(String(input))
    return status === 200
      ? Response.json(capacidade)
      : Response.json({ error: { code: 'NOT_FOUND', message: 'não existe' } }, { status })
  }) as typeof fetch
  return urls
}

async function montar(node: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => {
    root.render(node)
  })
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  return { container, root }
}

describe('capacidade das salas na aba Uso', () => {
  test('mostra o consumo, a ação do nível, os servidores e as recusas, sem fechar nada', async () => {
    const urls = serve()
    const { container, root } = await montar(<Capacidade />)
    const text = container.textContent ?? ''
    expect(urls).toEqual(['/api/admin/multiplayer/capacity'])
    expect(text).toContain('20 de 21')
    expect(text).toContain('Teto provisório, até a medição de carga certificada')
    expect(text).toContain('Passou de 95%')
    expect(text).toContain('Nenhuma sala aberta é encerrada por este aviso.')
    expect(text).toContain('abcdef01 (respondeu agora)')
    expect(text).toContain('12345678 · saindo do ar')
    expect(text).toContain('Capacidade total ocupada')
    expect(text).toContain('Servidor sem memória livre')
    expect(container.querySelector('[role="meter"]')?.getAttribute('aria-valuenow')).toBe('20')
    await act(async () => root.unmount())
  })

  test('sem o Multiplayer no ambiente, a seção não aparece', async () => {
    serve(404)
    const { container, root } = await montar(<Capacidade />)
    expect(container.textContent).toBe('')
    await act(async () => root.unmount())
  })
})

describe('custo do Multiplayer em Custos de uso', () => {
  test('o medido, o ritmo do mês, o orçamento com o aviso e cada parte', async () => {
    serve()
    const { container, root } = await montar(<MultiplayerCostCard />)
    const text = container.textContent ?? ''
    expect(text).toContain('Quanto custou o Multiplayer')
    expect(text).toContain('Medido em 12/2026')
    expect(text).toMatch(/R\$\s?90,00/)
    expect(text).toMatch(/R\$\s?120,00/)
    expect(text).toContain('90% usado')
    expect(text).toContain('O mês já usou 85% do orçamento')
    expect(text).toContain('Nenhuma sala aberta é encerrada pelo orçamento.')
    expect(text).toContain('Processamento')
    expect(text).toContain('Memória')
    expect(text).toContain('4,5 h de sala no mês')
    await act(async () => root.unmount())
  })
})
