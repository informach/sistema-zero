import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { verifyKernelArtifact } from '../src/abi'

const packageRoot = resolve(import.meta.dir, '..')
const cacheRoot = resolve(packageRoot, '../../.cache/multiplayer-sim')
const image = 'sistemazero-multiplayer-toolchain:rust-1.100.1-bun-1.3.11'

export interface KernelBuildReport {
  rust: string
  sha256: string
  bytes: number
  sourceHash: string
  reproducible: boolean
  dependencies: { name: string; version: string; license: string }[]
}

async function execute(args: string[]): Promise<void> {
  const child = Bun.spawn(args, { cwd: packageRoot, stdout: 'inherit', stderr: 'inherit' })
  if ((await child.exited) !== 0)
    throw new Error('Falha ao construir kernel na toolchain Linux fixada.')
}

export async function kernelSourceHash(): Promise<string> {
  const names = [
    'rust-toolchain.toml',
    'native/Cargo.toml',
    'native/Cargo.lock',
    'Dockerfile.toolchain',
    'scripts/build.ts',
    'scripts/build-container.ts',
  ]
  for (const entry of await readdir(resolve(packageRoot, 'native/src'), {
    recursive: true,
    withFileTypes: true,
  })) {
    if (entry.isFile())
      names.push(relative(packageRoot, resolve(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  }
  const hash = createHash('sha256')
  for (const name of names.sort())
    hash.update(name).update(await readFile(resolve(packageRoot, name)))
  return hash.digest('hex')
}

export async function buildKernel(verifyReproducibility: boolean): Promise<KernelBuildReport> {
  await mkdir(cacheRoot, { recursive: true })
  const sourceHash = await kernelSourceHash()
  await execute([
    'docker',
    'build',
    '--quiet',
    '--file',
    'Dockerfile.toolchain',
    '--tag',
    image,
    '.',
  ])
  const args = [
    'docker',
    'run',
    '--rm',
    '--mount',
    `type=bind,source=${packageRoot},target=/workspace`,
    '--mount',
    `type=bind,source=${cacheRoot},target=/output`,
    '--mount',
    'type=volume,target=/targets',
    '--mount',
    'type=volume,source=sz-multiplayer-cargo-registry-v1,target=/opt/rust/cargo/registry',
    '--entrypoint',
    'bun',
    image,
    'scripts/build-container.ts',
  ]
  if (verifyReproducibility) args.push('--verify')
  await execute(args)
  if ((await kernelSourceHash()) !== sourceHash)
    throw new Error('Fontes alteradas durante o build. Repita a verificação.')
  const raw: unknown = JSON.parse(
    await readFile(resolve(cacheRoot, 'container-report.json'), 'utf8'),
  )
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('rust' in raw) ||
    typeof raw.rust !== 'string' ||
    !raw.rust.startsWith('rustc 1.100.1 ') ||
    !('reproducible' in raw) ||
    raw.reproducible !== verifyReproducibility ||
    !('dependencies' in raw) ||
    !Array.isArray(raw.dependencies)
  )
    throw new Error('Relatório da toolchain inválido.')
  const dependencies: KernelBuildReport['dependencies'] = []
  for (const dependency of raw.dependencies) {
    if (
      !dependency ||
      typeof dependency !== 'object' ||
      !('name' in dependency) ||
      typeof dependency.name !== 'string' ||
      !('version' in dependency) ||
      typeof dependency.version !== 'string' ||
      !('license' in dependency) ||
      typeof dependency.license !== 'string'
    )
      throw new Error('Metadados de licença inválidos.')
    dependencies.push({
      name: dependency.name,
      version: dependency.version,
      license: dependency.license,
    })
  }
  const bytes = await readFile(resolve(cacheRoot, 'multiplayer_sim.wasm'))
  await verifyKernelArtifact(bytes)
  const report: KernelBuildReport = {
    rust: raw.rust,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    bytes: bytes.length,
    sourceHash,
    reproducible: verifyReproducibility,
    dependencies,
  }
  await writeFile(resolve(cacheRoot, 'build-report.json'), `${JSON.stringify(report, null, 2)}\n`)
  return report
}

if (import.meta.main)
  console.log(JSON.stringify(await buildKernel(process.argv.includes('--verify')), null, 2))
