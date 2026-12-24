import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { BRIDGE_DEADLINE_MS } from '@sistemazero/multiplayer-client/bridge'

test(
  'protected Raylib 2D and 3D frame-session over the real SDK and matching native ports',
  () => {
    const script = fileURLToPath(
      new URL('../../../../scripts/tests/python-raylib-frame-session.test.ts', import.meta.url),
    )
    const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
    const run = spawnSync(process.execPath, ['--no-env-file', 'test', script], {
      cwd: root,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 2 * BRIDGE_DEADLINE_MS + 24000,
    })
    if (run.status !== 0) throw new Error(run.error?.message ?? run.stderr)
    expect(run.stderr).toContain('8 pass')
    expect(run.stderr).toContain('0 fail')
  },
  2 * BRIDGE_DEADLINE_MS + 26000,
)
