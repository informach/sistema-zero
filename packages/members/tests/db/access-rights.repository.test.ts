import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { ACCESS_ACTIONS, type AccessGrant, type ResourceRef } from '@sistemazero/core/access-rights'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { createLogger } from '@sistemazero/core/logging'
import { eq } from 'drizzle-orm'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { AccessDecisionService } from '../../src/application/access-rights/access-decision.service'
import type { AccessSourceCommand } from '../../src/domain/access-rights/source-command'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import {
  accessDecisionAudit,
  accessGrantSources,
  accessGrants,
  accessRightsOperations,
  profileAllocations,
} from '../../src/infrastructure/persistence/drizzle/schema'

const configuredUrl = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !configuredUrl)
  throw new Error('ACCESS_RIGHTS_TEST_DATABASE_URL obrigatória nesta bateria.')
if (configuredUrl) {
  const url = new URL(configuredUrl)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(url.pathname)
  )
    throw new Error('A prova exige uma conexão PostgreSQL local descartável identificada.')
}
const databaseName = `access_rights_members_${randomUUID().replaceAll('-', '')}`
const now = new Date('2026-11-29T12:00:00.000Z')
const start = '2026-11-01T00:00:00.000Z',
  end = '2026-12-29T00:00:00.000Z'
const game: ResourceRef = { kind: 'arquipelago', worldRef: 'vagalume' }
const profileId = randomUUID(),
  familyId = randomUUID(),
  actorId = randomUUID()
const actor: VerifiedActor = {
  actorId,
  sessionId: randomUUID(),
  familyId,
  kind: 'learner',
  effectiveProfileId: profileId,
  supportCaseId: null,
  authorizationVersion: 1,
}
let connection: DbConnection | null = null
let admin: ReturnType<typeof postgres> | null = null
let created = false
function current() {
  if (!connection) throw new Error('Banco não preparado.')
  return connection
}
async function failureMessage(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (error) {
    if (!(error instanceof Error)) throw error
    return error.message
  }
  throw new Error('A operação deveria ter sido recusada.')
}
function command(
  beneficiary: AccessGrant['beneficiary'] = { kind: 'profile', profileId },
  resources: ResourceRef[] = [game],
): AccessSourceCommand {
  const source = { kind: 'purchase', id: randomUUID(), version: 1 } as const
  return {
    operationId: randomUUID(),
    expectedVersion: 0,
    source,
    beneficiary,
    profileCapacity: beneficiary.kind === 'profile' ? null : 1,
    state: 'confirmed',
    grants: resources.map((resource) => ({
      id: randomUUID(),
      source,
      beneficiary,
      resource,
      actions: ['start', 'read'],
      startsAt: start,
      endsAt: end,
      policyVersion: 'test-v1',
      status: 'active',
    })),
  }
}
function service(
  repository: DrizzleAccessRightsRepository,
  options: { actorAllowed?: boolean; admission?: 'pending' | 'ready'; blocked?: boolean } = {},
) {
  return new AccessDecisionService({
    rights: repository,
    clock: () => now,
    id: randomUUID,
    logger: createLogger({ level: 'error' }),
    identity: {
      scope: async (_actor, selected) => ({
        profileId: selected.profileId,
        admission: options.admission ?? 'ready',
        actorAllowed: options.actorAllowed ?? true,
        authorizationVersion: 1,
        validUntil: '2027-01-01T00:00:00.000Z',
      }),
    },
    policy: {
      policy: async () => ({
        state: 'available',
        actions: options.blocked ? [] : ACCESS_ACTIONS,
        validUntil: '2027-01-01T00:00:00.000Z',
      }),
    },
  })
}

describe.skipIf(!configuredUrl)('direitos positivos e capacidade no PostgreSQL real', () => {
  let repository: DrizzleAccessRightsRepository
  beforeAll(async () => {
    if (!configuredUrl) throw new Error('URL ausente.')
    const url = new URL(configuredUrl)
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, connect_timeout: 3, onnotice: () => {} })
    if (!/^access_rights_members_[0-9a-f]{32}$/.test(databaseName))
      throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${databaseName}"`)
    created = true
    url.pathname = `/${databaseName}`
    connection = createDbConnection(url.toString(), { max: 5 })
    const options = {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'members_migrations',
      migrationsSchema: 'drizzle',
    }
    // O histórico adiciona e usa valores de enum em releases distintas. Preservar essas
    // fronteiras no bootstrap; a migration nova passa pelo migrator oficial duas vezes.
    await connection.sql`create schema drizzle`
    await connection.sql`create table drizzle.members_migrations (id serial primary key, hash text not null, created_at bigint)`
    const history = readMigrationFiles(options)
    const boundary = history.findIndex((migration) =>
      migration.sql.some((statement) =>
        statement.includes('CREATE TABLE "members"."access_grants"'),
      ),
    )
    if (boundary < 0) throw new Error('Migration de concessões não encontrada.')
    for (const migration of history.slice(0, boundary)) {
      for (const statement of migration.sql)
        if (statement.trim()) await connection.sql.unsafe(statement)
      await connection.sql`insert into drizzle.members_migrations (hash, created_at) values (${migration.hash}, ${migration.folderMillis})`
    }
    await migrate(connection.db, options)
    await migrate(connection.db, options)
    repository = new DrizzleAccessRightsRepository(connection.db)
  }, 60_000)

  afterAll(async () => {
    if (connection) await connection.close()
    if (admin) {
      try {
        if (created) await admin.unsafe(`drop database "${databaseName}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
    }
  })

  test('fonte concede somente recursos/ações explícitos e decisões são auditadas', async () => {
    const input = command()
    await repository.applySource(input, now)
    const sut = service(repository)
    expect(await sut.decide(actor, { profileId, resource: game, action: 'start' })).toMatchObject({
      status: 'allowed',
    })
    expect(await sut.decide(actor, { profileId, resource: game, action: 'edit' })).toEqual({
      status: 'denied',
      reason: 'not_covered',
    })
    const rows = await current()
      .db.select()
      .from(accessDecisionAudit)
      .where(eq(accessDecisionAudit.actorUserId, actorId))
    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.decision.status).sort()).toEqual(['allowed', 'denied'])
  })

  test('retry é idempotente, mudança de payload não reaproveita a mesma operação', async () => {
    const input = command()
    const results = await Promise.all([
      repository.applySource(input, now),
      repository.applySource(input, now),
    ])
    expect(results[0]).toEqual(results[1])
    expect(
      await current()
        .db.select()
        .from(accessGrants)
        .where(eq(accessGrants.sourceId, input.source.id)),
    ).toHaveLength(1)
    expect(
      await failureMessage(() =>
        repository.applySource(
          {
            ...input,
            profileCapacity: null,
            grants: input.grants.map((grant) => ({ ...grant, actions: ['read'] })),
          },
          now,
        ),
      ),
    ).toContain('outro comando')
    expect(
      await current()
        .db.select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, input.operationId)),
    ).toHaveLength(1)
  })

  test('licença financeira sem alocação não atende o perfil; última vaga não é vendida duas vezes', async () => {
    const childA = randomUUID(),
      childB = randomUUID()
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    expect(
      await repository.evidence({ profileId: childA, resource: game, action: 'start' }),
    ).toHaveLength(0)
    const results = await Promise.allSettled(
      [childA, childB].map((id) =>
        repository.allocate(
          {
            operationId: randomUUID(),
            allocationId: randomUUID(),
            source: input.source,
            profileId: id,
          },
          now,
        ),
      ),
    )
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    const rows = await current()
      .db.select()
      .from(profileAllocations)
      .where(eq(profileAllocations.sourceId, input.source.id))
    expect(rows).toHaveLength(1)
    const winner = rows[0]
    if (!winner) throw new Error('Alocação ausente.')
    const evidence = await repository.evidence({
      profileId: winner.profileId,
      resource: game,
      action: 'start',
    })
    expect(evidence).toHaveLength(1)
    expect(evidence[0]?.allocation?.owner).toEqual({ kind: 'family', familyId })
  })

  test('release mantém histórico terminal e libera capacidade para uma nova alocação explícita', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    const allocationId = randomUUID(),
      child = randomUUID()
    const allocation = {
      operationId: randomUUID(),
      allocationId,
      source: input.source,
      profileId: child,
    }
    await repository.allocate(allocation, now)
    const release = { operationId: randomUUID(), allocationId, expectedVersion: 1 }
    const later = new Date(now.getTime() + 1_000)
    expect(await repository.release(release, later)).toEqual({
      operationId: release.operationId,
      version: 2,
    })
    expect(await repository.release(release, later)).toEqual({
      operationId: release.operationId,
      version: 2,
    })
    expect(
      await failureMessage(() =>
        repository.release({ ...release, operationId: randomUUID() }, later),
      ),
    ).toContain('alterada')
    expect(
      await failureMessage(() =>
        repository.allocate({ ...allocation, operationId: randomUUID() }, later),
      ),
    ).toContain('já utilizada')
    await repository.allocate(
      { ...allocation, operationId: randomUUID(), allocationId: randomUUID() },
      later,
    )
    const rows = await current()
      .db.select()
      .from(profileAllocations)
      .where(eq(profileAllocations.sourceId, input.source.id))
    expect(rows.filter((row) => row.state === 'ended')).toHaveLength(1)
    expect(rows.filter((row) => row.state === 'active')).toHaveLength(1)
  })

  test('revisão não reaproveita grant revogado e falha não revoga os direitos anteriores', async () => {
    const input = command()
    await repository.applySource(input, now)
    const revised: AccessSourceCommand = {
      ...input,
      operationId: randomUUID(),
      expectedVersion: 1,
      source: { ...input.source, version: 2 },
      grants: input.grants.map((grant) => ({ ...grant, source: { ...grant.source, version: 2 } })),
    }
    expect(await failureMessage(() => repository.applySource(revised, now))).toContain(
      'Identidade de concessão',
    )
    expect(
      (
        await current()
          .db.select()
          .from(accessGrantSources)
          .where(eq(accessGrantSources.id, input.source.id))
      )[0]?.version,
    ).toBe(1)
    expect(
      (
        await current()
          .db.select()
          .from(accessGrants)
          .where(eq(accessGrants.sourceId, input.source.id))
      )[0]?.status,
    ).toBe('active')
    expect(
      await failureMessage(() =>
        repository.applySource({ ...input, operationId: randomUUID() }, now),
      ),
    ).toContain('atualize a revisão')
  })

  test('revogar uma de duas fontes preserva a independente e não transforma quarto em produto', async () => {
    const child = randomUUID(),
      library: ResourceRef = {
        kind: 'activity_library',
        libraryId: randomUUID(),
        catalogAudience: 'family',
      }
    const base = command({ kind: 'profile', profileId: child }, [game, library])
    const separate = command({ kind: 'profile', profileId: child }, [game])
    await repository.applySource(base, now)
    await repository.applySource(separate, now)
    await repository.applySource(
      {
        ...base,
        operationId: randomUUID(),
        expectedVersion: 1,
        source: { ...base.source, version: 2 },
        state: 'revoked',
        grants: [],
      },
      now,
    )
    const sut = service(repository)
    const childActor = { ...actor, effectiveProfileId: child }
    expect(
      await sut.decide(childActor, { profileId: child, resource: game, action: 'start' }),
    ).toMatchObject({ status: 'allowed', sourceGrantIds: separate.grants.map((grant) => grant.id) })
    expect(
      await sut.decide(childActor, {
        profileId: child,
        resource: { kind: 'profile_native', profileId: child, feature: 'personal_room' },
        action: 'edit',
      }),
    ).toMatchObject({ status: 'allowed', authority: 'native_profile' })
    expect(
      await sut.decide(childActor, { profileId: child, resource: library, action: 'start' }),
    ).toMatchObject({ status: 'denied' })
    expect(
      await failureMessage(() =>
        repository.applySource({ ...separate, operationId: randomUUID(), expectedVersion: 0 }, now),
      ),
    ).toContain('atualize')
  })

  test('admissão e controle parental continuam independentes da licença paga', async () => {
    const input = command()
    await repository.applySource(input, now)
    expect(
      await service(repository, { admission: 'pending' }).decide(actor, {
        profileId,
        resource: game,
        action: 'start',
      }),
    ).toEqual({ status: 'denied', reason: 'admission_pending' })
    expect(
      await service(repository, { blocked: true }).decide(actor, {
        profileId,
        resource: game,
        action: 'start',
      }),
    ).toEqual({ status: 'denied', reason: 'policy_blocked' })
    expect(
      await service(repository, { actorAllowed: false }).decide(actor, {
        profileId,
        resource: game,
        action: 'start',
      }),
    ).toEqual({ status: 'denied', reason: 'policy_blocked' })
  })

  test('renovação cria nova revisão e mantém a alocação sem reabrir os grants antigos', async () => {
    const input = command({ kind: 'family', familyId })
    const child = randomUUID()
    const previousGrant = input.grants[0]
    if (!previousGrant) throw new Error('Concessão de teste ausente.')
    await repository.applySource(input, now)
    await repository.allocate(
      {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: input.source,
        profileId: child,
      },
      now,
    )
    const revision: AccessSourceCommand = {
      ...input,
      operationId: randomUUID(),
      expectedVersion: 1,
      source: { ...input.source, version: 2 },
      grants: input.grants.map((grant) => ({
        ...grant,
        id: randomUUID(),
        source: { ...grant.source, version: 2 },
        endsAt: '2027-01-29T00:00:00.000Z',
      })),
    }
    await repository.applySource(revision, now)
    const evidence = await repository.evidence({
      profileId: child,
      resource: game,
      action: 'start',
    })
    expect(evidence.map((item) => item.grant.id)).toEqual(revision.grants.map((grant) => grant.id))
    expect(evidence[0]?.allocation?.profileId).toBe(child)
    expect(
      (
        await current().db.select().from(accessGrants).where(eq(accessGrants.id, previousGrant.id))
      )[0]?.status,
    ).toBe('revoked')
  })

  test('redução de capacidade não expulsa silenciosamente perfis alocados', async () => {
    const input = { ...command({ kind: 'family', familyId }), profileCapacity: 2 }
    await repository.applySource(input, now)
    for (const child of [randomUUID(), randomUUID()])
      await repository.allocate(
        {
          operationId: randomUUID(),
          allocationId: randomUUID(),
          source: input.source,
          profileId: child,
        },
        now,
      )
    const revision: AccessSourceCommand = {
      ...input,
      operationId: randomUUID(),
      expectedVersion: 1,
      source: { ...input.source, version: 2 },
      profileCapacity: 1,
      grants: input.grants.map((grant) => ({
        ...grant,
        id: randomUUID(),
        source: { ...grant.source, version: 2 },
      })),
    }
    expect(await failureMessage(() => repository.applySource(revision, now))).toContain(
      'não comporta',
    )
    expect(
      (
        await current()
          .db.select()
          .from(accessGrantSources)
          .where(eq(accessGrantSources.id, input.source.id))
      )[0]?.version,
    ).toBe(1)
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, input.source.id)),
    ).toHaveLength(2)
  })

  test('revogação concorrente à alocação termina sem vaga ativa nem ressurreição da fonte', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    const revoke: AccessSourceCommand = {
      ...input,
      operationId: randomUUID(),
      expectedVersion: 1,
      source: { ...input.source, version: 2 },
      state: 'revoked',
      grants: [],
    }
    const results = await Promise.allSettled([
      repository.allocate(
        {
          operationId: randomUUID(),
          allocationId: randomUUID(),
          source: input.source,
          profileId: randomUUID(),
        },
        now,
      ),
      repository.applySource(revoke, now),
    ])
    expect(results[1]?.status).toBe('fulfilled')
    const allocations = await current()
      .db.select()
      .from(profileAllocations)
      .where(eq(profileAllocations.sourceId, input.source.id))
    expect(allocations.every((allocation) => allocation.state === 'ended')).toBe(true)
    const grants = await current()
      .db.select()
      .from(accessGrants)
      .where(eq(accessGrants.sourceId, input.source.id))
    expect(grants.every((grant) => grant.status === 'revoked')).toBe(true)
    expect(
      await failureMessage(() =>
        repository.applySource(
          {
            ...input,
            operationId: randomUUID(),
            expectedVersion: 2,
            source: { ...input.source, version: 3 },
            grants: input.grants.map((grant) => ({
              ...grant,
              id: randomUUID(),
              source: { ...grant.source, version: 3 },
            })),
          },
          now,
        ),
      ),
    ).toContain('reabrir')
  })

  test('revogação com instante capturado antes da alocação vencedora não falha nem cria cobertura invertida', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    const allocationAt = new Date(now.getTime() + 1_000)
    await repository.allocate(
      {
        operationId: randomUUID(),
        allocationId: randomUUID(),
        source: input.source,
        profileId: randomUUID(),
      },
      allocationAt,
    )
    // Ordem de commit produzida quando o comando de revogação aguarda a trava:
    // o evento já ocorreu em now; a alocação concorrente foi persistida em now+1s.
    await repository.applySource(
      {
        ...input,
        operationId: randomUUID(),
        expectedVersion: 1,
        source: { ...input.source, version: 2 },
        state: 'revoked',
        grants: [],
      },
      now,
    )
    const rows = await current()
      .db.select()
      .from(profileAllocations)
      .where(eq(profileAllocations.sourceId, input.source.id))
    expect(rows).toHaveLength(1)
    expect(rows[0]?.state).toBe('ended')
    expect(rows[0]?.endsAt).toEqual(allocationAt)
    const source = (
      await current()
        .db.select()
        .from(accessGrantSources)
        .where(eq(accessGrantSources.id, input.source.id))
    )[0]
    expect(source?.state).toBe('revoked')
    expect(source?.updatedAt).toEqual(now)
  })

  test('CHECK do banco não admite capacidade nula para família mesmo fora do DAO', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    const rejected = await failureMessage(
      () =>
        current()
          .sql`update members.access_grant_sources set profile_capacity = null where id = ${input.source.id}`,
    )
    expect(rejected).toContain('access_sources_capacity_check')
  })
})
