import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('atividades atravessam proxy HTTP real com prova do documento em processo isolado', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      './packages/community-kids/tests/fixtures/activity-document-session.fixture.tsx',
    ],
    { cwd: resolve(import.meta.dir, '../../..'), stdout: 'pipe', stderr: 'pipe' },
  )
  const [code, out, err] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect(code, out + err).toBe(0)
}, 15000)
