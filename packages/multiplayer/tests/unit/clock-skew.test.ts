import { describe, expect, test } from 'bun:test'
import { CLOCK_SKEW_LIMIT_MS, ClockSkewWatch } from '../../src/application/operations/clock-skew'

// MP-25: o relógio do processo fora do relógio do banco é detectado; o nó deixa de ficar pronto.

describe('relógio desalinhado', () => {
  test('dentro do limite fica pronto; fora dele, detecta, registra e volta quando realinha', async () => {
    let wall = 1_000_000
    let database = wall
    const events: [string, unknown][] = []
    const watch = new ClockSkewWatch({
      databaseNow: async () => database,
      wall: () => wall,
      log: (event, details) => events.push([event, details]),
    })
    expect(await watch.check()).toBe(true)
    database = wall + CLOCK_SKEW_LIMIT_MS
    expect(await watch.check()).toBe(true)
    database = wall - CLOCK_SKEW_LIMIT_MS - 1
    expect(await watch.check()).toBe(false)
    expect(watch.ok).toBe(false)
    expect(watch.lastSkewMs).toBe(-CLOCK_SKEW_LIMIT_MS - 1)
    // Continua fora: não registra de novo.
    expect(await watch.check()).toBe(false)
    wall += 10
    database = wall
    expect(await watch.check()).toBe(true)
    expect(events).toEqual([
      ['clock.skew_detected', { skewMs: -CLOCK_SKEW_LIMIT_MS - 1 }],
      ['clock.skew_recovered', { skewMs: 0 }],
    ])
  })

  test('medida inconclusiva (banco fora ou ida e volta longa) não muda o estado', async () => {
    let wall = 0
    let mode: 'down' | 'slow' | 'skewed' = 'skewed'
    const watch = new ClockSkewWatch({
      databaseNow: async () => {
        if (mode === 'down') throw new Error('banco fora')
        if (mode === 'slow') wall += 5_000
        return wall + 60_000
      },
      wall: () => wall,
    })
    expect(await watch.check()).toBe(false)
    mode = 'down'
    expect(await watch.check()).toBe(false)
    mode = 'slow'
    expect(await watch.check()).toBe(false)
    expect(watch.lastSkewMs).toBe(60_000)
  })
})
