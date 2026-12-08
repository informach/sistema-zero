import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('o player real não alcança catálogo, gabaritos ou avaliadores privados mesmo antes do tree-shaking', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      resolve(import.meta.dirname, 'fixtures/activity-public-bundle.ts'),
      'player',
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 12_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, out + err).toBe(0)
    expect(out).toContain('activity-bundle-player: ok')
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 15_000)
