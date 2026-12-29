import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

// Only disposable local Docker fixtures. No environment files, ports, provider credentials or APIs.
const services = ['auth', 'api-gateway', 'multiplayer']
const root = resolve(import.meta.dirname, '../..')
const directory = await mkdtemp(join(tmpdir(), 'sz-service-signal-'))
const nonce = randomUUID()
const images = []
const containers = []
const records = []
const fixture = `
const server = Bun.serve({ port: 31337, fetch: () => new Response('fixture') })
process.once('SIGTERM', () => {
  setTimeout(() => {
    server.stop(true)
    console.log(JSON.stringify({ event: 'drained', pid: process.pid }))
    process.exit(0)
  }, 75)
})
console.log(JSON.stringify({ event: 'started', pid: process.pid, runtime: Bun.version }))
`

function docker(args, timeout = 120000) {
  const result = spawnSync('docker', args, { encoding: 'utf8', timeout })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`Docker ${args[0]} failed: ${result.stderr.trim()}`)
  return result.stdout.trim()
}

function fixtureEvents(logs) {
  return logs.split('\n').flatMap((line) => {
    const start = line.indexOf('{"event":')
    if (start < 0) return []
    try {
      return [JSON.parse(line.slice(start))]
    } catch {
      return []
    }
  })
}

async function inspectLaunch(service, image, mode) {
  const name = `sz-signal-${nonce}-${service}-${mode}`
  containers.push(name)
  docker([
    'run',
    '-d',
    '--name',
    name,
    '--network',
    'none',
    '--cap-drop',
    'ALL',
    image,
    ...(mode === 'workspace'
      ? ['bun', 'run', '--filter', `@sistemazero/${service}`, 'start']
      : ['bun', `packages/${service}/src/index.ts`]),
  ])
  let started
  const deadline = performance.now() + 5000
  while (!started && performance.now() < deadline) {
    const logs = docker(['logs', name])
    started = fixtureEvents(logs).find((row) => row.event === 'started')
    if (!started) await delay(100)
  }
  assert.ok(started, `Fixture ${service}/${mode} did not start: ${docker(['logs', name])}`)
  const stopped = performance.now()
  docker(['stop', '--time', '3', name], 10000)
  const events = fixtureEvents(docker(['logs', name]))
  return {
    service,
    mode,
    pid: started.pid,
    runtime: started.runtime,
    exitCode: Number(docker(['inspect', '--format', '{{.State.ExitCode}}', name])),
    drained: events.some((row) => row.event === 'drained'),
    shutdownMs: Math.round(performance.now() - stopped),
  }
}

try {
  await writeFile(
    join(directory, 'package.json'),
    JSON.stringify({
      name: 'disposable-signal-fixture',
      private: true,
      workspaces: ['packages/*'],
    }),
  )
  for (const service of services) {
    const path = join(directory, 'packages', service)
    await mkdir(join(path, 'src'), { recursive: true })
    await writeFile(
      join(path, 'package.json'),
      JSON.stringify({
        name: `@sistemazero/${service}`,
        scripts: { start: 'bun run src/index.ts' },
      }),
    )
    await writeFile(join(path, 'src/index.ts'), fixture)
  }
  for (const service of services) {
    const dockerfile = await readFile(join(root, 'packages', service, 'Dockerfile'), 'utf8')
    const sourceImage = dockerfile.match(/^FROM\s+(oven\/bun:[^\s]+)/m)?.[1]
    assert.ok(sourceImage, `Missing Bun image for ${service}`)
    const image = `sz-signal-${service}:${nonce}`
    images.push(image)
    await writeFile(
      join(directory, 'Dockerfile'),
      `FROM ${sourceImage}\nWORKDIR /app\nCOPY --chown=bun:bun . .\nUSER bun\n`,
    )
    docker(['build', '-q', '-t', image, directory], 240000)
    const configPath = service === 'multiplayer' ? 'staging-services' : 'services'
    const config = JSON.parse(
      await readFile(join(root, '.railway', configPath, `${service}.json`), 'utf8'),
    )
    const actual = config.deploy.startCommand
    assert.ok(
      [
        `bun run --filter @sistemazero/${service} start`,
        `bun packages/${service}/src/index.ts`,
      ].includes(actual),
      `Unqualified command for ${service}`,
    )
    const actualMode = actual.includes('--filter') ? 'workspace' : 'direct'
    for (const mode of ['workspace', 'direct']) {
      const record = {
        ...(await inspectLaunch(service, image, mode)),
        sourceImage,
        actual: mode === actualMode,
      }
      records.push(record)
      console.log(JSON.stringify(record))
    }
  }
  for (const record of records.filter((row) => row.actual)) {
    assert.equal(record.runtime, record.sourceImage.split(':')[1].split('@')[0])
    assert.equal(record.drained, true, `SIGTERM did not reach ${record.service}`)
    assert.equal(record.exitCode, 0, `Unclean shutdown for ${record.service}`)
  }
} finally {
  for (const name of containers) docker(['rm', '-f', name])
  for (const image of images) docker(['image', 'rm', '-f', image])
  assert.ok(directory.startsWith(join(tmpdir(), 'sz-service-signal-')))
  await rm(directory, { recursive: true, force: true })
}
