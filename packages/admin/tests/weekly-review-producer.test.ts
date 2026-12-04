import { expect, test } from 'bun:test'

test('o transporte real de fechamento combina JWT e assinatura do produtor', () => {
  const result = Bun.spawnSync(
    [process.execPath, 'test', './tests/fixtures/weekly-review-producer.fixture.ts'],
    {
      cwd: import.meta.dir.replace(/[\\/]tests$/, ''),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  expect(result.exitCode, `${result.stdout.toString()}\n${result.stderr.toString()}`).toBe(0)
})
