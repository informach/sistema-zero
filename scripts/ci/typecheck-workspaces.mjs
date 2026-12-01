import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function discoverTypecheckPackages(rootDirectory) {
  const root = JSON.parse(readFileSync(join(rootDirectory, 'package.json'), 'utf8'))
  if (JSON.stringify(root.workspaces) !== JSON.stringify(['packages/*']))
    throw new Error('Update typecheck discovery for the new workspace roots')
  const packages = []
  for (const entry of readdirSync(join(rootDirectory, 'packages'), { withFileTypes: true })) {
    if (entry.isSymbolicLink()) throw new Error('Update typecheck discovery for workspace symlinks')
    const manifestPath = join(rootDirectory, 'packages', entry.name, 'package.json')
    if (!entry.isDirectory() || !existsSync(manifestPath)) continue
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    if (!Object.hasOwn(manifest.scripts ?? {}, 'typecheck')) continue
    if (typeof manifest.scripts.typecheck !== 'string' || !manifest.scripts.typecheck.trim())
      throw new Error(`Invalid typecheck script in ${entry.name}`)
    if (typeof manifest.name !== 'string' || !manifest.name.trim())
      throw new Error(`Missing workspace name in ${entry.name}`)
    packages.push({ name: manifest.name, directory: entry.name })
  }
  if (!packages.length || new Set(packages.map((pkg) => pkg.name)).size !== packages.length)
    throw new Error('Empty or duplicate typecheck selection')
  return packages.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
}

/** Durations only balance work. Every discovered package is always selected exactly once. */
export function planTypecheckShards(packages, durations, count) {
  if (!Number.isInteger(count) || count < 1 || count > 16)
    throw new Error('Invalid typecheck shard count')
  if (!packages.length || new Set(packages.map((pkg) => pkg.name)).size !== packages.length)
    throw new Error('Empty or duplicate typecheck selection')
  const ordered = packages
    .map((pkg) => {
      const seconds = durations[pkg.name] ?? 1
      if (!Number.isFinite(seconds) || seconds <= 0) throw new Error('Invalid duration hint')
      return { ...pkg, seconds }
    })
    .sort((a, b) => b.seconds - a.seconds || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  const shards = Array.from({ length: count }, (_, index) => ({ index, seconds: 0, packages: [] }))
  for (const pkg of ordered) {
    let target = shards[0]
    for (const shard of shards) if (shard.seconds < target.seconds) target = shard
    target.packages.push(pkg)
    target.seconds += pkg.seconds
  }
  return shards
}

export function runTypecheckShard(rootDirectory, shard, run = spawnSync) {
  let failed = false
  for (const pkg of shard.packages) {
    const started = performance.now()
    const result = run(
      'bun',
      ['run', '--sequential', '--no-exit-on-error', '--filter', pkg.name, 'typecheck'],
      { cwd: rootDirectory, stdio: 'inherit' },
    )
    if (result.error) throw result.error
    console.log(
      JSON.stringify({
        event: 'typecheck.completed',
        package: pkg.name,
        shard: shard.index,
        seconds: Math.round((performance.now() - started) / 10) / 100,
        exitCode: result.status,
      }),
    )
    if (result.status !== 0) failed = true
  }
  return failed ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2),
    list = args.includes('--list'),
    positional = args.filter((value) => value !== '--list')
  if (positional.length !== 2 || positional.some((value) => !/^\d+$/.test(value)))
    throw new Error('Use: bun scripts/ci/typecheck-workspaces.mjs <shard> <count> [--list]')
  const index = Number(positional[0]),
    count = Number(positional[1]),
    rootDirectory = process.cwd(),
    durations = JSON.parse(
      readFileSync(new URL('./typecheck-durations.json', import.meta.url), 'utf8'),
    ),
    shards = planTypecheckShards(
      discoverTypecheckPackages(rootDirectory),
      durations.packages,
      count,
    ),
    shard = shards[index]
  if (!shard) throw new Error('Invalid typecheck shard index')
  console.log(
    JSON.stringify({
      event: 'typecheck.plan',
      shard: index,
      count,
      packages: shard.packages.map((pkg) => pkg.name),
      baselineSeconds: Math.round(shard.seconds * 100) / 100,
    }),
  )
  if (!list) process.exitCode = runTypecheckShard(rootDirectory, shard)
}
