import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('histórico de aulas: captura, passo das crianças e recusas em processo isolado', async () => {
  const child = Bun.spawn([process.execPath, 'test', './tests/fixtures/learning-history-ui.tsx'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    stdout: 'pipe',
    stderr: 'pipe',
  })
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
