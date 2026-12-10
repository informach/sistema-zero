import { afterAll, expect, test } from 'bun:test'
import { qualifiedKernel } from '../simulator/__tests__/kernel'
import { restoreGameKitCanvas } from './__fixtures__/game2dAdvanced/gameKitWindow'
import { type AdvancedMatch, openAdvancedMatch, SLOTS } from './__fixtures__/game2dAdvanced/match'
import { compileAdvancedRules } from './__fixtures__/game2dAdvanced/rules'

afterAll(restoreGameKitCanvas)

interface Sample {
  cycle: number
  kernelInstances: number
  entities: number
  replicas: number[]
  /** Personagens desenhados no último quadro de cada janela: réplicas mais o cenário do jogo. */
  drawn: number[]
  listeners: number[]
  memory: number
}

function sample(match: AdvancedMatch, cycle: number): Sample {
  Bun.gc(true)
  const replicas: number[] = []
  const drawn: number[] = []
  const listeners: number[] = []
  for (const slot of SLOTS) {
    const seat = match.seat(slot)
    replicas.push(seat.record.bound.size)
    drawn.push(seat.window.drawnCharacters().length)
    listeners.push(seat.window.listenerCount())
  }
  return {
    cycle,
    kernelInstances: match.room.stats().liveKernelInstances,
    entities: match.seat(1).state?.publicState.entities.length ?? -1,
    replicas,
    drawn,
    listeners,
    memory: process.memoryUsage().rss,
  }
}

// Arquivo próprio: a memória medida é a do processo inteiro.
test('cem recomeços e dez encerramentos: réplicas, ganchos, listeners, kernel e memória estáveis', async () => {
  const kernel = await qualifiedKernel()
  const { rules } = await compileAdvancedRules('competitive-action', kernel.hash)
  const open = () => openAdvancedMatch({ rules, kernel })
  let match = await open()
  const samples: Sample[] = []
  try {
    await match.advance(2)
    for (let cycle = 1; cycle <= 100; cycle++) {
      if (cycle % 10 === 0) {
        await match.close()
        match = await open()
      } else await match.resetRoom()
      // Um restart pela prévia a cada ciclo: ganchos e handles também não podem acumular.
      match.seat(((cycle % 4) + 1) as 1 | 2 | 3 | 4).host.restart()
      await match.advance(2)
      for (const seat of match.seats.values()) expect(seat.record.errors).toEqual([])
      // Leitura feita sobre a partida desta volta (nunca sobre a variável do laço).
      const current = match
      samples.push(sample(current, cycle))
    }
  } finally {
    await match.close()
  }
  const listeners = samples[0]!.listeners
  for (const each of samples) {
    expect(each.kernelInstances).toBe(5)
    expect(each.replicas).toEqual(SLOTS.map(() => each.entities))
    // Um desenho por réplica mais o cenário do jogo: nenhum gancho velho desenhando junto.
    expect(each.drawn).toEqual(SLOTS.map(() => each.entities + 1))
    expect(each.listeners).toEqual(listeners)
  }
  const mean = (from: number, to: number) =>
    samples.slice(from, to).reduce((total, each) => total + each.memory, 0) / (to - from)
  const growth = (mean(90, 100) - mean(10, 20)) / 2 ** 20
  console.log(JSON.stringify({ crescimentoMiB: growth }))
  expect(growth).toBeLessThan(64)
}, 600_000)
