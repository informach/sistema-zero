import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('library offer pages preserve bounded navigation, errors and original document lifetime', async () => {
  const root = resolve(import.meta.dir, '../../..')
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--preload',
      './packages/familia/test-setup.ts',
      './packages/familia/tests/fixtures/library-offers-pagination.fixture.tsx',
    ],
    { cwd: root, stdout: 'pipe', stderr: 'pipe' },
  )
  let expired = false
  const timer = setTimeout(() => {
    expired = true
    child.kill('SIGKILL')
  }, 25000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(expired).toBe(false)
    expect(code, (out + err).slice(-20000)).toBe(0)
    expect(/\b4 pass\b/.test(out + err)).toBe(true)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill('SIGKILL')
    await child.exited
  }
}, 30000)
