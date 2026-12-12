import { expect, test } from 'bun:test'
import { execFile } from 'node:child_process'
import { resolve } from 'node:path'
import { promisify } from 'node:util'

test('a leitura de sessão e dados não carrega handlers, mídia ou o Estúdio', async () => {
  const run = promisify(execFile)
  const result = await run(
    process.execPath,
    ['--no-env-file', resolve(import.meta.dirname, 'fixtures/shell-context-graph.ts')],
    { windowsHide: true, timeout: 4000, maxBuffer: 1024 * 1024, encoding: 'utf8' },
  )
  expect(JSON.parse(result.stdout)).toMatchObject({ kind: 'shell-context-graph' })
})
