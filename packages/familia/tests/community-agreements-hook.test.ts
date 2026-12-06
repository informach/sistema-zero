import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('aceite da comunidade: React/DOM em processo isolado', async () => {
  const child = Bun.spawn([process.execPath, 'test', './qa/community-agreements.fixture.tsx'], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [stdout, stderr, status] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])
  expect(status, stdout + stderr).toBe(0)
}, 30000)
