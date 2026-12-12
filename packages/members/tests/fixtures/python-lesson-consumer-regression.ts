import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Historical qualification runs only in GitHub.')
const root = resolve(import.meta.dirname, '../../../..')
const path = 'packages/members/src/application/learning/section-progression.service.ts'
const file = resolve(root, path)
const original = await readFile(file, 'utf8')
try {
  await writeFile(
    file,
    execFileSync('git', ['show', `6bdbdf48c9305e017b24ea8a145c94c17ba12e36:${path}`], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 2 * 1024 * 1024,
    }),
  )
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--cwd',
      'packages/members',
      'tests/integration/python-section-project.test.ts',
      '-t',
      'invalid private lesson examples cannot fall back to nominal Python grading',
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
    const output = stdout + stderr
    assert.notEqual(exit, 0, 'The previous lesson consumer unexpectedly refused private examples.')
    assert.match(output, /1 fail/)
    assert.match(output, /0 pass/)
    assert.match(output, /\(fail\) invalid private lesson examples/)
    assert.match(output, /Expected:\s*503/)
    assert.match(output, /Received:\s*200/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) {
      child.kill()
      await child.exited
    }
  }
} finally {
  await writeFile(file, original)
  assert.equal(await readFile(file, 'utf8'), original, 'Failed to restore the lesson consumer.')
}
console.log(
  'Historical lesson consumer: pinned source accepts invalid private examples; exact HTTP mismatch proved and current source restored.',
)
