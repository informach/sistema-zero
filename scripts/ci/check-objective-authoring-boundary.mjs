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
const absolute = (input) => path.resolve(input)
const keyByAbsolute = new Map(Object.keys(metadata.inputs).map((input) => [absolute(input), input]))
const entryKey = keyByAbsolute.get(entrypoint)
if (!entryKey) throw new Error('The component is missing from the actual compiler graph')
const initial = new Set()
const pending = [entryKey]
const dynamic = []
while (pending.length) {
  const input = pending.pop()
  if (initial.has(input)) continue
  initial.add(input)
  for (const dependency of metadata.inputs[input].imports) {
    if (dependency.external) continue
    const target = dependency.entryPoint ?? dependency.path
    // Bun 1.3.11 can retain the source specifier (for example "react").
    // Resolve from the actual importer and require the target to exist in the
    // compiler graph; a conditions/alias mismatch must fail, never become external.
    const key =
      keyByAbsolute.get(absolute(target)) ??
      keyByAbsolute.get(Bun.resolveSync(target, path.dirname(absolute(input))))
    if (!key) throw new Error(`Incomplete compiler graph for ${JSON.stringify(dependency)}`)
    if (dependency.kind === 'dynamic-import') dynamic.push({ from: input, to: key })
    else pending.push(key)
  }
}
const relative = (input) => path.relative(root, absolute(input)).split(path.sep).join('/')
const staticInputs = [...initial].map(relative).sort()
const forbidden = staticInputs.filter((input) =>
  /(?:blockly\/projectCheckAuthoring\.ts|check\/initialProjectSymbols\.ts|generators\/js\.ts|ir\/schema\.ts|@babel\/parser\/)/.test(
    input,
  ),
)
if (forbidden.length)
  throw new Error(`Objective evaluator is reachable before testing: ${forbidden.join(', ')}`)
const evaluationBoundary = dynamic.find(({ to }) =>
  relative(to).endsWith('packages/admin/src/lib/objectives-test.ts'),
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
  entry: relative(entryKey),
  staticInputs,
  deferredEvaluation: {
    from: relative(evaluationBoundary.from),
    to: relative(evaluationBoundary.to),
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
