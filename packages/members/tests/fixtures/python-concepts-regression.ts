import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Historical qualification runs only in GitHub.')
const root = resolve(import.meta.dirname, '../../../..')
const path = 'packages/members/src/application/studio/python-project-checker.service.ts'
const file = resolve(root, path)
const original = await readFile(file, 'utf8')
try {
  await writeFile(
    file,
    execFileSync('git', ['show', `77fc57c3b46aad0f09e910b1577f9a1e0c7bf154:${path}`], {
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
      'tests/unit/python-objective-source-analysis.test.ts',
      '-t',
      'the canonical grader composes forward/fd, renamed receiver/function and loop concepts with original execution health',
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
    assert.notEqual(exit, 0, 'The previous grader unexpectedly composed private concepts.')
    assert.match(output, /1 fail/)
    assert.match(output, /0 pass/)
    assert.match(output, /\(fail\) the canonical grader composes forward\/fd/)
    assert.match(output, /A verificação Python está indisponível/)
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) {
      child.kill()
      await child.exited
    }
  }
} finally {
  await writeFile(file, original)
  assert.equal(await readFile(file, 'utf8'), original, 'Failed to restore the concept grader.')
}
console.log(
  'Historical concepts: pinned grader refuses the selected private concept flow; exact failure proved and current source restored.',
)
