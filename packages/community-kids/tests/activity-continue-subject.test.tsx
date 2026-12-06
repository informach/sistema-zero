import { expect, test } from 'bun:test'
import { runIsolatedActivityUi } from './support/isolated-activity-ui'

test('continuar atividade conserva o sujeito em processo isolado', async () => {
  const result = await runIsolatedActivityUi('activity-continue-subject.fixture.tsx')
  const diagnostic = result.stdout + result.stderr
  expect(result.timedOut, diagnostic).toBe(false)
  expect(result.code, diagnostic).toBe(0)
  expect(result.passedCases, diagnostic).toBeGreaterThan(0)
}, 30_000)
