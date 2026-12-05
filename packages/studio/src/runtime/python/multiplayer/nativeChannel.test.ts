import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { BRIDGE_DEADLINE_MS } from '@sistemazero/multiplayer-client/bridge'

// The Studio DOM preload replaces MessagePort but not native MessageChannel.
// Qualify the real matching receiving realm in an isolated Bun process instead
// of patching production code or emulating MessagePort for this test.
test(
  'native Frame/Worker transport uses real matching ports, ordering, abort and deadlines',
  () => {
    const script = fileURLToPath(
      new URL('../../../../scripts/tests/python-native-channel.test.ts', import.meta.url),
    )
    const root = fileURLToPath(new URL('../../../../../../', import.meta.url))
    const run = spawnSync(process.execPath, ['--no-env-file', 'test', script], {
      cwd: root,
      encoding: 'utf8',
      windowsHide: true,
      timeout: BRIDGE_DEADLINE_MS + 7000,
    })
    if (run.status !== 0) throw new Error(run.error?.message ?? run.stderr)
    expect(run.stderr).toContain('5 pass')
    expect(run.stderr).toContain('0 fail')
  },
  BRIDGE_DEADLINE_MS + 8000,
)
