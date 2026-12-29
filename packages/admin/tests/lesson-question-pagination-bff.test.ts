import { expect, test } from 'bun:test'

test('question BFF preserves the strict cursor and refuses invalid or incomplete pages', () => {
  const result = Bun.spawnSync(
    [process.execPath, 'test', './tests/fixtures/lesson-question-pagination.fixture.ts'],
    {
      cwd: import.meta.dir.replace(/[\\/]tests$/, ''),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  expect(
    result.exitCode,
    new TextDecoder().decode(result.stdout) + new TextDecoder().decode(result.stderr),
  ).toBe(0)
})
