import { expect, test } from 'bun:test'
import { runIsolatedActivityUi } from './support/isolated-activity-ui'

test('jogos da Faísca: abertura e trilha da biblioteca em processo isolado', async () => {
  const result = await runIsolatedActivityUi('faisca-games-kids.fixture.tsx')
  const diagnostic = result.stdout + result.stderr
  expect(result.timedOut, diagnostic).toBe(false)
  expect(result.code, diagnostic).toBe(0)
  expect(result.passedCases, diagnostic).toBe(12)
}, 30_000)
