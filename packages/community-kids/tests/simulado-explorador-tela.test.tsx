import { expect, test } from 'bun:test'
import { runIsolatedActivityUi } from './support/isolated-activity-ui'

test('Simulado do Explorador na tentativa e na ficha, em processo isolado', async () => {
  const result = await runIsolatedActivityUi('simulado-explorador.fixture.tsx')
  const diagnostic = result.stdout + result.stderr
  expect(result.timedOut, diagnostic).toBe(false)
  expect(result.code, diagnostic).toBe(0)
  expect(result.passedCases, diagnostic).toBe(4)
}, 30_000)
