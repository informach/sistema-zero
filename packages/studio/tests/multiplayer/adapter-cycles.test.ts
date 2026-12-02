import { expect, test } from 'bun:test'
import { createGame2dAdapter } from '../../src/official-extensions/multiplayer/adapters/game2d'
import { bunEnvironment } from './adapter-harness'
import { runResetCycles } from './harness-core'

// Arquivo próprio: a memória medida é a do processo inteiro.
test('cem recomeços e dez encerramentos: réplicas, listeners, kernel e memória estáveis', async () => {
  const { samples, checks } = await runResetCycles(
    {
      engineId: 'game-2d',
      mode: 'cooperative',
      target: 'browser',
      adapter: { name: 'official', create: createGame2dAdapter },
      environment: await bunEnvironment(),
    },
    { cycles: 100, disposeEvery: 10, memory: () => process.memoryUsage().rss },
  )
  expect(
    checks
      .filter((check) => !check.passed)
      .map((check) => `${check.name}: ${check.detail}`)
      .join('\n'),
  ).toBe('')
  expect(samples).toHaveLength(100)
  expect(samples.filter((sample) => sample.kind === 'encerramento')).toHaveLength(10)
  const listeners = samples[0]!.listenerDelta
  for (const sample of samples) {
    // Uma autoridade e quatro previsões: nada sobra das rodadas anteriores.
    expect(sample.kernelInstances).toBe(5)
    expect(sample.replicas).toEqual([
      sample.entities,
      sample.entities,
      sample.entities,
      sample.entities,
    ])
    expect(sample.listenerDelta).toEqual(listeners)
  }
  // Memória do processo: depois do aquecimento, sem crescer com os ciclos.
  const warm = samples[9]!.memory!
  const last = samples.at(-1)!.memory!
  console.log(
    JSON.stringify({ rssAquecido: warm, rssFinal: last, crescimentoMiB: (last - warm) / 2 ** 20 }),
  )
  expect(last - warm).toBeLessThan(96 * 2 ** 20)
}, 600_000)
