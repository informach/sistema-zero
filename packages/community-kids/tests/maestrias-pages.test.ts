import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// Revisão do C3: processo próprio, porque o fixture troca módulos do servidor (`mock.module`).
test('Maestrias sem a classificação do perfil mostram o aviso de indisponível', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/maestrias-pages.fixture.tsx'],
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
}, 120000)
