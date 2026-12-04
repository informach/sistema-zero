import { expect, test } from 'bun:test'

test('a ficha e o BFF preservam o filtro exato de e-mail até o Payments', () => {
  const result = Bun.spawnSync(
    [process.execPath, 'test', './tests/fixtures/family-payment-email-review.fixture.ts'],
    { cwd: import.meta.dir.replace(/[\\/]tests$/, ''), stdout: 'pipe', stderr: 'pipe' },
  )
  const output = `${new TextDecoder().decode(result.stdout)}\n${new TextDecoder().decode(result.stderr)}`
  expect(result.exitCode, output).toBe(0)
})
