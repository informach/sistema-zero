import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Historical qualification runs only in GitHub.')
const root = resolve(import.meta.dirname, '../../../..')
const paths = [
  'packages/members/src/application/learning/section-progression.service.ts',
  'packages/members/src/interfaces/http/routes/learning.routes.ts',
  'packages/members/src/application/studio/python-project-checker.service.ts',
]
const originals = await Promise.all(
  paths.map(async (path) => ({ path, source: await readFile(resolve(root, path), 'utf8') })),
)
try {
  for (const path of paths)
    await writeFile(
      resolve(root, path),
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
      'tests/integration/python-project-check-authoring.test.ts',
      '-t',
      'invalid private draft examples cannot fall back to nominal Python rehearsal',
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
    assert.notEqual(exit, 0, 'The previous authoring consumer unexpectedly read private examples.')
    assert.match(output, /1 fail/)
    assert.match(output, /0 pass/)
    assert.match(output, /\(fail\) invalid private draft examples/)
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
  for (const { path, source } of originals) {
    await writeFile(resolve(root, path), source)
    assert.equal(await readFile(resolve(root, path), 'utf8'), source)
  }
}
console.log(
  'Historical authoring consumer: pinned source accepts invalid private draft examples; exact HTTP mismatch proved and current sources restored.',
)
