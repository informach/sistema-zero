import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Historical qualification runs only in GitHub.')
const root = resolve(import.meta.dirname, '../../../..')
const path = 'packages/core/src/studio/python-namespace.ts'
const file = resolve(root, path)
const original = await readFile(file, 'utf8')
try {
  await writeFile(
    file,
    execFileSync('git', ['show', `743a0b4837975dd9842e25038e1a32994f2d2f94:${path}`], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 1024 * 1024,
    }),
  )
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--cwd',
      'packages/core',
      'src/studio/python-namespace.test.ts',
      '-t',
      'object member initializers stay opaque without discarding the module graph',
    ],
    { cwd: root, windowsHide: true, stdout: 'pipe', stderr: 'pipe' },
  )
  const timer = setTimeout(() => child.kill(), 30_000)
  try {
    const [exit, stdout, stderr] = await Promise.all([
      child.exited,
      Bun.readableStreamToText(child.stdout),
      Bun.readableStreamToText(child.stderr),
    ])
    assert.notEqual(
      exit,
      0,
      'Previous namespace unexpectedly accepted the object-member initializer.',
    )
    const output = stdout + stderr
    assert.match(output, /1 fail/)
    assert.match(output, /ProjectSymbolResolutionError: Não consegui identificar com segurança/)
    assert.match(output, /at follow \(/)
    assert.match(
      output,
      /\(fail\) object member initializers stay opaque without discarding the module graph/,
    )
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) {
      child.kill()
      await child.exited
    }
  }
} finally {
  await writeFile(file, original)
  assert.equal(await readFile(file, 'utf8'), original, 'Failed to restore namespace candidate.')
}
console.log('Historical object-member alias: exact technical failure proved; candidate restored.')
