import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

assert.equal(
  process.env.GITHUB_ACTIONS,
  'true',
  'Historical owner qualification runs only in GitHub.',
)
const root = resolve(import.meta.dirname, '../../../..')
const baseline = '5204e92ea0b32b5560127c91a91adab6b6eb8f2d'
const paths = [
  'packages/members/src/application/studio/python-objective-references.ts',
  'packages/members/src/application/studio/python-objective-source-analysis.service.ts',
  'packages/members/src/application/studio/python-objective-namespace.service.ts',
  'packages/members/src/application/studio/python-project-checker.service.ts',
]
const original = new Map<string, string>()
for (const path of paths) original.set(path, await readFile(resolve(root, path), 'utf8'))
try {
  for (const path of paths) {
    const previous = execFileSync('git', ['show', `${baseline}:${path}`], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 2 * 1024 * 1024,
    })
    await writeFile(resolve(root, path), previous)
  }
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--cwd',
      'packages/members',
      'tests/unit/python-objective-source-analysis.test.ts',
      '-t',
      'school private analysis uses the public owner through source and SDK requests',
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
    assert.notEqual(exit, 0, 'The previous source unexpectedly preserved the school grading owner.')
    assert.match(output, /1 fail/, 'The historical probe must fail exactly its selected case.')
    assert.match(
      output,
      /Expected:.*9a1a29ff7c421221c840ac25148ef0e4514bc38ecd52ec607375572852b02266/,
    )
    assert.match(
      output,
      /Received:.*87235b30416c5ef012b4bd45b347d6789ae3111df5960a3b9da9cbc3af35c63f/,
    )
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) {
      child.kill()
      await child.exited
    }
  }
} finally {
  for (const [path, contents] of original) await writeFile(resolve(root, path), contents)
  for (const [path, contents] of original)
    assert.equal(await readFile(resolve(root, path), 'utf8'), contents, `Failed to restore ${path}`)
}
console.log(
  'Historical school owner: source and SDK use the wrong digest in the pinned previous source; exact mismatch proved and current files restored.',
)
