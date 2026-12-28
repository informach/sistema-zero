import { expect, test } from 'bun:test'
import { runIsolatedActivityUi } from './support/isolated-activity-ui'

test('jogos do Construtor: a demonstração de cada rodada joga na tela de verdade', async () => {
  const result = await runIsolatedActivityUi('construtor-demonstracoes.fixture.tsx')
  const diagnostic = result.stdout + result.stderr
  expect(result.timedOut, diagnostic).toBe(false)
  expect(result.code, diagnostic).toBe(0)
  expect(result.passedCases, diagnostic).toBe(3)
}, 30_000)
