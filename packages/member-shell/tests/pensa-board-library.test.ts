import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('acervo Pensa usa o quadro real sem edição, IA ou troca silenciosa de sujeito', async () => {
  const child = Bun.spawn(
    [process.execPath, '--no-env-file', 'test', './qa/pensa-board-library.fixture.tsx'],
    {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  if (code !== 0) throw Error(stdout + stderr)
  expect(code).toBe(0)
}, 20_000)
