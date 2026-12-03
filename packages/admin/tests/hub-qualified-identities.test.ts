import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('moderação hidrata apenas namespaces factuais sem confundir criador e guarda', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/hub-qualified-identities.fixture.ts'],
    { cwd: fileURLToPath(new URL('..', import.meta.url)), stdout: 'pipe', stderr: 'pipe' },
  )
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ code, output: code === 0 ? '' : stdout + stderr }).toEqual({ code: 0, output: '' })
})
