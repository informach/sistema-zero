import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { multiplayerPythonExecutable } from '../../../../tests/pythonToolchain'

test('real Pygame Zero Actors: native references, confirmed poses, motion lock and draw guard', () => {
  const script = fileURLToPath(new URL('./__tests__/pgzero_native_test.py', import.meta.url))
  const run = spawnSync(multiplayerPythonExecutable(), ['-I', '-B', '-X', 'utf8', script], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 30_000,
  })
  if (run.error || run.status !== 0)
    throw new Error(`Contrato Pygame Zero/CPython falhou: ${run.error?.message ?? run.stderr}`)
  expect(run.stderr).toContain('Ran 16 tests')
  expect(run.stderr).toContain('OK')
})
