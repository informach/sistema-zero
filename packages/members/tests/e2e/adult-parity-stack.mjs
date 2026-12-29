// Synthetic, loopback-only QA stack. Run from the repository root with bun --no-env-file.
// No payments, messaging or AI provider is configured; no remote records are modified.
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import postgres from 'postgres'
import { createApplication as gatewayApp } from '../../../api-gateway/src/composition-root'
import { loadEnv as gatewayEnv } from '../../../api-gateway/src/infrastructure/config/env'
import { createApplication as authApp } from '../../../auth/src/composition-root'
import { loadEnv as authEnv } from '../../../auth/src/infrastructure/config/env'
import { createApplication as hubApp } from '../../../hub/src/composition-root'
import { loadEnv as hubEnv } from '../../../hub/src/infrastructure/config/env'
import { createApplication as institutionsApp } from '../../../institutions/src/composition-root'
import { loadEnv as institutionsEnv } from '../../../institutions/src/infrastructure/config/env'
import { SERVER_BLOCK_CATALOG } from '../../../studio/src/blockly/blockCatalog'
import { createApplication as membersApp } from '../../src/composition-root'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { loadEnv as membersEnv } from '../../src/infrastructure/config/env'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import {
  qaPythonHostOptionsFromEnvironment,
  readQaPythonPolicyDirectory,
} from './create-python-public-qa-policy.ts'

const secret = 'local-qa-internal-secret-2026-only'
const database =
  process.env.STUDIO_QA_DATABASE_URL ?? 'postgres://postgres@127.0.0.1:55433/sz_integrated_qa'
const target = new URL(database)
const databaseName = target.pathname.slice(1)
if (
  target.protocol !== 'postgres:' ||
  target.hostname !== '127.0.0.1' ||
  target.port !== '55433' ||
  target.username !== 'postgres' ||
  target.password ||
  target.search ||
  target.hash ||
  !/^sz_integrated_qa(?:_[a-z0-9]+)*$/.test(databaseName) ||
  databaseName.length > 60
)
  throw new Error('Explicit loopback55433 sz_integrated_qa[_attempt] database required')
const pythonQaConfig =
  process.env.STUDIO_QA_PYTHON_POLICY === '1'
    ? await readQaPythonPolicyDirectory(
        process.env.STUDIO_QA_PYTHON_CONFIG_DIRECTORY,
        qaPythonHostOptionsFromEnvironment(
          process.env.STUDIO_QA_PYTHON_HOST_PROFILE,
          process.env.STUDIO_QA_PYTHON_PROVIDER_ORIGIN,
          process.env.STUDIO_QA_PYTHON_APPROVAL_DIRECTORY,
          process.env.STUDIO_QA_PYTHON_APPROVAL_SHA256,
        ),
      )
    : undefined
const attemptId = `${new Date().toISOString().replaceAll(/[^0-9TZ]/g, '')}-${randomUUID()}`
const artifactDirectory = resolve(
  '.cache/studio-python-l0/public-chain-qa',
  databaseName,
  attemptId,
)
await mkdir(artifactDirectory, { recursive: true })
console.log(`Owned QA artifacts: ${artifactDirectory}`)
const manifestPath = resolve(artifactDirectory, 'manifest.json')
const lifetime = new AbortController()
const startup = Promise.withResolvers()
const apps = []
let sql, connection, stopping
let manifest = {
  version: 1,
  attemptId,
  database: databaseName,
  state: 'starting',
  startedAt: new Date().toISOString(),
  ports: { gateway: 43100, auth: 43102, members: 43104, hub: 43110, institutions: 43118 },
}
async function persistManifest() {
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n')
}
async function migrateCanonicalHistory(pkg) {
  if (!['members', 'auth', 'hub', 'institutions'].includes(pkg))
    throw new Error('Unknown QA migration owner')
  const table = `${pkg}_migrations`
  const migrations = readMigrationFiles({
    migrationsFolder: resolve(`packages/${pkg}/src/infrastructure/persistence/drizzle/migrations`),
  })
  if (!migrations.length) throw new Error(`Empty canonical ${pkg} migration history`)
  // Same checked journal/SQL history and per-migration commit boundary as the existing
  // Kids/Auth/Studio review database helpers. Historical enum ADD VALUE must commit
  // before the following canonical migration can consume it (PostgreSQL55P04).
  await sql`create schema if not exists drizzle`
  await sql.unsafe(
    `create table if not exists drizzle.${table} (id serial primary key, hash text not null, created_at bigint)`,
  )
  const applied = await sql.unsafe(
    `select hash,created_at from drizzle.${table} order by created_at,id`,
  )
  if (applied.length > migrations.length)
    throw new Error(`${pkg} QA journal contains unknown migration history`)
  for (const [index, migration] of migrations.entries()) {
    if (
      !Number.isSafeInteger(migration.folderMillis) ||
      (index > 0 && migrations[index - 1].folderMillis >= migration.folderMillis)
    )
      throw new Error(`${pkg} canonical migration journal order is invalid`)
    const row = applied[index]
    if (row && (Number(row.created_at) !== migration.folderMillis || row.hash !== migration.hash))
      throw new Error(`${pkg} QA migration history diverged at index ${index}`)
  }
  const committed = []
  for (const migration of migrations.slice(applied.length)) {
    lifetime.signal.throwIfAborted()
    await sql.begin(async (tx) => {
      for (const statement of migration.sql) {
        lifetime.signal.throwIfAborted()
        if (statement.trim()) await tx.unsafe(statement)
      }
      await tx.unsafe(`insert into drizzle.${table}(hash,created_at) values ($1,$2)`, [
        migration.hash,
        migration.folderMillis,
      ])
    })
    committed.push({ hash: migration.hash, createdAt: migration.folderMillis })
  }
  await writeFile(
    resolve(artifactDirectory, `migrations-${pkg}.json`),
    JSON.stringify(
      { package: pkg, previous: applied.length, total: migrations.length, committed },
      null,
      2,
    ) + '\n',
  )
  manifest.migrations ??= {}
  manifest.migrations[pkg] = {
    previous: applied.length,
    applied: committed.length,
    total: migrations.length,
  }
  await persistManifest()
}
async function shutdown(reason) {
  if (stopping) return stopping
  stopping = (async () => {
    lifetime.abort(new DOMException('Owned QA stack stopped', 'AbortError'))
    // No later factory resolution may escape the list being drained. Startup observes abort
    // before starting each owned app and resolves this barrier on both success and failure.
    await startup.promise
    const failures = []
    for (const app of apps.toReversed()) {
      try {
        await app.stop()
      } catch (error) {
        failures.push(error)
      }
    }
    if (connection) {
      try {
        await connection.close()
      } catch (error) {
        failures.push(error)
      }
      connection = undefined
    }
    if (sql) {
      try {
        await sql.end()
      } catch (error) {
        failures.push(error)
      }
      sql = undefined
    }
    manifest = {
      ...manifest,
      state: 'stopped',
      stoppedAt: new Date().toISOString(),
      stopReason: reason,
      cleanupErrors: failures.map((error) =>
        error instanceof Error ? error.message : String(error),
      ),
    }
    try {
      await persistManifest()
    } catch (error) {
      failures.push(error)
    }
    if (failures.length) throw new AggregateError(failures, 'Owned QA stack cleanup failed')
  })()
  return stopping
}
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => {
    void shutdown(signal).then(
      () => process.exit(0),
      (error) => {
        console.error(error)
        process.exit(1)
      },
    )
  })
try {
  await persistManifest()
  const admin = postgres('postgres://postgres@127.0.0.1:55433/postgres', {
    max: 1,
    onnotice: () => {},
  })
  try {
    const exists = (await admin`select 1 from pg_database where datname=${databaseName}`).length > 0
    if (process.env.STUDIO_QA_NEW_DATABASE === '1' && exists)
      throw new Error(
        'Fresh QA target already exists; choose a new attempt name instead of overwriting it',
      )
    if (!exists) await admin.unsafe(`CREATE DATABASE "${databaseName}"`)
  } finally {
    await admin.end()
  }
  sql = postgres(database, { max: 2, onnotice: () => {} })
  connection = createDbConnection(database, { max: 2 })
  for (const pkg of ['members', 'auth', 'hub', 'institutions']) await migrateCanonicalHistory(pkg)
  // Somente no banco descartável criado acima, antes de qualquer conversa.
  if (process.env.STUDIO_QA_NEW_DATABASE === '1')
    await activateEmptyConversationSourceFixture(connection.db, () => new Date())
  const userId = '11111111-aaaa-4111-8111-111111111111',
    courseId = '33333333-aaaa-4333-8333-333333333333'
  const password = 'Local-QA-adult-2026!'
  const now = new Date()
  const muralId = '44444444-aaaa-4444-8444-444444444444'
  const muralChannelId = '55555555-aaaa-4555-8555-555555555555'
  await sql`insert into hub.spaces(id,slug,name,audience,access_config,created_at,updated_at)values(${muralId},'mural-dos-criadores-adulto','Mural dos Criadores','adult',${sql.json({ visibility: 'public', courses: [], roles: [] })},${now},${now})on conflict(id)do nothing`
  await sql`insert into hub.channels(id,space_id,slug,name,posting_policy,created_at,updated_at)values(${muralChannelId},${muralId},'parede','Parede','staff_only',${now},${now})on conflict(id)do nothing`
  const hash = await Bun.password.hash(password, { algorithm: 'argon2id' })
  await sql`insert into auth.users (id,email,password_hash,first_name,last_name,role,status,password_set_at,created_at,updated_at) values (${userId},'qa-adult@example.invalid',${hash},'Aluno','QA','customer','active',${now},${now},${now}) on conflict(id) do nothing`
  const [qaAccount] = await sql`select email,role,status from auth.users where id=${userId}`
  if (
    qaAccount?.email !== 'qa-adult@example.invalid' ||
    qaAccount.role !== 'customer' ||
    qaAccount.status !== 'active'
  )
    throw new Error(
      'QA account must remain an active ordinary customer; do not revive or privilege an old fixture',
    )
  const blocks = SERVER_BLOCK_CATALOG.filter((e) => e.extension === 'game-2d')
    .slice(0, 30)
    .map((e) => e.type)
  await sql`insert into members.courses(id,slug,title,status,audience,level,metadata,created_at,updated_at)values(${courseId},'qa-jogos','Projeto de QA','published','adult','avancado',${sql.json({ studioUnlockBlocks: blocks })},${now},${now})on conflict(id)do nothing`
  const entitlements = new DrizzleEntitlementRepository(connection.db)
  for (const ref of [
    'qa-jogos',
    'all_kids_courses',
    'adult-estudio-completo',
    'adult-pinta',
    'adult-molda',
    'adult-pensa',
    'adult-clube-dos-criadores',
    'adult-mural-dos-criadores',
    'estudio-completo',
    'pinta',
    'molda',
  ]) {
    const productId = crypto.randomUUID(),
      offerId = crypto.randomUUID()
    const kind = ref.includes('mural') || ref.includes('clube') ? 'community' : 'course'
    const accessType =
      ref === 'all_kids_courses'
        ? 'all_kids_courses'
        : kind === 'community'
          ? 'community'
          : 'course'
    await entitlements.save(
      EntitlementAggregate.grant({
        id: crypto.randomUUID(),
        userId,
        productId,
        productKind: kind,
        accessType,
        courseRef: ref,
        offerId,
        snapshot: {
          offerId,
          offerSlug: 'local-qa',
          productId,
          sku: ref,
          name: ref,
          kind,
          accessType,
          courseRef: ref,
          fulfillment: {
            accessType,
            courseRef: ref,
            ...(ref === 'all_kids_courses' ? { maxProfiles: 5 } : {}),
          },
          resolvedAt: now.toISOString(),
        },
        sourceKind: 'manual',
        sourceId: `local-qa-${ref}`,
        subscriptionId: null,
        grantedAt: now,
        expiresAt: null,
        idempotencyKey: `local-qa-${ref}`,
      }),
    )
  }
  // A faixa Realizador vem da leitura nativa. Gravar a carteira antiga antes do
  // primeiro acesso deixa o adulto com histórico sem origem e bloqueia a leitura.
  await connection.close()
  connection = undefined
  const base = {
    NODE_ENV: 'test',
    DATABASE_URL: database,
    HOST: '127.0.0.1',
    INTERNAL_API_TOKEN: secret,
    GATEWAY_HMAC_SECRET: secret,
    GATEWAY_CONSUMER_ID: 'api-gateway',
    PAYMENTS_INTERNAL_TOKEN: secret,
    MARKETING_INTERNAL_TOKEN: secret,
    FUNNEL_INTERNAL_TOKEN: secret,
    AUTH_INTERNAL_TOKEN: secret,
    MEMBERS_INTERNAL_TOKEN: secret,
    GATEWAY_URL: 'http://127.0.0.1:43100',
    MEMBERS_HMAC_SECRET: 'local-qa-members-hmac-secret-2026-only',
    INSTITUTIONS_URL: 'http://127.0.0.1:43118',
    INSTITUTIONS_INTERNAL_TOKEN: secret,
    MEMBERS_PROFILE_ADMISSION_TOKEN: 'local-qa-profile-admission-secret-2026-only',
    CATALOG_INTERNAL_TOKEN: secret,
    HUB_INTERNAL_TOKEN: secret,
    AUTH_BASE_URL: 'http://127.0.0.1:43102',
    MEMBERS_BASE_URL: 'http://127.0.0.1:43104',
    HUB_BASE_URL: 'http://127.0.0.1:43110',
    KIDS_BFF_BASE_URL: 'http://127.0.0.1:43108',
    ADULT_BFF_BASE_URL: 'http://127.0.0.1:43107',
    CATALOG_BASE_URL: 'http://127.0.0.1:43103',
    JWT_ISSUER: 'local-qa-auth',
    JWT_AUDIENCE: 'local-qa',
    JWT_ALG: 'RS256',
    JWT_JWKS_URL: 'http://127.0.0.1:43102/auth/.well-known/jwks.json',
    MEMBER_SHELL_HMAC_SECRET: secret,
    FUNNEL_HMAC_SECRET: secret,
    AUTH_URL: 'http://127.0.0.1:43102',
    MEMBERS_URL: 'http://127.0.0.1:43104',
    HUB_URL: 'http://127.0.0.1:43110',
    CATALOG_URL: 'http://127.0.0.1:43103',
    PAYMENTS_URL: 'http://127.0.0.1:43101',
    MESSAGING_URL: 'http://127.0.0.1:43105',
    FUNNEL_URL: 'http://127.0.0.1:43106',
    FISCAL_URL: 'http://127.0.0.1:43111',
    REFERRALS_URL: 'http://127.0.0.1:43112',
    MARKETING_URL: 'http://127.0.0.1:43113',
    REQUIRE_ADMIN: 'true',
    GATEWAY_CONFIG_PATH: resolve('packages/api-gateway/gateway.config.ts'),
    COMMUNITY_URL: 'http://127.0.0.1:43107',
    KIDS_COMMUNITY_URL: 'http://127.0.0.1:43108',
  }
  if (pythonQaConfig) {
    base.STUDIO_AUTHORING_POLICY_JSON = pythonQaConfig.policyJson
    base.STUDIO_RUNTIME_HOSTS_JSON = pythonQaConfig.hostsJson
    manifest.pythonRuntime = structuredClone(pythonQaConfig.runtime)
    manifest.pythonOrigin = pythonQaConfig.origin
    manifest.pythonQaConfiguration = {
      directory: pythonQaConfig.directory,
      hashes: pythonQaConfig.hashes,
    }
    console.log('Local QA Python policy loaded:', pythonQaConfig.runtime.manifestSha256)
  }
  Object.assign(process.env, base)
  // Lote FC2: a admissão Kids não depende mais da política da Jornada (sem bootstrap aqui).
  for (const [create, load, port] of [
    [membersApp, membersEnv, '43104'],
    [authApp, authEnv, '43102'],
    [hubApp, hubEnv, '43110'],
    [institutionsApp, institutionsEnv, '43118'],
    [gatewayApp, gatewayEnv, '43100'],
  ]) {
    lifetime.signal.throwIfAborted()
    const app = await create(load({ ...base, PORT: port }))
    apps.push(app)
    lifetime.signal.throwIfAborted()
    await app.start()
  }
  async function request(path, token, body) {
    lifetime.signal.throwIfAborted()
    const response = await fetch(`http://127.0.0.1:43100${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        'content-type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(15_000)]),
    })
    return { status: response.status, body: await response.json() }
  }
  const login = await request('/auth/login', null, {
    platform: 'kids',
    email: 'qa-adult@example.invalid',
    password,
  })
  if (login.status !== 200 || typeof login.body.tokens?.accessToken !== 'string')
    throw new Error('Real Auth parent login failed')
  const parentToken = login.body.tokens.accessToken
  const historicalId = '22222222-aaaa-4222-8222-222222222222'
  const [historical] =
    await sql`select id,account_user_id,status,admission_state from auth.profiles where id=${historicalId}`
  let childId, profileOrigin
  if (historical) {
    if (
      historical.account_user_id !== userId ||
      historical.status !== 'active' ||
      historical.admission_state !== 'ready'
    )
      throw new Error(
        'Historical QA profile is not selectable; do not fabricate ready/repair orphan pending. Use a fresh QA database.',
      )
    childId = historical.id
    profileOrigin = 'historical-auth-ready'
  } else {
    const body = {
      requestId: '88888888-aaaa-4888-8888-888888888888',
      name: 'Criador QA',
      birthDate: '2016-04-10',
      publicProfileEnabled: true,
    }
    for (let attempt = 0; attempt < 30; attempt++) {
      const created = await request('/auth/profiles', parentToken, body)
      if (created.status !== 201 || typeof created.body.profile?.id !== 'string')
        throw new Error('Real Auth profile creation failed')
      childId ??= created.body.profile.id
      if (childId !== created.body.profile.id)
        throw new Error('Profile retry changed the child identity')
      if (created.body.profile.admissionState === 'ready') break
      if (created.body.profile.admissionState !== 'pending')
        throw new Error('Unexpected admission state')
      if (attempt === 29)
        throw new Error(
          'Profile admission remains pending; preserve its existing job and retry explicitly',
        )
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    profileOrigin = 'real-auth-create-and-admit'
  }
  const [earned] =
    await sql`select account_id,level,capabilities from members.kids_journey_earned where user_id=${childId}`
  if (!earned || earned.account_id !== userId)
    throw new Error(
      'Ready profile lacks canonical owner registry; use fresh QA target, never insert earned manually',
    )
  if (profileOrigin === 'real-auth-create-and-admit') {
    const [admission] =
      await sql`select p.admission_state,a.status,a.account_user_id,a.request_id from auth.profiles p
    join auth.profile_admissions a on a.profile_id=p.id where p.id=${childId}`
    if (
      admission?.admission_state !== 'ready' ||
      admission.status !== 'completed' ||
      admission.account_user_id !== userId ||
      admission.request_id !== '88888888-aaaa-4888-8888-888888888888'
    )
      throw new Error(
        'Auth admission/job completion was not durable; preserve the existing child/job',
      )
  }
  manifest = {
    ...manifest,
    state: 'admitted',
    userId,
    childId,
    profileOrigin,
    profileCreationRequestId:
      profileOrigin === 'real-auth-create-and-admit'
        ? '88888888-aaaa-4888-8888-888888888888'
        : null,
    email: 'qa-adult@example.invalid',
    manifestPath,
  }
  await persistManifest()
  await sql.end()
  sql = undefined
  manifest = { ...manifest, state: 'ready', readyAt: new Date().toISOString() }
  await persistManifest()
  startup.resolve()
  console.log(
    `Local QA stack ready; real Auth admission and the Kids profile registry verified. Manifest: ${manifestPath}`,
  )
} catch (error) {
  startup.resolve()
  try {
    await shutdown('startup-failure')
  } catch (cleanup) {
    throw new AggregateError([error, cleanup], 'QA startup and cleanup failed')
  }
  throw error
}
