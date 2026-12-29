import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

test('live workspace handoff and durable drafts through the real UI', async () => {
  // Bun shares the module cache across files. Run this real-component test in a
  // separate process so other tests' next/dynamic Studio doubles cannot replace it.
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/live-workspace-review.tsx'],
    {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      // Preserve the last completed assertion even when the child cannot exit.
      stdout: 'inherit',
      stderr: 'inherit',
      windowsHide: true,
      timeout: 14_000,
      killSignal: 'SIGKILL',
    },
  )
  try {
    expect(await child.exited).toBe(0)
  } finally {
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 15_000)
