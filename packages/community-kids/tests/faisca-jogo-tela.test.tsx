import { expect, test } from 'bun:test'
import { runIsolatedActivityUi } from './support/isolated-activity-ui'

test('tela de jogo da Faísca: rodadas, festa, adulto, Sair e fim em processo isolado', async () => {
  const result = await runIsolatedActivityUi('faisca-jogo-tela.fixture.tsx')
  const diagnostic = result.stdout + result.stderr
  expect(result.timedOut, diagnostic).toBe(false)
  expect(result.code, diagnostic).toBe(0)
  expect(result.passedCases, diagnostic).toBe(10)
}, 30_000)
