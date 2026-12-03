import { expect, test } from 'bun:test'

test('certificados próprios e bloco usam modos, sessão original e downloads históricos', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/native-certificates.fixture.tsx'],
    { stdout: 'pipe', stderr: 'pipe' },
  )
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(code, out + err).toBe(0)
}, 30_000)
