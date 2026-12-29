import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { BRIDGE_DEADLINE_MS } from '@sistemazero/multiplayer-client/bridge'

test(
  'protected pygame-ce Frame session adopts the real Sprite over the real SDK and layer',
  () => {
    const script = fileURLToPath(
      new URL('../../../../scripts/tests/python-pygame-frame-session.test.ts', import.meta.url),
    )
    const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
    const run = spawnSync(process.execPath, ['--no-env-file', 'test', script], {
      cwd: root,
      encoding: 'utf8',
      windowsHide: true,
      timeout: BRIDGE_DEADLINE_MS + 12000,
    })
    if (run.status !== 0) throw new Error(run.error?.message ?? run.stderr)
    expect(run.stderr).toContain('4 pass')
    expect(run.stderr).toContain('0 fail')
  },
  BRIDGE_DEADLINE_MS + 13000,
)
