import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'

// Mounted at /qa in the final image. No application, migration or seed is run.
assert.equal(process.cwd(), '/app')
assert.equal(process.getuid(), 1000)
assert.equal(Bun.version, '1.4.4')
assert.equal(process.env.NODE_ENV, 'production')
// Resolve the content validator and its GLB inspector in the production closure.
const { conferirConteudoCompilado } = await import(
  Bun.resolveSync('@sistemazero/molda-cenarios-motor/conteudo', '/app/packages/studio')
)
assert.equal(typeof conferirConteudoCompilado, 'function')
// Capability flags are optional at boot. Exercise their enabled composition in the
// actual Bun image too, without starting workers, migrations or a database client.
const { Elysia } = await import(Bun.resolveSync('elysia', '/app/packages/members'))
const { coursePromotionPeerRoutes, coursePromotionSourceRoutes } = await import(
  '/app/packages/members/src/interfaces/http/routes/course-promotion-peer.routes.ts'
)
const { healthRoutes } = await import(
  '/app/packages/members/src/interfaces/http/routes/health.routes.ts'
)
const capabilityApp = new Elysia()
  .use(
    coursePromotionPeerRoutes({
      service: {},
      token: 'peer-capability-'.repeat(4),
      enabled: true,
    }),
  )
  .use(
    coursePromotionSourceRoutes({
      service: {},
      token: 'source-capability-'.repeat(4),
    }),
  )
  .use(healthRoutes(async () => ({ ready: true, checks: { db: 'ok' } })))
  .compile()
for (const path of ['/health', '/readyz']) {
  const response = await capabilityApp.handle(new Request(`http://localhost${path}`))
  assert.equal(response.status, 200, `Publication capability captured ${path}`)
  await response.arrayBuffer()
}
const privateCapability = await capabilityApp.handle(
  new Request('http://localhost/members/internal/course-promotions/capabilities'),
)
assert.equal(privateCapability.status, 401)
await privateCapability.arrayBuffer()
const workspaces = [
  'arquipelago-contracts',
  'core',
  'members',
  'molda',
  'molda-cenarios-core',
  'molda-cenarios-motor',
  'pinta',
  'studio',
  'ui',
]
assert.deepEqual(readdirSync('/app/packages').sort(), workspaces)
for (const path of [
  '/root/.bun/install/cache',
  '/home/bun/.bun/install/cache',
  '/app/docs',
  '/app/patches',
  '/app/bun.lock',
  '/app/.git',
  '/app/.cache',
  '/app/packages/members/tests',
  '/app/packages/members/qa',
  '/app/packages/members/scripts/test-pensa-db.ts',
  '/app/packages/members/scripts/convert-studio-manifest-examples.ts',
  '/app/node_modules/@biomejs/biome',
]) {
  assert.equal(existsSync(path), false, `Unexpected runtime artifact: ${path}`)
}
const manifest = JSON.parse(readFileSync('/app/packages/members/package.json', 'utf8'))
assert.equal(manifest.dependencies['drizzle-kit'], '^0.31.5')
assert.equal(manifest.devDependencies['drizzle-kit'], undefined)
for (const [consumer, workspace] of [
  ['members', 'arquipelago-contracts'],
  ['members', 'core'],
  ['members', 'pinta'],
  ['members', 'studio'],
  ['studio', 'ui'],
  ['studio', 'molda-cenarios-motor'],
  ['molda-cenarios-motor', 'molda'],
]) {
  assert.equal(
    realpathSync(Bun.resolveSync(`@sistemazero/${workspace}`, `/app/packages/${consumer}`)),
    `/app/packages/${workspace}/src/index.ts`,
  )
}
for (const [name, command] of Object.entries(manifest.scripts)) {
  const path = /^bun run (scripts\/\S+\.ts)$/.exec(command)?.[1]
  if (path && name !== 'test:pensa-db')
    assert.ok(statSync(`/app/packages/members/${path}`).isFile())
}
// The operational curriculum belongs to the package, not the excluded docs tree.
// The offline seed must resolve it in the actual read-only image without a database.
const seed = Bun.spawn(
  ['bun', '--no-env-file', 'scripts/seed-creator-journey.ts', 'plan', '--offline'],
  { cwd: '/app/packages/members', stdout: 'pipe', stderr: 'pipe' },
)
const [seedCode, seedOutput, seedErrors] = await Promise.all([
  seed.exited,
  new Response(seed.stdout).text(),
  new Response(seed.stderr).text(),
])
assert.equal(seedCode, 0, seedErrors)
const seedPlan = JSON.parse(seedOutput)
assert.equal(seedPlan.offline, true)
assert.ok(seedPlan.totals.courses > 0)
const migrationRoot = '/app/packages/members/src/infrastructure/persistence/drizzle/migrations'
const journalBytes = readFileSync(`${migrationRoot}/meta/_journal.json`)
const journal = JSON.parse(journalBytes.toString('utf8'))
assert.ok(journal.entries.length > 0)
for (const entry of journal.entries)
  assert.ok(statSync(`${migrationRoot}/${entry.tag}.sql`).size > 0)
const { default: config } = await import('/app/packages/members/drizzle.config.ts')
assert.equal(config.dialect, 'postgresql')
assert.equal(config.migrations.table, 'members_migrations')
const { withPensaCutoverMigrations } = await import(
  '/app/packages/members/scripts/pensa-cutover-migrations.ts'
)
let temporaryPensaFolder
await withPensaCutoverMigrations(migrationRoot, async (folder, tags) => {
  temporaryPensaFolder = folder
  assert.deepEqual(tags, [
    '0126_pensa_functional_reset',
    '0127_pensa_functional_schema',
    '0128_pensa_remove_documentary_workflow',
  ])
  for (const tag of tags)
    assert.deepEqual(
      readFileSync(`${folder}/${tag}.sql`),
      readFileSync(`${migrationRoot}/${tag}.sql`),
    )
})
assert.equal(existsSync(temporaryPensaFolder), false)
// Verify packaged catalogs using the actual loader in the final read-only image.
const { readHistoricalArchiveProofs } = await import(
  '/app/packages/members/scripts/journal-historical-lineage.ts'
)
const { readJournal } = await import('/app/packages/members/scripts/journal-preflight.ts')
assert.deepEqual(
  readHistoricalArchiveProofs().map((row) => row.sha256),
  [
    'f53c45b632b72b800916840432781e6a1ddd6d1af76d5aec5f87fef2ae556519',
    '5cc54dbe3b41a559b3d7674b6ef1064c92c3737717e4f342516fc83f63d387f9',
  ],
)
assert.ok(readJournal().some((row) => row.tag === '0202_talented_loners'))
const { loadStudioAuthoringPolicy, STUDIO_POLICY_DIRECTORY } = await import(
  '/app/packages/members/src/infrastructure/config/studio-authoring-policy.ts'
)
const bundledCatalogs = readdirSync(STUDIO_POLICY_DIRECTORY).filter((name) =>
  name.endsWith('.json'),
)
assert.ok(bundledCatalogs.length > 0)
for (const file of bundledCatalogs) {
  const policy = await loadStudioAuthoringPolicy({
    STUDIO_AUTHORING_POLICY_SHA256: file.slice(0, -5),
  })
  assert.ok(policy.describe().releases.length > 0)
}
const operations = readdirSync('/app/packages/members/scripts')
  .filter((name) => name.endsWith('.ts'))
  .map((name) => `/app/packages/members/scripts/${name}`)
// Compile the actual application and retained operators without evaluating them.
const graph = await Bun.build({
  entrypoints: [
    '/app/packages/members/src/index.ts',
    '/app/scripts/release/start.mjs',
    '/app/scripts/release/kids-journey-bootstrap.mjs',
    ...operations,
  ],
  target: 'bun',
})
assert.ok(graph.success, 'The real Members application/operational graphs must resolve')
const migration = Bun.spawn(
  ['bun', '--no-env-file', 'run', '--filter', '@sistemazero/members', 'db:migrate', '--help'],
  { cwd: '/app', stdout: 'pipe', stderr: 'pipe' },
)
const [migrationCode, stdout, stderr] = await Promise.all([
  migration.exited,
  new Response(migration.stdout).text(),
  new Response(migration.stderr).text(),
])
assert.equal(migrationCode, 0, `Migration CLI failed: ${stderr}`)
assert.match(stdout + stderr, /drizzle-kit migrate/)
const maintenance = Bun.spawn(
  ['bun', '--no-env-file', '/app/scripts/release/start.mjs', '/absent-entrypoint.ts'],
  {
    env: {
      PATH: process.env.PATH,
      NODE_ENV: 'production',
      RELEASE_MAINTENANCE_MODE: 'full',
      HOST: '127.0.0.1',
      PORT: '3004',
    },
    stdout: 'pipe',
    stderr: 'inherit',
  },
)
try {
  const reader = maintenance.stdout.getReader()
  let startup = ''
  try {
    while (!startup.includes('\n')) {
      const next = await reader.read()
      assert.equal(next.done, false, 'Maintenance exited before listening')
      startup += new TextDecoder().decode(next.value)
      assert.ok(startup.length < 4096)
    }
  } finally {
    reader.releaseLock()
  }
  assert.equal(JSON.parse(startup.trim()).event, 'release.maintenance')
  const ready = await fetch('http://127.0.0.1:3004/readyz')
  assert.equal(ready.status, 200)
  assert.equal(ready.headers.get('x-release-maintenance'), 'full')
  assert.deepEqual(await ready.json(), { status: 'maintenance' })
  const unavailable = await fetch('http://127.0.0.1:3004/must-not-run-application')
  assert.equal(unavailable.status, 503)
  assert.equal((await unavailable.json()).error.code, 'RELEASE_MAINTENANCE')
} finally {
  maintenance.kill('SIGTERM')
  assert.equal(await maintenance.exited, 0)
}
console.log(
  JSON.stringify({
    state: 'MEMBERS_IMAGE_STATIC_SMOKE_PASSED',
    bun: Bun.version,
    uid: process.getuid(),
    workspaces,
    migrationEntries: journal.entries.length,
    migrationJournalSha256: createHash('sha256').update(journalBytes).digest('hex'),
    operationalEntrypoints: operations.length,
    runtimeStartGraph: true,
    migrationCli: true,
    pensaSqlSelection: true,
    verifiedBundledCatalogs: bundledCatalogs.length,
    maintenanceDoesNotImportApplication: true,
    migrationsApplied: false,
    applicationBooted: false,
    databaseQualified: false,
    pid1ShutdownQualified: false,
  }),
)
