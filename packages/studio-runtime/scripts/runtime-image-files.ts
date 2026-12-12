import path from 'node:path'

/** Validate our explicit trusted-runtime COPY list against native ESM imports.
 * This is intentionally the repository's COPY contract, not a general Docker parser.
 * Scan source without importing/executing the entrypoints or learner programs.
 */
export async function assertRuntimeImageModuleCoverage(
  dockerfile: string,
  readModule: (name: string) => Promise<string>,
) {
  const copied = new Set<string>()
  for (const line of dockerfile.split(/\r?\n/)) {
    const instruction = line.match(/^COPY\s+(.*?)\s+\.\/\s*$/)
    if (!instruction) continue
    for (const source of (instruction[1] ?? '').split(/\s+/)) {
      const name = source.match(/^runtime\/([^/]+\.mjs)$/)?.[1]
      if (name) copied.add(name)
    }
  }
  if (!copied.has('check-objectives.mjs')) throw new Error('The runtime COPY contract is missing.')
  const scanner = new Bun.Transpiler({ loader: 'js' })
  for (const name of copied) {
    for (const dependency of scanner.scanImports(await readModule(name))) {
      if (!dependency.path.startsWith('.')) continue
      const target = path.posix.normalize(
        path.posix.join(path.posix.dirname(name), dependency.path),
      )
      if (!copied.has(target))
        throw new Error(`Runtime image is missing ${target}, imported by ${name}.`)
    }
  }
}
