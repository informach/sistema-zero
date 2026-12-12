import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Historical qualification runs only in GitHub.')
const root = resolve(import.meta.dirname, '../../../..')
const file = resolve(root, 'packages/core/src/studio/python-member-roles.ts')
const baseline = 'f33478b0b2a546ca8d23c20b473b059491a54bfc'
const original = await readFile(file, 'utf8')
try {
  await writeFile(
    file,
    execFileSync('git', ['show', `${baseline}:packages/core/src/studio/python-member-roles.ts`], {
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
      'src/studio/python-member-roles.test.ts',
      '-t',
      'a first-level member uses the same verified storage mapping as a nested module path',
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
    assert.notEqual(exit, 0, 'The previous validator unexpectedly accepted the first-level member.')
    assert.match(output, /1 fail/)
    assert.match(output, /Too small: expected array to have >=2 items/)
    assert.match(
      output,
      /\(fail\) a first-level member uses the same verified storage mapping as a nested module path/,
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
  assert.equal(
    await readFile(file, 'utf8'),
    original,
    'Failed to restore the current member resolver.',
  )
}
console.log(
  'Historical root member: the pinned resolver rejects a verified first-level storage path; exact failure proved and current source restored.',
)
