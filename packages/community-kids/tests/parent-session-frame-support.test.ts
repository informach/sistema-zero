import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('a área dos pais reconhece a sessão de suporte da conta', async () => {
  // As fronteiras externas falsas ficam em um processo isolado, como no teste do Pensa.
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/parent-session-frame-support.tsx'],
    {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ exitCode, output: exitCode === 0 ? '' : stdout + stderr }).toEqual({
    exitCode: 0,
    output: '',
  })
}, 30_000)
