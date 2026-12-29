import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'

if (process.platform !== 'linux') throw new Error('Execute pela toolchain Linux em build.ts.')

async function capture(command: string[]): Promise<string> {
  const child = Bun.spawn(command, { stdout: 'pipe', stderr: 'inherit' })
  const [code, stdout] = await Promise.all([child.exited, new Response(child.stdout).text()])
  if (code !== 0) throw new Error('A toolchain não concluiu a verificação.')
  return stdout.trim()
}

const rust = await capture(['rustc', '--version'])
if (!rust.startsWith('rustc 1.100.1 '))
  throw new Error('Compilador não corresponde à versão fixada.')
const metadata: unknown = JSON.parse(
  await capture([
    'cargo',
    'metadata',
    '--format-version',
    '1',
    '--locked',
    '--manifest-path',
    'native/Cargo.toml',
  ]),
)
if (
  !metadata ||
  typeof metadata !== 'object' ||
  !('packages' in metadata) ||
  !Array.isArray(metadata.packages)
)
  throw new Error('Metadados Cargo inválidos.')
const licenses = new Set([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Zlib',
  'BSL-1.0',
  'ISC',
  'Unicode-3.0',
  '0BSD',
  'CC0-1.0',
  'Unlicense',
])
const dependencies: { name: string; version: string; license: string }[] = []
function readDependency(item: unknown): { name: string; version: string; license: string } {
  if (
    !item ||
    typeof item !== 'object' ||
    !('name' in item) ||
    typeof item.name !== 'string' ||
    !('version' in item) ||
    typeof item.version !== 'string' ||
    !('license' in item) ||
    typeof item.license !== 'string'
  )
    throw new Error('Licença Cargo ausente.')
  return { name: item.name, version: item.version, license: item.license }
}
for (const raw of metadata.packages) {
  const item = readDependency(raw)
  // Cargo antigo usava MIT/Apache-2.0 para a alternativa hoje escrita com OR.
  const terms = item.license
    .replaceAll('MIT/Apache-2.0', 'MIT OR Apache-2.0')
    .replace(/[()]/g, '')
    .split(/\s+(?:OR|AND)\s+/)
  if (!terms.every((term) => licenses.has(term)))
    throw new Error(`Licença precisa de revisão: ${item.name}`)
  dependencies.push({ name: item.name, version: item.version, license: item.license })
}
dependencies.sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))
const verify = process.argv.includes('--verify')
const artifacts: Uint8Array[] = []
for (const name of verify ? ['build-a', 'build-b'] : ['build-a']) {
  const target = `/targets/${name}`
  const child = Bun.spawn(
    [
      'cargo',
      'build',
      '--locked',
      '--manifest-path',
      'native/Cargo.toml',
      '--release',
      '--target',
      'wasm32-unknown-unknown',
    ],
    {
      stdout: 'inherit',
      stderr: 'inherit',
      env: {
        ...process.env,
        CARGO_TARGET_DIR: target,
        RUSTFLAGS:
          '--remap-path-prefix=/workspace=/sistema-zero/packages/multiplayer-sim -C target-feature=-simd128,-relaxed-simd -C link-arg=--initial-memory=33554432 -C link-arg=--max-memory=33554432',
      },
    },
  )
  if ((await child.exited) !== 0) throw new Error('Build WASM falhou.')
  artifacts.push(
    await readFile(`${target}/wasm32-unknown-unknown/release/sistemazero_multiplayer_sim.wasm`),
  )
}
const first = artifacts[0]
if (!first) throw new Error('Build não produziu artefato.')
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
if (!artifacts.every((bytes) => hash(bytes) === hash(first)))
  throw new Error('Builds limpos não reproduzíveis.')
await writeFile('/output/multiplayer_sim.wasm', first)
await writeFile(
  '/output/container-report.json',
  `${JSON.stringify({ rust, reproducible: verify, dependencies }, null, 2)}\n`,
)
