import { describe, expect, test } from 'bun:test'
import {
  COST_TARIFFS,
  costOf,
  scenarioCost,
  tariffSources,
} from '../../src/infrastructure/observability/cost'

const zero = {
  cpuSeconds: 0,
  memoryGbSeconds: 0,
  egressBytes: 0,
  journalBytes: 0,
  journalWrites: 0,
  logBytes: 0,
}

describe('MP-54: custo medido vezes tarifa conferida', () => {
  test('cada tarifa tem data e fonte; o câmbio é o informado no arquivo', () => {
    expect(COST_TARIFFS.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(COST_TARIFFS.usdBrl.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    for (const source of tariffSources()) expect(source).toMatch(/^https:\/\//)
    expect(COST_TARIFFS.usdBrl.value).toBeGreaterThan(0)
  })

  test('um mês de 1 vCPU e 1 GB custa o que a tabela do provedor diz', () => {
    const month = 30 * 24 * 3600
    const cost = costOf({ ...zero, cpuSeconds: month, memoryGbSeconds: month })
    const cpu = cost.components.find((item) => item.component === 'cpu')!
    const memory = cost.components.find((item) => item.component === 'memory')!
    // US$ 20 e US$ 10 por mês de 30 dias (0,000463 e 0,000231 por minuto).
    expect(cpu.usd).toBeCloseTo(20, 0)
    expect(memory.usd).toBeCloseTo(10, 0)
    expect(cost.totalBrl).toBeCloseTo(cost.totalUsd * COST_TARIFFS.usdBrl.value, 2)
  })

  test('saída, diário e logs entram separados; medida negativa ou inválida não vira crédito', () => {
    const cost = costOf({
      ...zero,
      egressBytes: 1e9,
      journalWrites: 1e6,
      journalBytes: -5,
      logBytes: Number.NaN,
    })
    const by = Object.fromEntries(cost.components.map((item) => [item.component, item.usd]))
    // A gravação (classe A) e a releitura de conferência (classe B) de cada lote.
    expect(by).toEqual({ cpu: 0, memory: 0, egress: 0.05, journal: 4.86, logs: 0 })
  })

  test('o cenário separa salas e base, e o pico é uma hora das salas simultâneas', () => {
    const unit = {
      cpuSeconds: 360,
      memoryGbSeconds: 360,
      egressBytes: 1e8,
      journalBytes: 1e7,
      journalWrites: 4_320,
    }
    const baseline = {
      serviceCpuSeconds: 100,
      serviceMemoryGbSeconds: 1_800,
      redisCpuSeconds: 10,
      redisMemoryGbSeconds: 70,
    }
    const quiet = scenarioCost({
      unit,
      baseline,
      scenario: { name: 'nenhuma sala', simultaneousRooms: 0, hoursPerDay: 0, days: 30 },
    })
    expect(quiet.rooms.totalBrl).toBe(0)
    expect(quiet.baseline.totalBrl).toBeGreaterThan(0)
    const busy = scenarioCost({
      unit,
      baseline,
      scenario: { name: '21 salas, 3 h por dia', simultaneousRooms: 21, hoursPerDay: 3, days: 30 },
    })
    expect(busy.roomHours).toBe(21 * 3 * 30)
    expect(busy.baseline.totalBrl).toBe(quiet.baseline.totalBrl)
    expect(busy.totalBrl).toBeCloseTo(busy.rooms.totalBrl + busy.baseline.totalBrl, 1)
    expect(busy.peakHourBrl).toBeGreaterThan(0)
    expect(busy.peakHourBrl).toBeLessThan(busy.totalBrl)
  })
})
