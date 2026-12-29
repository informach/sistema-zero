import { describe, expect, test } from 'bun:test'
import type { CaixaItem, CaixaQueueSummary } from '../src/lib/caixa'
import {
  activationState,
  activeFamilies,
  cohortRetention,
  conversionRate,
  countLabel,
  dropLabel,
  familyCost,
  indicatorTab,
  monthLabel,
  orderedBandCounts,
  percentLabel,
  periodQuery,
  queueHealth,
} from '../src/lib/indicators'

describe('as contas dos Indicadores', () => {
  test('aba pedida no endereço; desconhecida cai em Negócio', () => {
    expect(indicatorTab('operacao')).toBe('operacao')
    expect(indicatorTab('qualquer')).toBe('negocio')
    expect(indicatorTab(undefined)).toBe('negocio')
  })

  test('período pelo calendário de São Paulo', () => {
    expect(periodQuery(30, new Date('2026-12-04T02:00:00.000Z'))).toBe(
      'de=2026-11-03&ate=2026-12-03',
    )
  })

  test('grupo pequeno vira texto, nunca zero', () => {
    expect(percentLabel(null)).toBe('Não exibido')
    expect(percentLabel(0.604)).toBe('60%')
    expect(countLabel(null)).toBe('Não exibido por privacidade')
    expect(countLabel(1200)).toBe('1.200')
  })

  test('famílias ativas somam assinaturas e planos pagos à vista', () => {
    expect(
      activeFamilies({
        activeByPlan: [
          { offerId: 'a', intervalMonths: 1, families: 10, monthlyEquivalentCents: 29_700 },
        ],
        prepaid: [{ offerId: 'b', families: 2, monthlyEquivalentCents: 53_166 }],
      }),
    ).toEqual({ families: 12, monthlyCents: 82_866 })
  })

  test('coorte, conversão e queda', () => {
    expect(cohortRetention({ started: 0, active: 0 })).toBeNull()
    expect(cohortRetention({ started: 10, active: 7 })).toBe(0.7)
    expect(conversionRate(0, 3)).toBeNull()
    expect(conversionRate(40, 2)).toBe(0.05)
    expect(dropLabel(0.17)).toBe('17 pontos')
    expect(dropLabel(0.01)).toBe('1 ponto')
    expect(monthLabel('2026-12')).toBe('dez/26')
  })

  test('ativação contra os 60%', () => {
    expect(activationState({ newParents: null, activated: null, rate: null })).toBe('sem_dados')
    expect(activationState({ newParents: 20, activated: 12, rate: 0.6 })).toBe('na_referencia')
    expect(activationState({ newParents: 20, activated: 10, rate: 0.5 })).toBe('abaixo')
  })

  test('faixas na ordem das idades, com o nome e as idades', () => {
    expect(
      orderedBandCounts([
        { band: 'construtor', children: 10 },
        { band: 'faisca', children: null },
        { band: 'explorador', children: 30 },
      ]).map((row) => row.label),
    ).toEqual(['Faísca (5 e 6 anos)', 'Explorador (7 e 8 anos)', 'Construtor (9 e 10 anos)'])
  })

  test('filas: esperando e vencidos por fila', () => {
    const queues = [
      { key: 'recados', label: 'Recados', count: 3, partial: false },
      { key: 'ajuda', label: 'Ajuda', count: 1, partial: true },
    ] as unknown as CaixaQueueSummary[]
    const items = [
      { queue: 'recados', deadlineState: 'vencido' },
      { queue: 'recados', deadlineState: 'hoje' },
      { queue: 'ajuda', deadlineState: 'vencido' },
    ] as unknown as CaixaItem[]
    expect(queueHealth(queues, items)).toEqual([
      { key: 'recados', label: 'Recados', count: 3, overdue: 1, partial: false },
      { key: 'ajuda', label: 'Ajuda', count: 1, overdue: 1, partial: true },
    ])
  })

  test('custo por família: só a chave do Sistema Zero, sem a equipe, pela cotação', () => {
    const studioCosts = [
      {
        source: 'platform',
        privileged: false,
        confirmedMicroUsd: 20_000_000,
        uncertainMicroUsd: 0,
      },
      { source: 'platform', privileged: true, confirmedMicroUsd: 9_000_000, uncertainMicroUsd: 0 },
      {
        source: 'openrouter',
        privileged: false,
        confirmedMicroUsd: 50_000_000,
        uncertainMicroUsd: 0,
      },
    ]
    expect(familyCost({ studioCosts, families: 10, rateCents: null })).toEqual({
      state: 'sem_cotacao',
      microUsd: 20_000_000,
    })
    expect(familyCost({ studioCosts, families: 0, rateCents: 500 }).state).toBe('sem_familias')
    const cost = familyCost({ studioCosts, families: 10, rateCents: 500 })
    expect(cost).toMatchObject({
      state: 'ok',
      totalBrl: 100,
      perFamilyBrl: 10,
      withinReference: false,
    })
    expect(familyCost({ studioCosts, families: 20, rateCents: 500 })).toMatchObject({
      perFamilyBrl: 5,
      withinReference: true,
    })
  })

  test('custo ainda incerto não é um mês confirmado dentro da referência', () => {
    expect(
      familyCost({
        studioCosts: [
          {
            source: 'platform',
            privileged: false,
            confirmedMicroUsd: 0,
            uncertainMicroUsd: 2_000_000,
          },
        ],
        families: 10,
        rateCents: 500,
      }).state,
    ).toBe('incompleto')
  })
})
