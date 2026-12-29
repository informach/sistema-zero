import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('página de duplas conserva sessão própria e suporte no SSR isolado', async () => {
  const child = Bun.spawn(
    [process.execPath, '--no-env-file', 'test', './tests/fixtures/pairs-page.fixture.tsx'],
    { cwd: fileURLToPath(new URL('..', import.meta.url)), stdout: 'pipe', stderr: 'pipe' },
  )
  const [code, out, err] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect(code, out + err).toBe(0)
}, 15000)
