import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('private current-owned lesson client, routes, codecs and original signing windows', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      './tests/fixtures/current-owned-lesson-creations.fixture.ts',
    ],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe' },
  )
  const timer = setTimeout(() => child.kill(), 55000)
  try {
    const [out, err, code] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ])
    expect(code, out + err).toBe(0)
  } finally {
    clearTimeout(timer)
  }
}, 60000)
