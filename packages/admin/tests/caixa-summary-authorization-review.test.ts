import { expect, test } from 'bun:test'

test('o resumo da Caixa revalida o alcance atual e a retirada de acesso protegido', () => {
  const result = Bun.spawnSync(
    [process.execPath, 'test', './tests/fixtures/caixa-summary-authorization-review.fixture.ts'],
    { cwd: import.meta.dir.replace(/[\\/]tests$/, ''), stdout: 'pipe', stderr: 'pipe' },
  )
  const output = `${new TextDecoder().decode(result.stdout)}\n${new TextDecoder().decode(result.stderr)}`
  expect(result.exitCode, output).toBe(0)
})
