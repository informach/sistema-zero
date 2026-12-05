import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { MULTIPLAYER_OPERATIONS } from '@sistemazero/core/multiplayer'
import { multiplayerPythonExecutable } from '../../../../tests/pythonToolchain'

const executable = multiplayerPythonExecutable()
const script = fileURLToPath(new URL('./__tests__/authoring_test.py', import.meta.url))
function run(...arguments_: string[]) {
  const result = spawnSync(executable, ['-I', '-B', '-X', 'utf8', script, ...arguments_], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 30_000,
  })
  if (result.error || result.status !== 0)
    throw new Error(`Contrato CPython falhou: ${result.error?.message ?? result.stderr}`)
  return result
}

test('namespace has all 31 canonical concepts without extra author capabilities', () => {
  expect(JSON.parse(run('--ledger').stdout)).toEqual(Object.keys(MULTIPLAYER_OPERATIONS).sort())
})

test('real pinned CPython checks serialization, callbacks, limits and execution revocation', () => {
  const result = run()
  expect(result.stderr).toMatch(/Ran \d+ tests/)
  expect(result.stderr).toContain('OK')
})
