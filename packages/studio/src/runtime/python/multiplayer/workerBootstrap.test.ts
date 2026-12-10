import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

test('Worker bootstrap validation uses real native ports and kernel metadata without admitting them', () => {
  const script = fileURLToPath(
    new URL(
      '../../../../scripts/tests/python-multiplayer-worker-bootstrap.test.ts',
      import.meta.url,
    ),
  )
  const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
  const run = spawnSync(process.execPath, ['--no-env-file', 'test', script], {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 10000,
  })
  if (run.status !== 0) throw new Error(run.error?.message ?? run.stderr)
  expect(run.stderr).toContain('2 pass')
  expect(run.stderr).toContain('0 fail')
}, 11000)
