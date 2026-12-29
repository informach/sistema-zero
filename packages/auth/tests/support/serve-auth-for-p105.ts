/** Produtores Auth reais e banco GUID para o probe do checkout. Cadastro sintético, sem dublê de autoridade. */
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { createLogger } from '@sistemazero/core/logging'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { Elysia } from 'elysia'
import postgres from 'postgres'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleFamilyCommerceAuthorityRepository } from '../../src/infrastructure/persistence/drizzle/family-commerce-authority.repository'
import { DrizzleLegacyFamilyBridgeRepository } from '../../src/infrastructure/persistence/drizzle/legacy-family-bridge.repository'
import {
  familyAccounts,
  familyMembers,
  profiles,
  users,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import {
  familyCommerceAuthorityRoutes,
  legacyFamilyBridgeRoutes,
} from '../../src/interfaces/http/routes/family-authority.routes'

const configured = process.env.P105_AUTH_TEST_DATABASE_URL,
  token = process.env.P105_AUTH_INTERNAL_TOKEN
if (!configured || !token) throw new Error('Banco local e token de teste Auth obrigatórios.')
const target = new URL(configured)
if (!['127.0.0.1', 'localhost'].includes(target.hostname) || !target.port)
  throw new Error('O probe exige PostgreSQL local identificado.')
target.pathname = '/postgres'
const admin = postgres(target.toString(), { max: 1, onnotice() {} })
const name = `auth_p105_${randomUUID().replaceAll('-', '')}`
await admin.unsafe(`create database "${name}"`)
target.pathname = `/${name}`
const connection = createDbConnection(target.toString(), { max: 4 })
let stopServer: (() => Promise<unknown>) | undefined, failure: { error: unknown } | undefined
try {
  await migrate(connection.db, {
    migrationsFolder: path.resolve(
      import.meta.dir,
      '../../src/infrastructure/persistence/drizzle/migrations',
    ),
    migrationsTable: 'auth_migrations',
  })
  const families: { accountId: string; guardianId: string; familyId: string; profileId: string }[] =
    []
  for (let i = 0; i < 8; i++) {
    const now = new Date(),
      accountId = randomUUID(),
      guardianId = randomUUID(),
      familyId = randomUUID(),
      profileId = randomUUID()
    for (const id of [accountId, guardianId])
      await connection.db.insert(users).values({
        id,
        email: `${id}@example.invalid`,
        passwordHash: 'test-only',
        firstName: 'Pessoa',
        lastName: 'Sintética',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      })
    await connection.db.insert(familyAccounts).values({
      id: familyId,
      state: 'active',
      principalUserId: accountId,
      legacyOwnerUserId: accountId,
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(familyMembers).values({
      familyId,
      userId: accountId,
      permissions: ['manage_billing', 'manage_family'],
      startsAt: now,
    })
    await connection.db
      .insert(familyMembers)
      .values({ familyId, userId: guardianId, permissions: ['manage_family'], startsAt: now })
    // B também tem família própria: compra pessoal não pertence automaticamente à família A.
    const ownFamilyId = randomUUID()
    await connection.db.insert(familyAccounts).values({
      id: ownFamilyId,
      state: 'active',
      principalUserId: guardianId,
      legacyOwnerUserId: guardianId,
      createdAt: now,
      updatedAt: now,
    })
    await connection.db.insert(familyMembers).values({
      familyId: ownFamilyId,
      userId: guardianId,
      permissions: ['manage_family', 'manage_billing'],
      startsAt: now,
    })
    await connection.db.insert(profiles).values({
      id: profileId,
      accountUserId: accountId,
      familyId,
      custodyKind: 'family_account',
      name: 'Criança sintética',
      admissionState: 'ready',
      createdAt: now,
      updatedAt: now,
    })
    families.push({ accountId, guardianId, familyId, profileId })
  }
  const clock = () => new Date(),
    logger = createLogger({ level: 'error' })
  const server = new Elysia()
    .onError(({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger })
      set.status = result.status
      return result.body
    })
    .get('/health', () => ({ status: 'ok' }))
    .use(
      familyCommerceAuthorityRoutes({
        authority: new DrizzleFamilyCommerceAuthorityRepository(connection.db, clock),
        clock,
        internalToken: token,
      }),
    )
    .use(
      legacyFamilyBridgeRoutes({
        bridge: new DrizzleLegacyFamilyBridgeRepository(connection.db),
        internalToken: token,
      }),
    )
    .listen({ hostname: '127.0.0.1', port: 0 })
  stopServer = () => server.stop(true)
  console.log(
    `P105_AUTH_READY ${JSON.stringify({ port: server.server?.port, databaseUrl: target.toString(), families })}`,
  )
  await new Promise<void>((resolve) => {
    process.once('SIGTERM', () => resolve())
    process.once('SIGINT', () => resolve())
    process.stdin.once('end', () => resolve())
    process.stdin.resume()
  })
} catch (error) {
  failure = { error }
}
const errors: unknown[] = []
const attempt = async (work: () => unknown) => {
  try {
    await work()
  } catch (error) {
    errors.push(error)
  }
}
await attempt(() => stopServer?.())
await attempt(() => connection.close())
await attempt(() => admin.unsafe(`drop database "${name}"`))
await attempt(() => admin.end({ timeout: 2 }))
if (failure || errors.length)
  throw new AggregateError(
    [...(failure ? [failure.error] : []), ...errors],
    'Falha no Auth do probe ou na limpeza do banco próprio.',
  )
process.exit(0)
