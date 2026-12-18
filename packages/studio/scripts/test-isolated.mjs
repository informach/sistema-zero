import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runStudioTestGroups } from './test-group-runner.mjs'

const packageRoot = fileURLToPath(new URL('../', import.meta.url))
const testFile = /\.(?:test|spec)\.[cm]?[jt]sx?$/
const uiTestFile = /\.(?:test|spec)\.[cm]?[jt]sx$/
// A ponte multiplayer usa Workers reais e precisa do mesmo isolamento do simulador.
const sensitivePath =
  /^(?:src\/(?:blockly\/|python\/blocks\/|components\/|official-extensions\/multiplayer\/(?:simulator|adapters|bridge|compiler)\/)|tests\/multiplayer\/)/

function discover(directory, prefix = 'src') {
  return readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap((entry) => {
      const relative = `${prefix}/${entry.name}`
      if (entry.isDirectory()) return discover(join(directory, entry.name), relative)
      return entry.isFile() && testFile.test(entry.name) ? [relative] : []
    })
}

// `tests/` guarda o harness de adaptadores do Multiplayer (MP-33), fora do `root` do bunfig.
const files = [
  ...discover(join(packageRoot, 'src')),
  ...(existsSync(join(packageRoot, 'tests')) ? discover(join(packageRoot, 'tests'), 'tests') : []),
]
if (files.length === 0) throw new Error('No Studio tests were discovered')

// Bun 1.3 runs the suite in one shared global. Blockly's event group and undo
// queue belong to that global, so tests in other files can change their state.
// Run those files in fresh processes while keeping the rest in directory groups.
// The simulator, the adapters and their harness measure process RSS and own real
// Workers/WASM instances. Their resource assertions must not include retained heaps
// from unrelated suites.
// The compiler owns real CPython subprocesses with per-request deadlines. A large shared
// realm can delay their completion callbacks and outlive a timed-out test; isolate it too.
// UI suites in every folder own a browser document, stores, contexts, mocks and timers;
// give each TSX/JSX file its own realm, including src/studio and src/monaco panels.
// Keep the explicit components rule too: some component tests use a .ts suffix.
const groups = new Map()
for (const file of files) {
  const parts = file.split('/')
  // Separar as extensões evita que centenas de arquivos acumulem Workers e
  // globais no mesmo processo. Os testes da raiz continuam no grupo original.
  const extension = parts[0] === 'src' && parts[1] === 'official-extensions' && parts.length > 3
  const key =
    sensitivePath.test(file) || uiTestFile.test(file)
      ? file
      : parts.length > 2
        ? parts.slice(0, extension ? 3 : 2).join('/')
        : parts[0]
  const group = groups.get(key) ?? []
  group.push(`./${file}`)
  groups.set(key, group)
}

const resumeArguments = process.argv.slice(2).filter((argument) => argument.startsWith('--from='))
if (resumeArguments.length > 1) throw new Error('Specify --from only once')
const resume = resumeArguments[0]?.slice('--from='.length)
const selectedGroups = [...groups]
const start = resume === undefined ? 0 : selectedGroups.findIndex(([name]) => name === resume)
if (start < 0) throw new Error(`Unknown Studio process group: ${resume}`)
if (resume !== undefined && /^(true|1)$/i.test(process.env.CI ?? ''))
  throw new Error('CI must run the complete Studio suite without --from')
console.log(`Studio test selection: ${files.length} files in ${groups.size} isolated processes`)
if (resume !== undefined)
  console.log(
    `Studio test resume: process ${start + 1}/${groups.size}; this invocation verifies only the suffix, not the ${start} earlier groups`,
  )
if (process.argv.includes('--list')) process.exit(0)

// Collect every failed group in one run. Isolation/order/assertions stay unchanged,
// and any failed or signalled child still fails this required suite. With --from, only the
// selected suffix runs (never in CI).
process.exitCode = runStudioTestGroups(new Map(selectedGroups.slice(start)), { cwd: packageRoot })
