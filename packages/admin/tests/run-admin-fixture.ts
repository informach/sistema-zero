import { expect } from 'bun:test'
import { resolve } from 'node:path'

/** O DOM e os mocks de módulos de uma prova não alteram as APIs nativas usadas por outra. */
export function runAdminFixture(fixture: string) {
  const result = Bun.spawnSync([process.execPath, 'test', `./tests/fixtures/${fixture}`], {
    cwd: resolve(import.meta.dir, '..'),
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const output = `${new TextDecoder().decode(result.stdout)}\n${new TextDecoder().decode(result.stderr)}`
  expect(result.exitCode, output).toBe(0)
}
