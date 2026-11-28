import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

// A moderação montada de verdade precisa de um `next/navigation` trocado (lote 7).
// `mock.module` vale para o processo inteiro, então a prova roda num processo só dela.
test('Moderação: a fila de pedidos de revisão e a decisão com recado', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/moderation-appeals.fixture.tsx'],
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
