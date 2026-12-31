import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('sete dias no Família, do marco à ativação e ao fim', async () => {
  const child = Bun.spawn(
    [process.execPath, '--no-env-file', 'test', './tests/fixtures/semana-route.fixture.ts'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe' },
  )
  const [code, out, err] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect(code, out + err).toBe(0)
}, 30_000)
