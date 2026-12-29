import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

test('private R2 wrappers sanitize SDK failures in an isolated process without network', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--preload',
      resolve(import.meta.dirname, 'setup-env.ts'),
      resolve(import.meta.dirname, 'fixtures/r2-private-error.fixture.ts'),
    ],
    {
      cwd: resolve(import.meta.dirname, '../../..'),
      stdout: 'pipe',
      stderr: 'pipe',
      windowsHide: true,
    },
  )
  const timer = setTimeout(() => child.kill(), 25_000)
  try {
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    const output = `${stdout}${stderr}`.slice(-16_000)
    expect(code, output).toBe(0)
    expect(output).toMatch(/\b10 pass\b/)
    expect(output).toMatch(/\b0 fail\b/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 28_000)
