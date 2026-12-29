import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('documento da biblioteca: transporte/BFF nativos isolados', async () => {
  const child = Bun.spawn(
    [process.execPath, '--no-env-file', 'test', './tests/fixtures/library-document-session.ts'],
    { cwd: fileURLToPath(new URL('..', import.meta.url)), stdout: 'pipe', stderr: 'pipe' },
  )
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ code, output: code === 0 ? '' : stdout + stderr }).toEqual({ code: 0, output: '' })
}, 15000)
