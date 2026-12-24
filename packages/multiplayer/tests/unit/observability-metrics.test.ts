import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  Counter,
  Histogram,
  MultiplayerMetrics,
} from '../../src/infrastructure/observability/metrics'

describe('MP-54: métricas sem cardinalidade crescente', () => {
  test('ids de sala, perfil ou conta nunca viram série nova', () => {
    const metrics = new MultiplayerMetrics()
    metrics.refusals.inc({ code: 'CAPACITY_REACHED', cause: 'global-rooms' })
    metrics.roomCreateMs.observe(12, { outcome: 'created' })
    const before = metrics.seriesCount()
    for (let n = 0; n < 5_000; n++) {
      const id = randomUUID()
      metrics.refusals.inc({ code: id, cause: id })
      metrics.roomCreateMs.observe(n % 900, { outcome: id })
    }
    // Os valores desconhecidos dobram numa série `other` só, uma vez por métrica.
    expect(metrics.seriesCount()).toBe(before + 2)
    const text = metrics.prometheus()
    expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/)
    expect(text).toContain('mp_refusals_total{cause="other",code="other"} 5000')
    expect(text).toContain('mp_refusals_total{cause="global-rooms",code="CAPACITY_REACHED"} 1')
  })

  test('rótulo que a métrica não declara não entra no texto', () => {
    const counter = new Counter('mp_teste_total', 'teste', { kind: ['a'] })
    counter.inc({ kind: 'a', roomId: randomUUID() } as never)
    expect(counter.lines()).toEqual(['mp_teste_total{kind="a"} 1'])
  })

  test('o histograma acumula baldes, soma e contagem; valor inválido não entra', () => {
    const histogram = new Histogram('mp_teste_ms', 'teste', [1, 10, 100])
    for (const value of [0.5, 5, 50, 500, Number.NaN, -1]) histogram.observe(value)
    expect(histogram.count()).toBe(4)
    expect(histogram.quantile(0.5)).toBe(10)
    expect(histogram.quantile(1)).toBe(Number.POSITIVE_INFINITY)
    expect(histogram.lines()).toEqual([
      'mp_teste_ms_bucket{le="1"} 1',
      'mp_teste_ms_bucket{le="10"} 2',
      'mp_teste_ms_bucket{le="100"} 3',
      'mp_teste_ms_bucket{le="+Inf"} 4',
      'mp_teste_ms_sum 555.5',
      'mp_teste_ms_count 4',
    ])
    expect(() => new Histogram('mp_x_ms', 'x', [5, 1])).toThrow()
    expect(() => new Counter('sala_por_id_total', 'x')).toThrow()
  })

  test('as medidas da coleta saem só quando há valor', () => {
    const metrics = new MultiplayerMetrics({ localRooms: () => 3, memoryUsedBytes: () => null })
    const text = metrics.prometheus()
    expect(text).toContain('mp_rooms_local 3')
    expect(text).not.toContain('mp_memory_used_bytes')
  })
})
