import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Historical qualification runs only in GitHub.')
const root = resolve(import.meta.dirname, '../../../..')
const file = resolve(root, 'packages/core/src/studio/python-mission-execution.ts')
const baseline = 'b96d4f0e733b847d7b9ef9a50eb9d1141b6f9d38'
const original = await readFile(file, 'utf8')
try {
  const previous = execFileSync(
    'git',
    ['show', `${baseline}:packages/core/src/studio/python-mission-execution.ts`],
    { cwd: root, encoding: 'utf8', maxBuffer: 1024 * 1024 },
  )
  await writeFile(file, previous)
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--cwd',
      'packages/core',
      'tests/python-mission-selection.test.ts',
      '-t',
      'the complete service report rechecks canonical proof, errors, recipe, revision and confirmed shutdown',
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
    assert.notEqual(
      exit,
      0,
      'The previous validator unexpectedly captured all boundaries before awaiting.',
    )
    assert.match(output, /1 fail/)
    assert.match(output, /O pacote não corresponde à revisão Python declarada\./)
    assert.match(
      output,
      /\(fail\) the complete service report rechecks canonical proof, errors, recipe, revision and confirmed shutdown/,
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
    'Failed to restore the current mission validator.',
  )
}
console.log(
  'Historical mission capture: the pinned validator mixes the caller revision after awaiting; exact failure proved and current source restored.',
)
