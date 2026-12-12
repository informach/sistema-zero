import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('o acervo lê por página, exporta sem edição e recusa respostas de um documento encerrado', async () => {
  const child = Bun.spawn(
    [process.execPath, '--no-env-file', 'test', './qa/own-creation-library.fixture.tsx'],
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
