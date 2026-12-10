import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

/**
 * Revisão do C2: a leitura do player do tablet e as páginas da aula e da atividade, num processo
 * próprio (a fixture troca os módulos do servidor e não pode vazar para os outros arquivos).
 */
test('o tablet: a aula trancada pela sequência e o concluir que vem do Members', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/school-tablet-pages.fixture.tsx'],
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
}, 60_000)
