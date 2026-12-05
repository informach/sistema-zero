import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { multiplayerPythonExecutable } from '../../../../tests/pythonToolchain'

const executable = multiplayerPythonExecutable()

test('real bundled Turtle owns native references and poses without author getter or drawing effects', () => {
  const script = fileURLToPath(new URL('./__tests__/turtle_native_test.py', import.meta.url))
  const result = spawnSync(executable, ['-I', '-B', '-X', 'utf8', script], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 30_000,
  })
  if (result.error || result.status !== 0)
    throw new Error(`Contrato Turtle/CPython falhou: ${result.error?.message ?? result.stderr}`)
  expect(result.stderr).toContain('Ran 24 tests')
  expect(result.stderr).toContain('OK')
})

test('native and ordinary Turtle geometry share the pinned CPython formulas without fake receivers', () => {
  const script = fileURLToPath(
    new URL('../../../../scripts/turtle/test_native_geometry.py', import.meta.url),
  )
  const result = spawnSync(executable, ['-I', '-B', '-X', 'utf8', script], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 30_000,
  })
  if (result.error || result.status !== 0)
    throw new Error(`Geometria Turtle/CPython falhou: ${result.error?.message ?? result.stderr}`)
  expect(result.stderr).toContain('Ran 4 tests')
  expect(result.stderr).toContain('OK')
})
