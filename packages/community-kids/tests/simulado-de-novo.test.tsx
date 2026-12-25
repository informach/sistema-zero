import { expect, test } from 'bun:test'
import { runIsolatedActivityUi } from './support/isolated-activity-ui'

test('Fazer de novo e Fazer outra prova nas seis cascas, em processo isolado', async () => {
  const result = await runIsolatedActivityUi('simulado-de-novo.fixture.tsx')
  const diagnostic = result.stdout + result.stderr
  expect(result.timedOut, diagnostic).toBe(false)
  expect(result.code, diagnostic).toBe(0)
  expect(result.passedCases, diagnostic).toBe(6)
}, 30_000)
