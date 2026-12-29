import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('Meu espaço não espera dados secundários nem amplia o acesso do Estúdio', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/meu-espaco-leitura.fixture.tsx'],
    {
      cwd: resolve(import.meta.dir, '..'),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(code, out + err).toBe(0)
}, 30000)
