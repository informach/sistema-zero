import { execFileSync } from 'node:child_process'
import { mkdir, realpath, writeFile } from 'node:fs/promises'
import path from 'node:path'

// GitHub-only contract: inspect the real compiled component's import graph.
const [rootPath, outputPath] = process.argv.slice(2)
if (!rootPath || !outputPath)
  throw new Error('Usage: bun check-objective-authoring-boundary.mjs <root> <output.json>')
const root = await realpath(rootPath)
const entrypoint = path.join(
  root,
  'packages/admin/src/components/editor/section-completion-editor.tsx',
)
const build = await Bun.build({
  entrypoints: [entrypoint],
  outdir: path.join(path.dirname(path.resolve(outputPath)), 'boundary-build'),
  target: 'browser',
  format: 'esm',
  splitting: true,
  minify: true,
  metafile: true,
  throw: false,
})
if (!build.success)
  throw new AggregateError(build.logs, 'The real authoring component did not build')
const metadata = build.metafile
if (!metadata) throw new Error('The pinned compiler must provide dependency metadata')
await mkdir(path.dirname(path.resolve(outputPath)), { recursive: true })
await writeFile(
  outputPath.replace(/\.json$/, '-metafile.json'),
  `${JSON.stringify(metadata, null, 2)}\n`,
)
// Source-level imports can retain unresolved/folded CommonJS facade names in
// Bun 1.3.11. The emitted output graph is the authoritative loading boundary.
const entryOutput = Object.entries(metadata.outputs).find(
  ([, output]) => output.entryPoint && path.resolve(output.entryPoint) === entrypoint,
)
if (!entryOutput) throw new Error('The component is missing from the emitted output graph')
const outputKeys = new Map(
  Object.keys(metadata.outputs).map((key) => [path.posix.normalize(key), key]),
)
const initial = new Set()
const initialInputs = new Set()
const pending = [entryOutput[0]]
const dynamic = []
while (pending.length) {
  const outputKey = pending.pop()
  if (initial.has(outputKey)) continue
  initial.add(outputKey)
  const output = metadata.outputs[outputKey]
  for (const [input, contribution] of Object.entries(output.inputs))
    if (contribution.bytesInOutput > 0) initialInputs.add(input)
  for (const dependency of output.imports) {
    if (dependency.external)
      throw new Error(`Unexpected external import in the browser qualification: ${dependency.path}`)
    const target = path.posix.normalize(
      path.posix.join(path.posix.dirname(outputKey), dependency.path),
    )
    const key = outputKeys.get(target)
    if (!key) throw new Error(`Incomplete emitted graph for ${JSON.stringify(dependency)}`)
    if (dependency.kind === 'dynamic-import') dynamic.push({ from: outputKey, to: key })
    else pending.push(key)
  }
}
const relative = (input) => path.relative(root, path.resolve(input)).split(path.sep).join('/')
const staticInputs = [...initialInputs].map(relative).sort()
const forbidden = staticInputs.filter((input) =>
  /(?:blockly\/projectCheckAuthoring\.ts|check\/initialProjectSymbols\.ts|generators\/js\.ts|ir\/schema\.ts|@babel\/parser\/)/.test(
    input,
  ),
)
if (forbidden.length)
  throw new Error(`Objective evaluator is reachable before testing: ${forbidden.join(', ')}`)
const evaluationBoundary = dynamic.find(({ to }) =>
  metadata.outputs[to].entryPoint?.endsWith('/lib/objectives-test.ts'),
)
if (!evaluationBoundary) throw new Error('The real component must retain its deferred evaluator')
for (const required of [
  'packages/studio/src/blockly/projectCheckModel.ts',
  'packages/admin/src/lib/objective-projects.ts',
])
  if (!staticInputs.includes(required))
    throw new Error(`The real authoring model is missing: ${required}`)
const report = {
  version: 1,
  source: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  bun: Bun.version,
  entry: relative(entryOutput[1].entryPoint),
  initialChunks: [...initial].sort(),
  staticInputs,
  deferredEvaluation: {
    from: evaluationBoundary.from,
    to: evaluationBoundary.to,
    entryPoint: relative(metadata.outputs[evaluationBoundary.to].entryPoint),
  },
  forbiddenStaticInputs: forbidden,
  limitations: [
    'Compiler import boundaries do not establish Next page chunk sizes or user-visible latency.',
    'The same complete evaluator remains available on demand; this is not an alternative grader.',
  ],
}
await mkdir(path.dirname(path.resolve(outputPath)), { recursive: true })
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`)
console.log(
  JSON.stringify({
    source: report.source,
    staticInputs: staticInputs.length,
    deferredEvaluation: report.deferredEvaluation,
  }),
)
