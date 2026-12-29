import { describe, expect, test } from 'bun:test'
import {
  startFixedRateTicker,
  type TickerTimers,
} from '../../src/infrastructure/colyseus/fixed-rate-ticker'

const PERIOD = 1000 / 30

/**
 * Relógio de mentira com laço de eventos: cada disparo sai `lag(n)` ms depois do prazo pedido, como
 * os disparos atrasados do laço ocupado (a staging mede ~4 ms por disparo).
 */
function lateTimers(lag: (n: number) => number) {
  let clock = 0
  let fired = 0
  const queue: { at: number; run: () => void; id: number }[] = []
  let ids = 0
  const timers: TickerTimers = {
    now: () => clock,
    setTimeout(run, ms) {
      const id = ++ids
      queue.push({ at: clock + ms + lag(fired++), run, id })
      return id
    },
    clearTimeout(handle) {
      const index = queue.findIndex((item) => item.id === handle)
      if (index >= 0) queue.splice(index, 1)
    },
  }
  return {
    timers,
    /** Anda o relógio até `until` ms, disparando o que vencer, na ordem. */
    runUntil(until: number) {
      for (;;) {
        queue.sort((a, b) => a.at - b.at)
        const first = queue[0]
        if (!first || first.at > until) break
        queue.shift()
        clock = first.at
        first.run()
      }
      clock = until
    },
  }
}

describe('o relógio do tick da sala', () => {
  test('com 4 ms de atraso em cada disparo, anda a 30 Hz (o setInterval andava a ~27,7)', () => {
    const fake = lateTimers(() => 4)
    let ticks = 0
    startFixedRateTicker(
      PERIOD,
      () => {
        ticks++
      },
      fake.timers,
    )
    fake.runUntil(60_000)
    // 60 s a 30 Hz: 1.800 ticks (o último ponto da grade pode estar a caminho).
    expect(ticks).toBeGreaterThanOrEqual(1_799)
    expect(ticks).toBeLessThanOrEqual(1_800)
  })

  test('atraso variável abaixo de um período: nenhum tick a mais nem a menos', () => {
    const fake = lateTimers((n) => (n * 7) % 30)
    let ticks = 0
    startFixedRateTicker(
      PERIOD,
      () => {
        ticks++
      },
      fake.timers,
    )
    fake.runUntil(10_000)
    expect(ticks).toBeGreaterThanOrEqual(299)
    expect(ticks).toBeLessThanOrEqual(300)
  })

  test('parada longa do processo: os ticks perdidos não voltam em rajada', () => {
    // O 10º disparo sai 1 s atrasado (o processo parou); os outros, na hora.
    const fake = lateTimers((n) => (n === 10 ? 1_000 : 0))
    const at: number[] = []
    startFixedRateTicker(
      PERIOD,
      () => {
        at.push(fake.timers.now())
      },
      fake.timers,
    )
    fake.runUntil(3_000)
    const gaps = at.slice(1).map((value, index) => value - at[index]!)
    // Depois da parada, o próximo tick espera o ponto seguinte da grade (nunca dois de uma vez).
    expect(Math.min(...gaps)).toBeGreaterThan(0)
    expect(gaps.filter((gap) => gap > 900)).toHaveLength(1)
    // Os ~30 ticks do segundo parado ficaram para trás: 3 s menos 1 s de parada.
    expect(at.length).toBeGreaterThanOrEqual(59)
    expect(at.length).toBeLessThanOrEqual(61)
  })

  test('parado, não dispara mais', () => {
    const fake = lateTimers(() => 0)
    let ticks = 0
    const ticker = startFixedRateTicker(
      PERIOD,
      () => {
        ticks++
      },
      fake.timers,
    )
    fake.runUntil(1_000)
    ticker.stop()
    const before = ticks
    fake.runUntil(5_000)
    expect(ticks).toBe(before)
  })

  test('parar de dentro do próprio tick não agenda o seguinte', () => {
    const fake = lateTimers(() => 0)
    let ticks = 0
    const ticker = startFixedRateTicker(
      PERIOD,
      () => {
        ticks++
        if (ticks === 3) ticker.stop()
      },
      fake.timers,
    )
    fake.runUntil(2_000)
    expect(ticks).toBe(3)
  })
})

for (const { nome, fim, ate, esperados } of [
  {
    nome: 'um passo de 38 ms não perde o próximo ponto nem sobrepõe passos',
    fim: 68,
    ate: 120,
    esperados: [30, 68, 90, 120],
  },
  {
    nome: 'uma pausa longa durante o passo não acumula disparos',
    fim: 1040,
    ate: 1080,
    esperados: [30, 1040, 1050, 1080],
  },
]) {
  test(nome, async () => {
    const fake = lateTimers(() => 0)
    const step = Promise.withResolvers<void>()
    const at: number[] = []
    startFixedRateTicker(
      30,
      () => {
        at.push(fake.timers.now())
        if (at.length === 1) return step.promise
      },
      fake.timers,
    )
    fake.runUntil(fim)
    expect(at).toEqual([30])
    step.resolve()
    await step.promise
    fake.runUntil(ate)
    expect(at).toEqual(esperados)
  })
}

test('parar a sala durante um passo impede que a conclusão rearme o relógio', async () => {
  const fake = lateTimers(() => 0)
  const step = Promise.withResolvers<void>()
  let ticks = 0
  const ticker = startFixedRateTicker(
    30,
    () => {
      ticks++
      return step.promise
    },
    fake.timers,
  )
  fake.runUntil(30)
  ticker.stop()
  step.resolve()
  await step.promise
  fake.runUntil(300)
  expect(ticks).toBe(1)
})
