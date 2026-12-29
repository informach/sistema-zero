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
const { EquipeClient } = await import('../src/app/admin/equipe/equipe-client')
const {
  absenceRangeLabel,
  dayLabel,
  deadlineLabel,
  hoursError,
  parseRateCents,
  rateLabel,
  suggestedQueueName,
  teamCapacity,
} = await import('../src/lib/team-format')

const originalFetch = globalThis.fetch
const HELENA = { userId: '11111111-1111-4111-8111-111111111111', name: 'Helena' }
const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
const VIVI = { userId: '33333333-3333-4333-8333-333333333333', name: 'Vivianne' }
const AT = '2026-03-03T13:00:00.000Z'

const member = (person: typeof HELENA, plannedHours: number, reserveHours: number) => ({
  ...person,
  active: true,
  plannedHours,
  reserveHours,
  updatedBy: HELENA,
  updatedAt: AT,
})

const ROUTES: Record<string, unknown> = {
  '/api/team/members': {
    members: [member(HELENA, 24, 6), member(JULIO, 24, 6), member(VIVI, 8, 2)],
  },
  '/api/team/queues': {
    queues: [
      {
        key: 'recados',
        label: 'Recados',
        owner: JULIO,
        substitute: HELENA,
        deadlineHours: 48,
        updatedBy: HELENA,
        updatedAt: AT,
      },
      {
        key: 'duvidas',
        label: 'Dúvidas das aulas',
        owner: null,
        substitute: null,
        deadlineHours: 168,
        updatedBy: null,
        updatedAt: null,
      },
    ],
  },
  '/api/team/absences': {
    absences: [
      {
        id: '44444444-4444-4444-8444-444444444444',
        person: JULIO,
        startsOn: '2026-03-03',
        endsOn: '2026-03-04',
        coveredBy: HELENA,
        note: null,
        createdBy: HELENA,
        createdAt: AT,
      },
    ],
  },
  '/api/team/settings': { usdBrlRateCents: 540, updatedBy: HELENA, updatedAt: AT },
}

function stubFetch(routes: Record<string, unknown>) {
  globalThis.fetch = ((input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input)
    if (!(url in routes)) return Promise.reject(new Error(`rota inesperada: ${url}`))
    return Promise.resolve(
      new Response(JSON.stringify(routes[url]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
}

async function montar(role: string, id = HELENA.userId) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<EquipeClient currentUser={{ id, role }} />))
  for (let i = 0; i < 3; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  return { container, root }
}

const buttons = (container: HTMLElement, label: string) =>
  [...container.querySelectorAll('button')].filter((b) => b.textContent?.trim() === label)
const enabled = (container: HTMLElement, label: string) =>
  buttons(container, label).filter((b) => !b.disabled)

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Equipe e filas', () => {
  test('a administração vê as filas, as ausências e o cadastro com a capacidade, e muda tudo', async () => {
    stubFetch(ROUTES)
    const { container, root } = await montar('admin')
    const text = container.textContent ?? ''
    expect(text).toContain('Filas da Caixa')
    expect(text).toContain('Recados')
    expect(text).toContain('2 dias')
    expect(text).toContain('1 semana')
    // Fila sem ninguém aparece com o aviso escrito.
    expect(text).toContain('Sem dono')
    expect(text).toContain('Júlio de 03/03/2026 a 04/03/2026')
    expect(text).toContain('Quem cobre: Helena')
    expect(text).toContain('Planejado: 56 horas por semana, mais 14 de reserva.')
    expect(enabled(container, 'Mudar').length).toBe(5)
    expect(enabled(container, 'Adicionar pessoa').length).toBe(1)
    expect(text.replace(/\s/g, ' ')).toContain('R$ 5,40 por US$ 1.')
    expect(container.querySelector('#cotacao-dolar') !== null).toBe(true)
    expect(container.querySelector('[role="note"]')).toBeNull()
    await act(async () => root.unmount())
  })

  test('a equipe vê em só leitura e registra a própria ausência', async () => {
    stubFetch(ROUTES)
    const { container, root } = await montar('staff', HELENA.userId)
    expect(container.querySelector('[role="note"]')?.textContent).toContain('Só leitura')
    // Os botões de quem só lê ficam apagados, não somem (convenção do admin).
    expect(buttons(container, 'Mudar').length).toBe(5)
    expect(enabled(container, 'Mudar').length).toBe(0)
    expect(buttons(container, 'Adicionar pessoa').length).toBe(1)
    expect(enabled(container, 'Adicionar pessoa').length).toBe(0)
    expect(buttons(container, 'Registrar ausência').length).toBe(1)
    // A ausência é de Júlio: Helena (equipe) não retira a de outra pessoa.
    expect(buttons(container, 'Retirar').length).toBe(0)
    // A cotação aparece, mas só a administração muda.
    expect((container.textContent ?? '').replace(/\s/g, ' ')).toContain('R$ 5,40 por US$ 1.')
    expect(container.querySelector('#cotacao-dolar') === null).toBe(true)
    await act(async () => root.unmount())
  })

  test('quem não está no cadastro não registra ausência', async () => {
    stubFetch(ROUTES)
    const { container, root } = await montar('staff', '99999999-9999-4999-8999-999999999999')
    expect(buttons(container, 'Registrar ausência').length).toBe(0)
    await act(async () => root.unmount())
  })

  test('falha ao carregar vira aviso com "tentar de novo", nunca tabela vazia', async () => {
    globalThis.fetch = ((_input: string | URL | Request) =>
      Promise.resolve(
        new Response(JSON.stringify({ error: { code: 'X', message: 'fora' } }), { status: 502 }),
      )) as typeof fetch
    const { container, root } = await montar('admin')
    const text = container.textContent ?? ''
    expect(text).toContain('as filas')
    expect(text).toContain('as ausências')
    expect(text).toContain('o cadastro da equipe')
    expect(text).toContain('a cotação do dólar')
    expect(text).not.toContain('Planejado:')
    // Sem o cadastro, nada de editar fila nem adicionar pessoa (não sobrescreve ninguém).
    expect(enabled(container, 'Adicionar pessoa').length).toBe(0)
    await act(async () => root.unmount())
  })

  test('com o cadastro fora do ar, as filas carregam mas "Mudar" fica apagado', async () => {
    const routes = { ...ROUTES }
    globalThis.fetch = ((input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input)
      if (url === '/api/team/members')
        return Promise.resolve(new Response(JSON.stringify({ error: {} }), { status: 502 }))
      return Promise.resolve(
        new Response(JSON.stringify(routes[url]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
    }) as typeof fetch
    const { container, root } = await montar('admin')
    expect(container.textContent).toContain('Recados')
    expect(buttons(container, 'Mudar').length).toBe(2)
    expect(enabled(container, 'Mudar').length).toBe(0)
    await act(async () => root.unmount())
  })
})

describe('textos de prazo e de datas', () => {
  test('prazo em horas, dias e semanas', () => {
    expect(deadlineLabel(1)).toBe('1 hora')
    expect(deadlineLabel(12)).toBe('12 horas')
    expect(deadlineLabel(24)).toBe('1 dia')
    expect(deadlineLabel(36)).toBe('36 horas')
    expect(deadlineLabel(72)).toBe('3 dias')
    expect(deadlineLabel(168)).toBe('1 semana')
    expect(deadlineLabel(336)).toBe('2 semanas')
  })

  test('datas no formato brasileiro e capacidade só das pessoas ativas', () => {
    expect(dayLabel('2026-03-03')).toBe('03/03/2026')
    expect(absenceRangeLabel('2026-03-03', '2026-03-03')).toBe('03/03/2026')
    expect(absenceRangeLabel('2026-03-03', '2026-03-05')).toBe('de 03/03/2026 a 05/03/2026')
    expect(
      teamCapacity([member(HELENA, 24, 6), { ...member(JULIO, 24, 6), active: false }]),
    ).toEqual({ planned: 24, reserve: 6 })
  })

  test('horas conferidas na tela, em português', () => {
    const opts = { min: 1, max: 720, what: 'O prazo' }
    expect(hoursError('24', opts)).toBeNull()
    expect(hoursError('', opts)).toBe('O prazo precisa ser um número inteiro de 1 a 720.')
    expect(hoursError('1.5', opts)).toBe('O prazo precisa ser um número inteiro de 1 a 720.')
    expect(hoursError('0', opts)).toBe('O prazo vai de 1 a 720.')
    expect(hoursError('721', opts)).toBe('O prazo vai de 1 a 720.')
  })

  test('o nome sugerido é o da conta inteiro; e-mail não vira nome', () => {
    expect(suggestedQueueName('Ana Souza')).toBe('Ana Souza')
    expect(suggestedQueueName('joao@empresa.com')).toBe('')
  })

  test('cotação: o que a pessoa digita vira centavos, só entre R$ 1 e R$ 50', () => {
    expect(parseRateCents('5,40')).toBe(540)
    expect(parseRateCents('R$ 5.4')).toBe(540)
    expect(parseRateCents('12')).toBe(1200)
    expect(parseRateCents('0,99')).toBeNull()
    expect(parseRateCents('51')).toBeNull()
    expect(parseRateCents('5,405')).toBeNull()
    expect(parseRateCents('abc')).toBeNull()
    expect(rateLabel(540).replace(/\s/g, ' ')).toBe('R$ 5,40')
  })
})
