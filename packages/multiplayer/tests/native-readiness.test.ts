import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { runOwnedNodeProcess } from '../../studio-runtime/tests/fixtures/owned-node-process'

test('native readiness publishes a complete JSON marker with an actual filesystem barrier and retires the owned process', async () => {
  const node = Bun.which('node')
  if (!node) throw new Error('Native Node is required for readiness IPC verification')
  const result = await runOwnedNodeProcess({
    command: [
      node,
      resolve(import.meta.dir, '../../studio-runtime/tests/fixtures/check-atomic-readiness.mjs'),
    ],
    timeoutMs: 10000,
  })
  if (result.exit !== 0) throw new Error(`Native readiness verification failed: ${result.stderr}`)
  expect(result.retired).toBe(true)
  expect(result.failure).toBeUndefined()
  expect(result.exit).toBe(0)
  expect(result.stdout).toContain('invisible until its complete JSON was committed')
})
