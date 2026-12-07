import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Mutation qualification runs only in GitHub.')
const root = resolve(import.meta.dirname, '../../../..')
const source = resolve(
  root,
  'packages/members/src/application/studio/python-objective-source-analysis.service.ts',
)
const original = await readFile(source, 'utf8')
const mutated = original.replace(
  /\/\/ ORIGINAL_EXECUTION_IDENTITY_FENCE_START[\s\S]*?\/\/ ORIGINAL_EXECUTION_IDENTITY_FENCE_END/,
  '// Deliberately removed inside an isolated CI regression proof.',
)
assert.notEqual(mutated, original, 'The exact execution-identity fence was not found.')
try {
  await writeFile(source, mutated)
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--cwd',
      'packages/members',
      'tests/unit/python-objective-source-analysis.test.ts',
      '-t',
      'material readers cannot relabel',
    ],
    { cwd: root, windowsHide: true, stdout: 'pipe', stderr: 'pipe' },
  )
  const timer = setTimeout(() => child.kill(), 15000)
  try {
    const [exit, stdout, stderr] = await Promise.all([
      child.exited,
      Bun.readableStreamToText(child.stdout),
      Bun.readableStreamToText(child.stderr),
    ])
    const output = stdout + stderr
    assert.notEqual(exit, 0, 'Removing the original-SDK fence did not break the negative control.')
    assert.match(
      output,
      /Received promise that resolved|promise resolved|Received promise resolved/i,
      'The negative control failed for an unrelated reason.',
    )
    assert.match(output, /1 fail/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
} finally {
  await writeFile(source, original)
}
console.log(
  'Original execution SDK fence: mutation rejected for the expected resolved-promise failure.',
)
