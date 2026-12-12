import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { createGame2dAdapter } from '../../src/official-extensions/multiplayer/adapters/game2d'
import { bunEnvironment } from './adapter-harness'
import { runResetCycles } from './harness-core'

// Arquivo próprio: a memória medida é a do processo inteiro.
test('cem recomeços e dez encerramentos: réplicas, listeners, kernel e memória estáveis', async () => {
  const measurements: ReturnType<typeof process.memoryUsage>[] = []
  const { samples, checks } = await runResetCycles(
    {
      engineId: 'game-2d',
      mode: 'cooperative',
      target: 'browser',
      adapter: { name: 'official', create: createGame2dAdapter },
      environment: await bunEnvironment(),
    },
    {
      cycles: 100,
      disposeEvery: 10,
      // Coleta forçada antes de medir: as memórias WASM (32 MiB cada) só voltam ao sistema depois
      // que o coletor solta as instâncias descartadas.
      memory: () => {
        Bun.gc(true)
        const measured = process.memoryUsage()
        measurements.push(measured)
        return measured.rss
      },
    },
  ).catch((error: unknown) => {
    console.error('Falha no ciclo real do Multiplayer', {
      completedMeasurements: measurements.length,
      recentMemory: measurements.slice(-3),
      failedMemory: process.memoryUsage(),
      hostMemory: [
        '/proc/self/status',
        '/proc/self/limits',
        '/proc/meminfo',
        '/sys/fs/cgroup/memory.current',
        '/sys/fs/cgroup/memory.max',
        '/sys/fs/cgroup/memory.events',
      ].map((path) => ({
        path,
        value: existsSync(path)
          ? readFileSync(path, 'utf8')
              .split('\n')
              .filter((line) =>
                /^(Vm|Threads:|Max address space|Max resident set|Max data size|MemAvailable:|SwapFree:|\d+$|(?:oom|high|max|low)\b)/.test(
                  line,
                ),
              )
              .join('\n')
          : null,
      })),
    })
    throw error
  })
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
  // Memória do processo: média de dez ciclos depois do aquecimento contra a dos dez últimos.
  const mean = (from: number, to: number) =>
    samples.slice(from, to).reduce((total, sample) => total + sample.memory!, 0) / (to - from)
  const warm = mean(10, 20)
  const last = mean(90, 100)
  console.log(
    JSON.stringify({ rssAquecido: warm, rssFinal: last, crescimentoMiB: (last - warm) / 2 ** 20 }),
  )
  expect(last - warm).toBeLessThan(64 * 2 ** 20)
}, 600_000)
