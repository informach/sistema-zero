import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

test('real Worker protocol serializes the interpreter double through native SDK and parent turns', () => {
  const script = fileURLToPath(
    new URL(
      '../../../../scripts/tests/python-multiplayer-worker-lifecycle.test.ts',
      import.meta.url,
    ),
  )
  const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
  const run = spawnSync(process.execPath, ['--no-env-file', 'test', script], {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 18000,
  })
  if (run.status !== 0) throw new Error(run.error?.message ?? run.stderr)
  expect(run.stderr).toContain('1 pass')
  expect(run.stderr).toContain('0 fail')
}, 19000)
