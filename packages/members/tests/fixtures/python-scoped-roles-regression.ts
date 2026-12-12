import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Historical qualification runs only in GitHub.')
const root = resolve(import.meta.dirname, '../../../..')
const path = 'packages/members/src/application/studio/python-objective-namespace.service.ts'
const file = resolve(root, path)
const baseline = '33e0388193e723948a77a5bb5ab8326d19239b9e'
const original = await readFile(file, 'utf8')
try {
  await writeFile(
    file,
    execFileSync('git', ['show', `${baseline}:${path}`], {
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
      'private host maps reordered renamed scoped SDK methods into a normal original-program probe',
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
    assert.notEqual(exit, 0, 'The previous host unexpectedly mapped scoped SDK aliases.')
    assert.match(output, /1 fail/)
    assert.match(output, /0 pass/)
    assert.match(output, /\(fail\) private host maps reordered renamed scoped SDK methods/)
    assert.match(
      output,
      /A verificação Python está indisponível|Não consegui identificar com segurança/,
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
  assert.equal(await readFile(file, 'utf8'), original, 'Failed to restore the scoped-role host.')
}
console.log(
  'Historical scoped roles: pinned host cannot map renamed SDK methods; selected failure proved and current source restored.',
)
