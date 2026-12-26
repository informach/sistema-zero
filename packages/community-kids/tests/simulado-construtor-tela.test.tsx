import { expect, test } from 'bun:test'
import { runIsolatedActivityUi } from './support/isolated-activity-ui'

test('Simulado do Construtor na tentativa e na ficha, em processo isolado', async () => {
  const result = await runIsolatedActivityUi('simulado-construtor.fixture.tsx')
  const diagnostic = result.stdout + result.stderr
  expect(result.timedOut, diagnostic).toBe(false)
  expect(result.code, diagnostic).toBe(0)
  expect(result.passedCases, diagnostic).toBe(10)
}, 30_000)
