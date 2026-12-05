import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('private signing retains the factual source lease across host clock skew', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      './tests/fixtures/current-owned-lesson-window.fixture.ts',
    ],
    { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe' },
  )
  const timer = setTimeout(() => child.kill(), 20000)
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
}, 25000)
