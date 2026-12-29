import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('coleção nativa discrimina prévia e estudo nas páginas reais', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/native-course-collection.fixture.tsx'],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe' },
  )
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(code, out + err).toBe(0)
}, 30000)
