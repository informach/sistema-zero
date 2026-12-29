import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { MULTIPLAYER_OPERATIONS } from '@sistemazero/core/multiplayer'
import { multiplayerPythonExecutable } from '../../../../tests/pythonToolchain'

const executable = multiplayerPythonExecutable()
const script = fileURLToPath(new URL('./__tests__/authoring_test.py', import.meta.url))
function run(path: string, ...arguments_: string[]) {
  const result = spawnSync(executable, ['-I', '-B', '-X', 'utf8', path, ...arguments_], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 30_000,
  })
  if (result.error || result.status !== 0)
    throw new Error(`Contrato CPython falhou: ${result.error?.message ?? result.stderr}`)
  return result
}

test('namespace has all 31 canonical concepts without extra author capabilities', () => {
  expect(JSON.parse(run(script, '--ledger').stdout)).toEqual(
    Object.keys(MULTIPLAYER_OPERATIONS).sort(),
  )
})

test('real pinned CPython checks serialization, callbacks, limits and execution revocation', () => {
  const result = run(script)
  expect(result.stderr).toMatch(/Ran \d+ tests/)
  expect(result.stderr).toContain('OK')
})

test('interpreter owner preserves lifetime, callbacks and author traces with explicit unit FFI/native doubles', () => {
  const ownerScript = fileURLToPath(
    new URL('./__tests__/interpreter_owner_test.py', import.meta.url),
  )
  const result = run(ownerScript)
  expect(result.stderr).toMatch(/Ran \d+ tests/)
  expect(result.stderr).toContain('OK')
})
