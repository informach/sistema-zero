import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

assert.equal(process.env.GITHUB_ACTIONS, 'true', 'Regression controls run on GitHub only')
const root = path.resolve(import.meta.dirname, '../../..')
const file = 'packages/core/src/studio/python-namespace.ts'
const target = path.join(root, file)
// Immutable QA witness only. Never deployed or retained as an alternate engine.
const before = 'ba42b193d3e21b2a7e4dba9a6ad5c510708b6d40'
const run = async (args: string[]) => {
  const process = Bun.spawn(args, { cwd: root, stdout: 'pipe', stderr: 'pipe' })
  const [exitCode, stdout, stderr] = await Promise.all([
    process.exited,
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
  ])
  return { exitCode, stdout, stderr }
}
const test = [
  'bun',
  '--no-env-file',
  'test',
  '--cwd',
  'packages/core',
  'src/studio/python-file-roles.test.ts',
  '-t',
  'star exports do not multiply import history',
]
const fetched = await run(['git', 'fetch', '--depth=1', '--no-tags', 'origin', before])
assert.equal(fetched.exitCode, 0, fetched.stderr)
const old = await run(['git', 'show', `${before}:${file}`])
assert.equal(old.exitCode, 0, old.stderr)
assert(old.stdout.includes('importGraph.length >= limits.bindingTokens'))
assert(old.stdout.includes("recordImport(module, loaded, 'star', value)"))
const original = await readFile(target)
let negative: Awaited<ReturnType<typeof run>> | undefined
try {
  await writeFile(target, old.stdout, 'utf8')
  negative = await run(test)
} finally {
  await writeFile(target, original)
}
assert.deepEqual(await readFile(target), original)
assert(negative)
const output = negative.stdout + negative.stderr
assert.notEqual(negative.exitCode, 0, 'The old implementation must fail the control')
assert(
  output.includes('ProjectStructureAnalysisLimitError') && output.includes('recordImport'),
  output.slice(-8000),
)
assert(!output.includes('ZodError'), 'Invalid fixture is not a valid negative control')
const positive = await run(test)
assert.equal(positive.exitCode, 0, positive.stdout + positive.stderr)
console.log(
  JSON.stringify({
    fileRolesStarHistoryRegression: true,
    negativeSource: before,
    negativeFailedAtRecordBudget: true,
    invalidFixtureRejectedAsProof: true,
    currentSource: process.env.GITHUB_SHA,
    currentPassed: true,
    sourceRestored: true,
  }),
)
