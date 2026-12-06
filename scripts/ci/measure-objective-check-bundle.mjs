import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, realpath, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { brotliCompressSync, gzipSync } from 'node:zlib'

// Diagnostic only, run in GitHub. It neither starts the product nor grades a learner.
const [referencePath, candidatePath, outputPath] = process.argv.slice(2)
if (!referencePath || !candidatePath || !outputPath)
  throw new Error(
    'Usage: bun measure-objective-check-bundle.mjs <reference> <candidate> <output.json>',
  )
const [reference, candidate] = await Promise.all([realpath(referencePath), realpath(candidatePath)])
if (reference === candidate)
  throw new Error('The reference and candidate must use different worktrees')
const git = (directory, ...args) =>
  execFileSync('git', ['-C', directory, ...args], { encoding: 'utf8' }).trim()
const referenceCommit = git(reference, 'rev-parse', 'HEAD')
const candidateCommit = git(candidate, 'rev-parse', 'HEAD')
// Dependencies and shared Core resolve through the same immutable installation.
// Refuse a comparison if these inputs changed instead of silently mixing versions.
git(
  candidate,
  'diff',
  '--exit-code',
  referenceCommit,
  candidateCommit,
  '--',
  'package.json',
  'bun.lock',
  'packages/core',
  'packages/studio/package.json',
)
async function measure(directory) {
  const result = await Bun.build({
    entrypoints: [path.join(directory, 'packages/studio/src/blockly/projectCheckAuthoring.ts')],
    target: 'browser',
    format: 'esm',
    minify: true,
    splitting: false,
    throw: false,
  })
  if (!result.success || result.outputs.length !== 1)
    throw new AggregateError(result.logs, 'The browser library did not produce exactly one bundle')
  const bytes = new Uint8Array(await result.outputs[0].arrayBuffer())
  return {
    sha256: createHash('sha256').update(bytes).digest('hex'),
    bytes: bytes.byteLength,
    gzipBytes: gzipSync(bytes, { level: 9 }).byteLength,
    brotliBytes: brotliCompressSync(bytes).byteLength,
  }
}
// Sequential builds keep memory pressure from becoming a confounder.
const before = await measure(reference)
const after = await measure(candidate)
if (before.sha256 === after.sha256)
  throw new Error('Identical artifacts: verify that the two source versions were actually measured')
const fields = ['bytes', 'gzipBytes', 'brotliBytes']
const report = {
  version: 1,
  bun: Bun.version,
  node: process.versions.node,
  contract: {
    target: 'browser',
    format: 'esm',
    minify: true,
    splitting: false,
    exportedLibrary: true,
  },
  reference: { commit: referenceCommit, ...before },
  candidate: { commit: candidateCommit, ...after },
  delta: Object.fromEntries(
    fields.map((field) => [
      field,
      {
        bytes: after[field] - before[field],
        percent: ((after[field] - before[field]) * 100) / before[field],
      },
    ]),
  ),
  limitations: [
    'This measures the complete exported checking library, not a Next page or the complete Studio app.',
    'Compression sizes do not establish startup latency, CPU cost, rendering performance or the 3D checking target.',
    'No behavioral performance improvement is inferred from this diagnostic.',
  ],
}
await mkdir(path.dirname(path.resolve(outputPath)), { recursive: true })
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify(report))
