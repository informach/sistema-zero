import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dir, '../..')
test('a suíte isolada sempre constrói e executa os testes reais no CI', () => {
  const workflow = readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8')
  expect(workflow).toContain('run: bun --no-env-file scripts/multiplayer/test-foundation.ts')
  const runner = readFileSync(resolve(root, 'scripts/multiplayer/test-foundation.ts'), 'utf8')
  expect(runner).toContain('await buildKernel(true)')
  expect(runner).toContain('packages/multiplayer/tests')
  expect(runner).toContain('packages/multiplayer-sim/tests')
  expect(runner).not.toContain('--pass-with-no-tests')
})
