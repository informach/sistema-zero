import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

test('protected Pygame Zero Frame and Worker use actual native ports, SDK, layer and qualified kernel', () => {
  const script = fileURLToPath(
    new URL('../../../../scripts/tests/python-pgzero-frame-session.test.ts', import.meta.url),
  )
  const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
  const run = spawnSync(process.execPath, ['--no-env-file', 'test', script], {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 20000,
  })
  if (run.status !== 0) throw new Error(run.error?.message ?? run.stderr)
  expect(run.stderr).toContain('4 pass')
  expect(run.stderr).toContain('0 fail')
}, 21000)
