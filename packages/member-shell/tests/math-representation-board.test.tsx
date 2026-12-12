import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('math board input owns an isolated DOM realm', async () => {
  const child = Bun.spawn([process.execPath, 'test', './qa/math-board.fixture.tsx'], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    stdout: 'pipe',
    stderr: 'pipe',
    windowsHide: true,
  })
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
    if (child.exitCode === null) child.kill()
  }
}, 30000)
