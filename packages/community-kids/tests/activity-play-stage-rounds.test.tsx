import { expect, test } from 'bun:test'
import { runIsolatedActivityUi } from './support/isolated-activity-ui'

test('rodadas do Jogo de Treino e troca de palco em processo próprio', async () => {
  const result = await runIsolatedActivityUi('activity-play-stage-rounds.fixture.tsx')
  if (result.code !== 0 || result.timedOut) throw new Error(result.stdout + result.stderr)
  expect(result.passedCases).toBe(3)
}, 30000)
