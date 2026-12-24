import { describe, expect, test } from 'bun:test'
import {
  evaluateLoadReport,
  type HistogramSnapshot,
  histogramQuantile,
  LOAD_BUDGETS,
  type LoadReport,
  memoryGrowth,
  mergeHistograms,
  percentile,
  type StageReport,
} from '../../load/report'

/** Histograma com os baldes finos do serviço e as amostras dadas. */
function histogram(values: number[]): HistogramSnapshot {
  const bounds = [0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 7.5, 10, 15, 20, 33, 50, 100, 250, 1_000]
  return {
    bounds,
    cumulative: bounds.map((bound) => values.filter((value) => value <= bound).length),
    count: values.length,
  }
}

const repeat = <T>(value: T, times: number): T[] => Array.from({ length: times }, () => value)

function withinBudgetStage(overrides: Partial<StageReport> = {}): StageReport {
  return {
    name: 'coop-2d@30',
    scenario: 'coop-2d',
    dimensions: ['2d'],
    rooms: 30,
    playersPerRoom: 4,
    durationSeconds: 300,
    admissionMs: [...repeat(300, 95), ...repeat(1_200, 5)],
    ackMs: repeat(40, 200),
    snapshotGaps: histogram(repeat(70, 400)),
    roomOutputBytesPerSecond: repeat(120_000, 30),
    kernelWorkMs: { '2d': histogram([...repeat(0.8, 95), ...repeat(1.4, 5)]) },
    eventLoopLagMs: [histogram([...repeat(1, 990), ...repeat(12, 10)])],
    memory: [],
    invariants: {
      lostConfirmedCommands: 0,
      doubleOwnedRooms: 0,
      doubleSlots: 0,
      quotaViolations: 0,
    },
    ...overrides,
  }
}

const withinBudgetFixture = (): LoadReport => ({ formatVersion: 1, stages: [withinBudgetStage()] })

const overBudgetFixture = (): LoadReport => ({
  formatVersion: 1,
  stages: [
    withinBudgetStage({
      // O p95 da CPU por tick do 2D passa de 2 ms.
      kernelWorkMs: { '2d': histogram([...repeat(1, 90), ...repeat(2.6, 10)]) },
    }),
  ],
})

describe('MP-58: avaliador do relatório de carga', () => {
  test('o relatório falha se o percentil excede o orçamento', () => {
    expect(evaluateLoadReport(overBudgetFixture()).passed).toBe(false)
    expect(evaluateLoadReport(withinBudgetFixture()).passed).toBe(true)
    expect(evaluateLoadReport(overBudgetFixture()).failures).toEqual([
      { stage: 'coop-2d@30', budget: 'CPU por tick 2d p95 (ms)', value: 3, limit: 2 },
    ])
  })

  test('erro e prazo vencido entram no denominador: o jogador lento não some da conta', () => {
    // 94 admissões rápidas e 6 que não responderam: sem elas o p95 seria 300 ms.
    const stage = withinBudgetStage({
      admissionMs: [
        ...repeat(300, 94),
        ...repeat<'timeout' | 'error'>('timeout', 3),
        'error',
        'error',
        'error',
      ],
    })
    const evaluation = evaluateLoadReport({ formatVersion: 1, stages: [stage] })
    expect(evaluation.passed).toBe(false)
    expect(evaluation.stages[0]?.admissionP95Ms).toBe(Number.POSITIVE_INFINITY)
    expect(evaluation.stages[0]?.samples).toMatchObject({ admission: 100, failedAdmissions: 6 })
    // Os mesmos números sem as falhas passariam: a omissão esconderia a degradação.
    expect(percentile(repeat(300, 94), 0.95)).toBe(300)
  })

  test('percentil por posto das amostras brutas; vazio nunca passa', () => {
    expect(percentile([5, 1, 3, 2, 4], 0.5)).toBe(3)
    expect(percentile([5, 1, 3, 2, 4], 0.95)).toBe(5)
    expect(percentile([], 0.95)).toBe(Number.POSITIVE_INFINITY)
    const empty = evaluateLoadReport({
      formatVersion: 1,
      stages: [withinBudgetStage({ admissionMs: [], kernelWorkMs: {}, eventLoopLagMs: [] })],
    })
    expect(empty.failures.map((failure) => failure.budget)).toEqual([
      'admissão p95 (ms)',
      'CPU por tick 2d p95 (ms)',
      'laço de eventos p99 (ms)',
    ])
    expect(evaluateLoadReport({ formatVersion: 1, stages: [] }).passed).toBe(false)
  })

  test('histograma: o quantil é o limite do balde (nunca otimista) e o pior nó decide', () => {
    expect(histogramQuantile(histogram([0.9, 0.9, 1.9, 4.5]), 0.5)).toBe(1)
    expect(histogramQuantile(histogram([0.9, 0.9, 1.9, 4.5]), 0.95)).toBe(5)
    expect(histogramQuantile(histogram([2_000]), 0.5)).toBe(Number.POSITIVE_INFINITY)
    const merged = mergeHistograms([histogram([1, 1]), histogram([3])])
    expect(merged?.count).toBe(3)
    expect(histogramQuantile(merged!, 0.99)).toBe(3)
    // Um nó bem e outro com o laço travado: reprova pelo pior.
    const stage = withinBudgetStage({
      eventLoopLagMs: [histogram(repeat(1, 100)), histogram([...repeat(1, 90), ...repeat(40, 10)])],
    })
    expect(evaluateLoadReport({ formatVersion: 1, stages: [stage] }).failures).toEqual([
      { stage: 'coop-2d@30', budget: 'laço de eventos p99 (ms)', value: 50, limit: 20 },
    ])
  })

  test('3D tem orçamento próprio de 5 ms; o mix confere as duas dimensões', () => {
    const mix = withinBudgetStage({
      name: 'mix@30',
      dimensions: ['2d', '3d'],
      kernelWorkMs: {
        '2d': histogram(repeat(1, 100)),
        '3d': histogram([...repeat(3, 90), ...repeat(4.5, 10)]),
      },
    })
    expect(evaluateLoadReport({ formatVersion: 1, stages: [mix] }).passed).toBe(true)
    const heavy = { ...mix, kernelWorkMs: { ...mix.kernelWorkMs, '3d': histogram(repeat(6, 100)) } }
    expect(evaluateLoadReport({ formatVersion: 1, stages: [heavy] }).failures[0]).toMatchObject({
      budget: 'CPU por tick 3d p95 (ms)',
      value: 7.5,
      limit: 5,
    })
  })

  test('soak: memória que cresce depois do aquecimento reprova; vaivém do coletor não', () => {
    const flat = Array.from({ length: 120 }, (_, index) => ({
      atSeconds: index * 60,
      bytes: 800e6 + (index % 3) * 20e6,
    }))
    const growing = flat.map((sample) => ({
      ...sample,
      bytes: sample.bytes + sample.atSeconds * 30_000,
    }))
    const soak = { warmupSeconds: 600 }
    expect(
      evaluateLoadReport({ formatVersion: 1, stages: [withinBudgetStage({ soak, memory: flat })] })
        .passed,
    ).toBe(true)
    const leak = evaluateLoadReport({
      formatVersion: 1,
      stages: [withinBudgetStage({ soak, memory: growing })],
    })
    expect(leak.passed).toBe(false)
    expect(leak.failures[0]?.budget).toBe('crescimento da memória (bytes)')
    expect(memoryGrowth(growing, 600)?.slopeBytesPerHour).toBeGreaterThan(100e6)
    // Soak sem amostras suficientes não passa por omissão.
    expect(
      evaluateLoadReport({
        formatVersion: 1,
        stages: [withinBudgetStage({ soak, memory: flat.slice(0, 5) })],
      }).passed,
    ).toBe(false)
  })

  test('etapa de caos: valem os invariantes e as falhas; a CPU do nó derrubado não é cobrada', () => {
    const chaos = withinBudgetStage({
      name: 'caos-kill-9',
      kind: 'caos',
      kernelWorkMs: {},
      eventLoopLagMs: [],
      admissionMs: ['error', 300],
      chaos: [
        {
          kind: 'kill-9',
          recoveryMs: 12_000,
          closedClearly: true,
          lostConfirmedCommands: 0,
          doubleOwned: 0,
          speculativeRollbackMs: 800,
          unaffectedMaxGapMs: 0,
        },
      ],
    })
    expect(evaluateLoadReport({ formatVersion: 1, stages: [chaos] }).passed).toBe(true)
    const lost = { ...chaos, invariants: { ...chaos.invariants, lostConfirmedCommands: 2 } }
    expect(evaluateLoadReport({ formatVersion: 1, stages: [lost] }).failures).toEqual([
      { stage: 'caos-kill-9', budget: 'ações confirmadas perdidas', value: 2, limit: 0 },
    ])
  })

  test('invariantes e caos: ação confirmada perdida, dono duplo, volta lenta e rollback longo reprovam', () => {
    const base = withinBudgetStage()
    const bad = evaluateLoadReport({
      formatVersion: 1,
      stages: [
        {
          ...base,
          invariants: {
            lostConfirmedCommands: 1,
            doubleOwnedRooms: 1,
            doubleSlots: 1,
            quotaViolations: 1,
          },
          // A média passa da taxa MAIS a rajada espalhada pela janela (a rajada sozinha não reprova).
          roomOutputBytesPerSecond: [
            LOAD_BUDGETS.roomOutputBytesPerSecond + LOAD_BUDGETS.roomOutputBurstBytes,
          ],
          chaos: [
            {
              kind: 'kill-9',
              recoveryMs: 61_000,
              closedClearly: false,
              lostConfirmedCommands: 2,
              doubleOwned: 0,
              speculativeRollbackMs: 5_200,
              unaffectedMaxGapMs: 300,
            },
            {
              kind: 'kernel-travado',
              recoveryMs: null,
              closedClearly: true,
              lostConfirmedCommands: 0,
              doubleOwned: 0,
              speculativeRollbackMs: null,
              unaffectedMaxGapMs: 300,
            },
            {
              kind: 'r2-incompleto',
              recoveryMs: null,
              closedClearly: false,
              lostConfirmedCommands: 0,
              doubleOwned: 1,
              speculativeRollbackMs: null,
              unaffectedMaxGapMs: null,
            },
          ],
        },
      ],
    })
    expect(bad.failures.map((failure) => `${failure.stage}:${failure.budget}`)).toEqual([
      'coop-2d@30:saída por sala (bytes/s)',
      'coop-2d@30:ações confirmadas perdidas',
      'coop-2d@30:sala com dois donos',
      'coop-2d@30:slot duplo',
      'coop-2d@30:direito ou cota violado',
      'coop-2d@30/kill-9:recuperação (ms) ou encerramento claro',
      'coop-2d@30/kill-9:ações confirmadas perdidas',
      'coop-2d@30/kill-9:rollback especulativo (ms)',
      'coop-2d@30/r2-incompleto:recuperação (ms) ou encerramento claro',
      'coop-2d@30/r2-incompleto:sala com dois donos',
    ])
  })
})
