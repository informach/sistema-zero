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
const { HojeClient } = await import('../src/app/admin/hoje/hoje-client')
const { buildCaixa } = await import('../src/lib/caixa')
const { absenceNotice, absentToday, chargeProblems, dueForMe, queueOwnerToday, yesterdayWindow } =
  await import('../src/lib/hoje')

const HELENA = { userId: '11111111-1111-4111-8111-111111111111', name: 'Helena' }
const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
const originalFetch = globalThis.fetch

function absence(startsOn: string, endsOn: string, coveredBy: typeof HELENA | null) {
  return {
    id: '55555555-5555-4555-8555-555555555555',
    person: JULIO,
    startsOn,
    endsOn,
    coveredBy,
    note: null,
    createdBy: HELENA,
    createdAt: '2026-03-01T12:00:00.000Z',
  }
}

function caixaAt(now: Date) {
  const ago = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString()
  return {
    ...buildCaixa({
      sources: [
        {
          id: 'recados',
          label: 'Recados',
          queue: 'recados',
          state: 'ok',
          total: null,
          items: [
            {
              key: 'recados:conversa:a',
              queue: 'recados',
              origin: 'recado',
              title: 'Não consigo entrar no Kids do Theo',
              who: 'Mariana',
              audience: 'kids',
              openedAt: ago(30),
              href: '/admin/professor/recados?abrir=a',
            },
            {
              key: 'recados:conversa:b',
              queue: 'recados',
              origin: 'recado',
              title: 'Pergunta sobre o certificado',
              who: 'Ana',
              audience: 'adult',
              openedAt: ago(1),
              href: '/admin/professor/recados?abrir=b',
            },
          ],
        },
      ],
      queues: [
        {
          key: 'recados',
          label: 'Recados',
          owner: HELENA,
          substitute: JULIO,
          deadlineHours: 24,
          updatedBy: HELENA,
          updatedAt: now.toISOString(),
        },
      ],
      absences: [],
      assignments: [],
      now,
    }),
    help: null,
    teamConfigPartial: false,
  }
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('regras do Hoje', () => {
  const now = new Date('2026-03-04T13:00:00.000Z')

  test('o que vence até amanhã com a pessoa (o vencido também)', () => {
    const items = caixaAt(now).items
    expect(dueForMe(items, HELENA.userId).map((item) => item.key)).toEqual([
      'recados:conversa:a',
      'recados:conversa:b',
    ])
    expect(dueForMe(items, JULIO.userId)).toEqual([])
  })

  test('aviso de quem está fora hoje e quem cobre', () => {
    const list = [
      absence('2026-03-04', '2026-03-04', HELENA),
      absence('2026-03-05', '2026-03-06', null),
    ]
    const today = absentToday(list, now)
    expect(today).toHaveLength(1)
    expect(absenceNotice(today[0] as (typeof list)[number], '2026-03-04')).toBe(
      'Júlio está fora hoje. Helena cobre.',
    )
    expect(absenceNotice(absence('2026-03-04', '2026-03-06', null), '2026-03-04')).toBe(
      'Júlio está fora até 06/03/2026, sem cobertura combinada: em cada fila, quem é substituto assume.',
    )
    // Ausência de vários dias que termina hoje diz "hoje".
    expect(absenceNotice(absence('2026-03-02', '2026-03-04', HELENA), '2026-03-04')).toBe(
      'Júlio está fora hoje. Helena cobre.',
    )
  })

  test('ontem é o dia civil de São Paulo, não as últimas 24 horas', () => {
    // 1h da manhã de 4 de março em São Paulo (4h UTC): ontem ainda é 3 de março inteiro.
    // O fim é 1 ms antes da meia-noite: o que cai às 0h conta só em hoje.
    expect(yesterdayWindow(new Date('2026-03-04T04:00:00.000Z'))).toEqual({
      from: '2026-03-03T03:00:00.000Z',
      to: '2026-03-04T02:59:59.999Z',
      label: '2026-03-03',
    })
  })

  test('quem responde pela fila hoje considera a ausência do dono', () => {
    const queue = { owner: JULIO, substitute: HELENA }
    expect(queueOwnerToday(queue, [], '2026-03-04')).toBe('Júlio (Helena)')
    expect(queueOwnerToday(queue, [absence('2026-03-04', '2026-03-04', null)], '2026-03-04')).toBe(
      'Helena, substituindo Júlio',
    )
    expect(queueOwnerToday({ owner: null, substitute: null }, [], '2026-03-04')).toBe('Sem dono')
  })

  test('fila protegida tem responsável por caso, sem alegar que o padrão lê todos', () => {
    expect(
      queueOwnerToday({ key: 'protegidos', owner: JULIO, substitute: HELENA }, [], '2026-03-04'),
    ).toBe('Responsável definido por caso, conforme o acesso atual.')
  })

  test('cobranças com problema: recusadas e expiradas', () => {
    expect(
      chargeProblems({
        byStatus: [
          { status: 'PAID', count: 7, amountInCents: '100' },
          { status: 'FAILED', count: 2, amountInCents: '0' },
          { status: 'EXPIRED', count: 1, amountInCents: '0' },
          { status: 'REFUNDED', count: 3, amountInCents: '0' },
        ],
      }),
    ).toBe(3)
  })
})

const HOURS = {
  weekStart: '2026-11-30',
  weeks: [
    { weekStart: '2026-11-23', hours: 46, recorded: true, planned: 56 },
    { weekStart: '2026-11-30', hours: 18.5, recorded: true, planned: 56 },
  ],
  entries: [],
  mine: [{ front: 'caixa', hours: 10.5 }],
  canLog: true,
  reinforcement: 'atencao',
}

describe('tela Hoje', () => {
  test('aviso de ausência, o que vence para a pessoa, filas e o dia de ontem', async () => {
    const now = new Date()
    const today = new Date(now.getTime() - 3 * 3_600_000).toISOString().slice(0, 10)
    globalThis.fetch = ((input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input)
      const body = url.startsWith('/api/team/hours')
        ? HOURS
        : url.startsWith('/api/admin/caixa')
          ? caixaAt(now)
          : url.startsWith('/api/team/absences')
            ? { absences: [absence(today, today, HELENA)] }
            : url.startsWith('/api/payments/stats/subscriptions')
              ? { newInWindow: 2, canceledInWindow: 1, active: {}, mrrCents: '0', churnRate: 0 }
              : url.startsWith('/api/payments/stats/daily')
                ? {
                    days: [],
                    totals: {
                      grossAmountInCents: '98500',
                      netAmountInCents: '98500',
                      refundedAmountInCents: '0',
                      transactions: 6,
                      cancellations: 0,
                    },
                  }
                : url.startsWith('/api/payments/stats')
                  ? {
                      totalCount: 6,
                      paidCount: 5,
                      paidAmountInCents: '98500',
                      refundedAmountInCents: '0',
                      byStatus: [{ status: 'FAILED', count: 1, amountInCents: '0' }],
                      byMethod: [],
                    }
                  : url.startsWith('/api/live')
                    ? { sessions: [], items: [] }
                    : {}
      return Promise.resolve(
        new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
    }) as typeof fetch
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(<HojeClient firstName="Helena" userId={HELENA.userId} />))
    for (let i = 0; i < 5; i += 1)
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
    const text = container.textContent ?? ''
    expect(container.querySelector('h1')?.textContent).toContain('Helena')
    // Semana em horas: o total, o limite e o estado escrito, com "Minhas horas" preenchido.
    expect(text.replace(/\s/g, ' ')).toContain('18,5 h')
    expect(text).toContain('Uma semana acima de 80%')
    expect((container.querySelector('#horas-caixa') as HTMLInputElement | null)?.value).toBe('10,5')
    expect(text).toContain('Júlio está fora hoje. Helena cobre.')
    expect(text).toContain('Vence hoje ou amanhã para você')
    expect(text).toContain('Não consigo entrar no Kids do Theo')
    expect(text).toContain('Filas da equipe')
    expect(text).toContain('Helena (Júlio)')
    expect(text).toContain('Assinaturas novas2')
    expect(text).toContain('Saídas1')
    expect(text).toContain('Cobranças criadas que falharam1')
    expect(text).toContain('Recebido')
    expect(text).toContain('985')
    expect(text).toContain('Família e Kids juntos.')
    await act(async () => root.unmount())
  })
})
