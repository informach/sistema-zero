import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/admin/indicadores',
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
const { IndicadoresClient } = await import('../src/app/admin/indicadores/indicadores-client')

/** Indicadores (melhoria do admin, Lote 13): as três abas com BFF falso. */
const COURSE = '11111111-1111-4111-8111-111111111111'
const LESSON = '22222222-2222-4222-8222-222222222222'
const originalFetch = globalThis.fetch

const report = {
  stats: {
    window: { from: '2026-11-04T03:00:00.000Z', to: '2026-12-04T03:00:00.000Z' },
    excludedAccounts: 2,
    activeByPlan: [
      { offerId: 'o-mensal', intervalMonths: 1, families: 18, monthlyEquivalentCents: 534_600 },
    ],
    prepaid: [{ offerId: 'o-anual', families: 2, monthlyEquivalentCents: 53_166 }],
    cohorts: [
      { month: '2026-11', started: 10, active: 8, canceled: 2 },
      { month: '2026-12', started: 0, active: 0, canceled: 0 },
    ],
    exits: {
      total: 2,
      byOrigin: [{ origin: null, count: 2 }],
      byReason: [{ reason: 'preco', count: 1 }],
    },
    charges: { failed: 1, expired: 0, refunded: 0, openRecoveryCases: 1 },
    oneTimeToSubscription: [],
  },
  offers: [
    { id: 'o-mensal', name: 'Plano Família mensal', productName: 'Plano Família' },
    { id: 'o-anual', name: 'Plano Família 12 meses', productName: 'Plano Família' },
  ],
  catalogPartial: false,
}

const learning = {
  window: { from: '2026-11-04T03:00:00.000Z', to: '2026-12-04T03:00:00.000Z' },
  scope: 'tudo',
  parentActivation: { newParents: 20, activated: 10, rate: 0.5 },
  weeklyUsage: [
    { weekStart: '2026-11-23', activeChildren: null, minutes: null },
    { weekStart: '2026-11-30', activeChildren: 12, minutes: 340 },
  ],
  journeyLevels: [{ level: 'coder', children: 12 }],
  activitySteps: [{ state: 'completed', attempts: 15 }],
  courseRatings: [],
  biggestDrops: [
    {
      courseId: COURSE,
      courseTitle: 'Vilão em aliado',
      lessonId: LESSON,
      lessonTitle: 'O laço',
      drop: 0.2,
      atLeast: false,
    },
    {
      courseId: '44444444-4444-4444-8444-444444444444',
      courseTitle: 'Chave',
      lessonId: '55555555-5555-4555-8555-555555555555',
      lessonTitle: 'O cofre',
      drop: 0.6,
      atLeast: true,
    },
  ],
  questionsAsked: 7,
  questionTopics: [
    {
      groupId: '66666666-6666-4666-8666-666666666666',
      subject: 'Por que repete',
      lessonTitle: 'O laço',
      courseTitle: 'Vilão em aliado',
      questions: 4,
    },
  ],
}

const caixa = {
  items: [{ queue: 'recados', deadlineState: 'vencido' }],
  queues: [
    { key: 'recados', label: 'Recados', count: 2, partial: false, owner: null, substitute: null },
    { key: 'ajuda', label: 'Ajuda', count: 0, partial: true, owner: null, substitute: null },
  ],
  sources: [],
  total: 2,
  totalPartial: true,
  generatedAt: '2026-12-04T12:00:00.000Z',
  help: null,
  teamConfigPartial: false,
}

function stubFetch(overrides: Record<string, { status: number; body: unknown }> = {}) {
  const calls: string[] = []
  globalThis.fetch = ((input: string | URL | Request, _init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    calls.push(url)
    const path = url.split('?')[0] ?? url
    const reply =
      overrides[path] ??
      (
        {
          '/api/admin/business/stats': { status: 200, body: report },
          '/api/admin/business/conversion': {
            status: 200,
            body: {
              window: report.stats.window,
              available: false,
              summary: { sessions: 0, paid: 0 },
              campaigns: [],
            },
          },
          '/api/admin/indicators/learning': { status: 200, body: learning },
          '/api/admin/caixa': { status: 200, body: caixa },
          '/api/members/ai-usage': {
            status: 200,
            body: {
              studioCosts: [
                {
                  source: 'platform',
                  privileged: false,
                  confirmedMicroUsd: 20_000_000,
                  uncertainMicroUsd: 0,
                },
              ],
            },
          },
          '/api/team/settings': {
            status: 200,
            body: { usdBrlRateCents: 500, updatedBy: null, updatedAt: null },
          },
          '/api/team/hours': {
            status: 200,
            body: {
              weekStart: '2026-11-30',
              weeks: [
                { weekStart: '2026-11-23', hours: 50, recorded: true, planned: 56 },
                { weekStart: '2026-11-30', hours: 46, recorded: true, planned: 56 },
              ],
              entries: [],
              mine: [],
              canLog: true,
              reinforcement: 'reforco',
            },
          },
        } as Record<string, { status: number; body: unknown }>
      )[path]
    if (!reply) return Promise.reject(new Error(`rota inesperada: ${url}`))
    return Promise.resolve(
      new Response(JSON.stringify(reply.body), {
        status: reply.status,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
  return calls
}

async function montar(
  initialTab: 'negocio' | 'aprendizagem' | 'operacao',
  tabs?: ('negocio' | 'aprendizagem' | 'operacao')[],
) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<IndicadoresClient initialTab={initialTab} tabs={tabs} />))
  for (let i = 0; i < 4; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  return { container, root }
}

const text = (container: HTMLElement) => (container.textContent ?? '').replace(/\s/g, ' ')

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Indicadores', () => {
  test('Negócio: famílias por plano, coorte, saídas e cobrança com o estado escrito', async () => {
    const calls = stubFetch()
    const { container, root } = await montar('negocio')
    const content = text(container)
    expect(content).toContain('20 famílias ativas')
    expect(content).toContain('Plano Família mensal')
    expect(content).toContain('12 meses à vista')
    expect(content).toContain('2 contas de teste ficam fora destas contas.')
    expect(content).toContain('80% (8 de 10)')
    expect(content).toContain('Sem entradas')
    expect(content).toContain('Fora da referência')
    expect(content).toContain('Ainda sem visitas registradas')
    expect(calls.some((url) => url.startsWith('/api/admin/business/stats?de='))).toBe(true)
    await act(async () => root.unmount())
  })

  test('Aprendizagem: piso escrito, ativação abaixo dos 60% e a queda com link para a Saúde', async () => {
    stubFetch()
    const { container, root } = await montar('aprendizagem')
    const content = text(container)
    expect(content).toContain('Grupos com menos de 10 pessoas não aparecem')
    expect(content).toContain('50%')
    expect(content).toContain('Fora da referência')
    expect(content).toContain('Menos de 10 crianças')
    expect(content).toContain('340 min, 12 crianças')
    expect(content).toContain('Concluíram')
    expect(content).toContain('20 pontos')
    expect(content).toContain('pelo menos 60 pontos')
    expect(content).toContain('Por que repete')
    expect(content).toContain('7 perguntas nas aulas no período')
    const link = container.querySelector(`a[href="/admin/membros/cursos/${COURSE}?aba=saude"]`)
    expect(link !== null).toBe(true)
    await act(async () => root.unmount())
  })

  test('Operação: vencidos por fila e custo por família pela cotação', async () => {
    stubFetch()
    const { container, root } = await montar('operacao')
    const content = text(container)
    expect(content).toContain('1 item passou do prazo da fila.')
    expect(content).toContain('(incompleta)')
    // US$ 20 × R$ 5,00 = R$ 100 para 20 famílias: R$ 5,00 por família.
    expect(content).toContain('R$ 5,00 por família')
    expect(content).toContain('Duas semanas acima de 80%: hora de reforço')
    expect(content).toContain('50 h de 44,8 h')
    expect(content).toContain('Na referência')
    await act(async () => root.unmount())
  })

  test('uma leitura parcial da Caixa não confirma que todas as filas estão no prazo', async () => {
    stubFetch({ '/api/admin/caixa': { status: 200, body: { ...caixa, items: [] } } })
    const { container, root } = await montar('operacao')
    const title = [...container.querySelectorAll('h2')].find(
      (heading) => heading.textContent === 'As filas estão dentro do prazo?',
    )
    const summary = title?.parentElement?.parentElement?.textContent ?? ''
    expect(summary).toContain('Leitura incompleta')
    expect(summary).not.toContain('Nenhum item passou do prazo')
    expect(summary).not.toContain('Na referência')
    await act(async () => root.unmount())
  })

  test('Operação sem cotação pede a configuração em Equipe e filas', async () => {
    stubFetch({
      '/api/team/settings': {
        status: 200,
        body: { usdBrlRateCents: null, updatedBy: null, updatedAt: null },
      },
    })
    const { container, root } = await montar('operacao')
    expect(text(container)).toContain('configura a cotação do dólar')
    expect(container.querySelector('a[href="/admin/equipe"]') !== null).toBe(true)
    await act(async () => root.unmount())
  })

  test('Operação sem a leitura de custos do Estúdio diz que não há dado, não custo zero', async () => {
    stubFetch({ '/api/members/ai-usage': { status: 200, body: {} } })
    const { container, root } = await montar('operacao')
    const content = text(container)
    expect(content).toContain('O custo do Estúdio não está disponível neste ambiente.')
    expect(content).not.toContain('por família no mês até hoje')
    await act(async () => root.unmount())
  })

  test('leitura que falha vira aviso com "tentar de novo", nunca número inventado', async () => {
    stubFetch({
      '/api/admin/indicators/learning': {
        status: 503,
        body: { error: { code: 'EXCLUSIONS_UNAVAILABLE', message: 'fora' } },
      },
    })
    const { container, root } = await montar('aprendizagem')
    const content = text(container)
    expect(content).toContain('os indicadores de aprendizagem')
    expect(content).not.toContain('Os pais começam')
    await act(async () => root.unmount())
  })

  test('o professor: só a aba Aprendizagem, com os números dos cursos dele', async () => {
    stubFetch({
      '/api/admin/indicators/learning': {
        status: 200,
        body: {
          ...learning,
          scope: 'meus_cursos',
          parentActivation: { newParents: null, activated: null, rate: null },
          weeklyUsage: [],
          journeyLevels: [],
          activitySteps: [],
        },
      },
    })
    const { container, root } = await montar('aprendizagem', ['aprendizagem'])
    const content = text(container)
    expect([...container.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)).toEqual([
      'Aprendizagem',
    ])
    expect(content).toContain('Só os cursos em que você é autor ou revisor.')
    expect(content).not.toContain('Os pais começam em até 7 dias?')
    expect(content).not.toContain('As crianças estão usando a plataforma?')
    expect(content).toContain('Em que aula os alunos param?')
    expect(content).toContain('Por que repete')
    await act(async () => root.unmount())
  })
})
