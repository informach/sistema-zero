import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { multiplayerPythonExecutable } from '../../../../tests/pythonToolchain'

test('real interpreter installs the Pygame Zero controller, keeps author imports and binds the real Actor', () => {
  const script = fileURLToPath(new URL('./__tests__/pgzero_installer_test.py', import.meta.url))
  const run = spawnSync(multiplayerPythonExecutable(), ['-I', '-B', '-X', 'utf8', script], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 30000,
  })
  if (run.error || run.status !== 0) throw new Error(run.error?.message ?? run.stderr)
  expect(run.stderr).toContain('Ran 8 tests')
  expect(run.stderr).toContain('OK')
})
