import { expect, test } from 'bun:test'
import { createGame2dAdapter } from '../../src/official-extensions/multiplayer/adapters/game2d'
import { bunEnvironment } from './adapter-harness'
import { runResetCycles } from './harness-core'

test('falha na reabertura conserva o erro original depois de encerrar a partida anterior', async () => {
  const original = new Error('A janela da nova partida não abriu')
  const environment = await bunEnvironment()
  let windows = 0
  await expect(
    runResetCycles(
      {
        engineId: 'game-2d',
        mode: 'cooperative',
        target: 'browser',
        adapter: { name: 'official', create: createGame2dAdapter },
        environment: {
          ...environment,
          createWindow(slot) {
            if (++windows === 5) throw original
            return environment.createWindow(slot)
          },
        },
      },
      { cycles: 1, disposeEvery: 1 },
    ),
  ).rejects.toBe(original)
  expect(windows).toBe(5)
}, 60_000)
