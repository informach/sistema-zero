import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

// Os mocks de módulo ficam num processo à parte (como as páginas de curso).
test('a página pública do resumo do Realizador (/resumo/[token])', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/realizador-resumo-publico.fixture.tsx'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe' },
  )
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(code, out + err).toBe(0)
  expect(out + err).toMatch(/\b2 pass\b/)
}, 30000)
