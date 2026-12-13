import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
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
// Compare the reconciled source trees with independent frozen installations.
// Core source/exports are part of the feature being measured, not a dependency pin.
git(
  candidate,
  'diff',
  '--quiet',
  referenceCommit,
  candidateCommit,
  '--',
  'package.json',
  'bun.lock',
)
const dependencyFields = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]
async function dependencyPins(directory, packageName) {
  const manifest = JSON.parse(
    await readFile(path.join(directory, 'packages', packageName, 'package.json'), 'utf8'),
  )
  return Object.fromEntries(
    dependencyFields.map((field) => [
      field,
      Object.fromEntries(
        Object.entries(manifest[field] ?? {}).sort(([left], [right]) => left.localeCompare(right)),
      ),
    ]),
  )
}
for (const packageName of ['core', 'studio']) {
  const before = await dependencyPins(reference, packageName)
  const after = await dependencyPins(candidate, packageName)
  if (JSON.stringify(before) !== JSON.stringify(after))
    throw new Error(`Dependency pins differ for ${packageName}; the comparison is not controlled`)
}
async function resolvedCore(directory) {
  const resolved = await realpath(
    Bun.resolveSync(
      '@sistemazero/core/learning',
      path.join(directory, 'packages/studio/src/blockly'),
    ),
  )
  const core = await realpath(path.join(directory, 'packages/core'))
  const relative = path.relative(core, resolved)
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative))
    throw new Error('Studio must resolve Core inside its own worktree')
  return path.relative(directory, resolved)
}
const referenceCore = await resolvedCore(reference)
const candidateCore = await resolvedCore(candidate)
const outputDirectory = path.dirname(path.resolve(outputPath))
await mkdir(outputDirectory, { recursive: true })
async function measure(
  directory,
  label,
  entrypoint = 'packages/studio/src/blockly/projectCheckAuthoring.ts',
) {
  const result = await Bun.build({
    entrypoints: [path.join(directory, entrypoint)],
    target: 'browser',
    format: 'esm',
    minify: true,
    splitting: false,
    metafile: true,
    throw: false,
  })
  if (!result.success || result.outputs.length !== 1)
    throw new AggregateError(result.logs, 'The browser library did not produce exactly one bundle')
  const bytes = new Uint8Array(await result.outputs[0].arrayBuffer())
  const metadata = result.metafile
  if (!metadata || Object.keys(metadata.outputs).length !== 1)
    throw new Error('Expected one output with dependency metadata from the pinned Bun compiler')
  const output = Object.values(metadata.outputs)[0]
  const contributions = Object.fromEntries(
    Object.entries(output.inputs).map(([input, details]) => [
      path.relative(directory, path.resolve(input)),
      details.bytesInOutput,
    ]),
  )
  await writeFile(
    path.join(outputDirectory, `objectives-bundle-${label}-metafile.json`),
    `${JSON.stringify(metadata, null, 2)}\n`,
  )
  return {
    sha256: createHash('sha256').update(bytes).digest('hex'),
    bytes: bytes.byteLength,
    gzipBytes: gzipSync(bytes, { level: 9 }).byteLength,
    brotliBytes: brotliCompressSync(bytes).byteLength,
    contributions,
  }
}
// Sequential builds keep memory pressure from becoming a confounder.
const { contributions: referenceInputs, ...before } = await measure(reference, 'reference')
const { contributions: candidateInputs, ...after } = await measure(candidate, 'candidate')
const { contributions: _referenceTemplateInputs, ...referenceTemplates } = await measure(
  reference,
  'templates-reference',
  'packages/admin/src/lib/objective-templates.ts',
)
const { contributions: candidateTemplateInputs, ...candidateTemplates } = await measure(
  candidate,
  'templates-candidate',
  'packages/admin/src/lib/objective-templates.ts',
)
const forbiddenTemplateInputs = Object.keys(candidateTemplateInputs).filter((input) =>
  /(?:generators\/js\.ts|ir\/schema\.ts|@babel\/parser\/)/.test(input),
)
if (forbiddenTemplateInputs.length)
  throw new Error(
    `Objective templates must not import the checker: ${forbiddenTemplateInputs.join(', ')}`,
  )
if (before.sha256 === after.sha256)
  throw new Error('Identical artifacts: verify that the two source versions were actually measured')
const fields = ['bytes', 'gzipBytes', 'brotliBytes']
const report = {
  version: 4,
  bun: Bun.version,
  node: process.versions.node,
  contract: {
    target: 'browser',
    format: 'esm',
    minify: true,
    splitting: false,
    exportedLibrary: true,
    independentFrozenInstallations: true,
    identicalDependencyPins: ['package.json', 'bun.lock', 'core', 'studio'],
    coreSourceMayDiffer: true,
  },
  reference: { commit: referenceCommit, resolvedCore: referenceCore, ...before },
  candidate: { commit: candidateCommit, resolvedCore: candidateCore, ...after },
  templateConsumer: {
    entry: 'packages/admin/src/lib/objective-templates.ts',
    reference: referenceTemplates,
    candidate: candidateTemplates,
    forbiddenInputs: forbiddenTemplateInputs,
  },
  delta: Object.fromEntries(
    fields.map((field) => [
      field,
      {
        bytes: after[field] - before[field],
        percent: ((after[field] - before[field]) * 100) / before[field],
      },
    ]),
  ),
  largestInputDeltas: [
    ...new Set([...Object.keys(referenceInputs), ...Object.keys(candidateInputs)]),
  ]
    .map((input) => ({
      input,
      referenceBytes: referenceInputs[input] ?? 0,
      candidateBytes: candidateInputs[input] ?? 0,
      deltaBytes: (candidateInputs[input] ?? 0) - (referenceInputs[input] ?? 0),
    }))
    .sort(
      (left, right) => right.deltaBytes - left.deltaBytes || left.input.localeCompare(right.input),
    )
    .slice(0, 40),
  limitations: [
    'This measures the complete exported checking library, not a Next page or the complete Studio app.',
    'Compression sizes do not establish startup latency, CPU cost, rendering performance or the 3D checking target.',
    'No behavioral performance improvement is inferred from this diagnostic.',
    'Input metadata attributes uncompressed bytes only; per-file compressed contributions are not additive.',
  ],
}
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify(report))
