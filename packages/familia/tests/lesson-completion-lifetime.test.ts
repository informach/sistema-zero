import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('lesson completion effects stay with the original account, SID and mounted player', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      './tests/fixtures/lesson-completion-lifetime.fixture.tsx',
    ],
    {
      cwd: resolve(import.meta.dir, '..'),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const deadline = setTimeout(() => child.kill(), 25000)
  try {
    const [out, err, code] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ])
    expect(code, out + err).toBe(0)
  } finally {
    clearTimeout(deadline)
  }
}, 30000)
