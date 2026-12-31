import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { ACCESS_ACTIONS, type AccessGrant, type ResourceRef } from '@sistemazero/core/access-rights'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { createLogger } from '@sistemazero/core/logging'
import {
  type FamilyProfileReservationCommand,
  ProfileCapacityCancellationSchema,
} from '@sistemazero/core/profile-admission'
import { eq, sql } from 'drizzle-orm'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { AccessDecisionService } from '../../src/application/access-rights/access-decision.service'
import { ProfileCapacityService } from '../../src/application/kids-journey/profile-capacity.service'
import type { AccessSourceCommand } from '../../src/domain/access-rights/source-command'
import {
  DrizzleAccessRightsRepository,
  readProfileGrantEvidenceBatchOn,
} from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { observeAuditWait } from '../../src/infrastructure/persistence/drizzle/decision-audit-wait'
import { DrizzleProfileCapacityRepository } from '../../src/infrastructure/persistence/drizzle/profile-capacity.repository'
import {
  accessDecisionAudit,
  accessGrantSources,
  accessGrants,
  accessRightsOperations,
  profileAllocations,
  profileReservationCancellations,
  schema,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildApp } from '../helpers'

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
async function failureCode(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (cause) {
    if (cause && typeof cause === 'object' && 'code' in cause && typeof cause.code === 'string')
      return cause.code
    throw cause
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
    repository = new DrizzleAccessRightsRepository(connection.db, undefined, connection.sql)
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

  test('leituras simultâneas de mapa têm uma linha para cada decisão e isolam o lote em conflito', async () => {
    const actorUserId = randomUUID()
    const record = (id: string) =>
      repository.recordDecision({
        id,
        actorUserId,
        selection: {
          profileId,
          resource: {
            kind: 'activity_library',
            libraryId: randomUUID(),
            catalogAudience: 'family',
          },
          action: 'read',
        },
        decision: { status: 'denied', reason: 'not_covered' },
        at: now,
        dispatch: 'map_read',
      })
    const ids = Array.from({ length: 9 }, () => randomUUID())
    await Promise.all(ids.map(record))
    const next = randomUUID()
    const results = await Promise.allSettled([record(next), record(randomUUID()), record(ids[0]!)])
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected', 'rejected'])
    const rows = await current()
      .db.select()
      .from(accessDecisionAudit)
      .where(eq(accessDecisionAudit.actorUserId, actorUserId))
    expect(rows.map((row) => row.id).sort()).toEqual([...ids, next].sort())
  })

  test('auditoria concorrente confirma as linhas juntas e não faz gravação parcial em conflito', async () => {
    const actorUserId = randomUUID()
    const record = (id: string) =>
      repository.recordDecision({
        id,
        actorUserId,
        selection: { profileId, resource: game, action: 'read' },
        decision: { status: 'denied', reason: 'not_covered' },
        at: now,
      })
    const ids = Array.from({ length: 4 }, () => randomUUID())
    await Promise.all(ids.map(record))
    const results = await Promise.allSettled([record(randomUUID()), record(ids[0]!)])
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected'])
    const rows = await current()
      .db.select()
      .from(accessDecisionAudit)
      .where(eq(accessDecisionAudit.actorUserId, actorUserId))
    expect(rows.map((r) => r.id).sort()).toEqual([...ids].sort())
    expect(
      rows.every(
        (r) =>
          r.decidedAt.getTime() === now.getTime() &&
          r.profileId === profileId &&
          r.decision.status === 'denied',
      ),
    ).toBe(true)
  })

  test('a espera do INSERT registra apenas os totais, sem confirmar antes do commit', async () => {
    const { sql: pool, db } = current()
    const logged = Promise.withResolvers<Record<string, unknown> | undefined>()
    const logger = {
      ...createLogger({ level: 'error' }),
      info: (message: string, fields?: Record<string, unknown>) => {
        if (message === 'access.audit.wait') logged.resolve(fields)
      },
    }
    const repo = new DrizzleAccessRightsRepository(db, logger, pool, observeAuditWait(pool, logger))
    let write: Promise<void> | undefined
    let confirmed = false
    await pool.begin(async (tx) => {
      await tx`lock table members.access_decision_audit in share mode`
      write = repo
        .recordDecision({
          id: randomUUID(),
          actorUserId: randomUUID(),
          selection: { profileId, resource: game, action: 'read' },
          decision: { status: 'denied', reason: 'not_covered' },
          at: now,
        })
        .then(() => {
          confirmed = true
        })
      const fields = await Promise.race([logged.promise, Bun.sleep(2200).then(() => null)])
      expect(fields).toEqual({
        active: 1,
        locks: 1,
        wal: 0,
        io: 0,
        oldestStatementMs: expect.any(Number),
        sampleMs: expect.any(Number),
      })
      expect(confirmed).toBeFalse()
    })
    await write
    expect(confirmed).toBeTrue()
  })

  test('a gravação preparada preserva exatamente os valores da gravação do Drizzle', async () => {
    const owner = randomUUID()
    const txRepository = new DrizzleAccessRightsRepository(current().db)
    const input = {
      actorUserId: owner,
      selection: { profileId, resource: game, action: 'read' as const },
      decision: { status: 'denied' as const, reason: 'not_covered' as const },
      at: new Date('2026-12-30T02:17:43.123-03:00'),
    }
    const ids = [randomUUID(), randomUUID()]
    await Promise.all(
      [repository, txRepository].map((repo, i) => repo.recordDecision({ ...input, id: ids[i]! })),
    )
    const rows = await current()
      .db.select()
      .from(accessDecisionAudit)
      .where(eq(accessDecisionAudit.actorUserId, owner))
    expect(rows.map((r) => r.id).sort()).toEqual(ids.sort())
    expect(rows[0]).toEqual({ ...rows[1]!, id: rows[0]!.id })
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

  function reservation(
    source: AccessGrant['source'],
    child = randomUUID(),
  ): FamilyProfileReservationCommand {
    return {
      operationId: randomUUID(),
      allocationId: randomUUID(),
      source,
      learner: {
        profileId: child,
        admission: 'pending',
        custody: { kind: 'family_account', familyId },
      },
    }
  }

  test.each([
    game,
    { kind: 'activity_library', libraryId: randomUUID(), catalogAudience: 'family' },
    {
      kind: 'official_workshop_participation',
      occurrenceId: randomUUID(),
      participantId: randomUUID(),
    },
  ] satisfies ResourceRef[])('reserva avulsa usa só sua fonte e não presume assinatura ou direito à Jornada (%j)', async (resource) => {
    const input = command({ kind: 'family', familyId }, [resource]),
      cmd = reservation(input.source)
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      first = await sut.reserve(cmd)
    expect(first).toEqual({
      operationId: cmd.operationId,
      allocationId: cmd.allocationId,
      profileId: cmd.learner.profileId,
      source: cmd.source,
      allocationVersion: 1,
      status: 'reserved',
      checkedAt: now.toISOString(),
      validUntil: new Date(now.getTime() + 2000).toISOString(),
    })
    expect(await sut.reserve(cmd)).toEqual(first)
    const evidence = await repository.evidence({
      profileId: cmd.learner.profileId,
      resource,
      action: 'start',
    })
    expect(evidence).toHaveLength(1)
    expect(evidence[0]?.grant.resource).toEqual(resource)
    expect(
      await repository.evidence({
        profileId: cmd.learner.profileId,
        resource: { kind: 'journey', audience: 'kids' },
        action: 'start',
      }),
    ).toEqual([])
  })

  test('reserva recusa família alheia, custódia provisória e perfil pronto sem consumir capacidade', async () => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source)
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now)
    expect(
      await failureMessage(() =>
        sut.reserve({
          ...cmd,
          learner: { ...cmd.learner, custody: { kind: 'family_account', familyId: randomUUID() } },
        }),
      ),
    ).toContain('não está disponível')
    for (const learner of [
      { ...cmd.learner, admission: 'ready' as const },
      {
        ...cmd.learner,
        custody: {
          kind: 'institutional_provisional' as const,
          institutionId: randomUUID(),
          registrationId: randomUUID(),
        },
      },
    ])
      expect(await failureMessage(() => sut.reserve({ ...cmd, learner }))).toContain(
        'perfil familiar pendente',
      )
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, input.source.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, cmd.operationId)),
    ).toHaveLength(0)
  })

  test('última vaga disputa entre reserva de admissão e alocação comum na mesma cerca', async () => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source)
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      outcomes = await Promise.allSettled([
        sut.reserve(cmd),
        repository.allocate(
          {
            operationId: randomUUID(),
            allocationId: randomUUID(),
            source: input.source,
            profileId: randomUUID(),
          },
          now,
        ),
      ])
    expect(outcomes.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(outcomes.filter((result) => result.status === 'rejected')).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, input.source.id)),
    ).toHaveLength(1)
  })

  test('reservas simultâneas do mesmo pedido compartilham uma alocação e um recibo', async () => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source)
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      results = await Promise.all([sut.reserve(cmd), sut.reserve(cmd)])
    expect(results[0]).toEqual(results[1])
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, input.source.id)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, cmd.operationId)),
    ).toHaveLength(1)
  })

  test('timeout real de lock retorna indisponibilidade sem recibo nem vaga parcial', async () => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source)
    await repository.applySource(input, now)
    const ready = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      holder = current().db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`access-source:${input.source.kind}:${input.source.id}`}, 0))`,
        )
        ready.resolve()
        await release.promise
      })
    try {
      await ready.promise
      expect(
        await failureMessage(() =>
          new DrizzleProfileCapacityRepository(current().db, () => now).reserve(cmd),
        ),
      ).toContain('Não foi possível confirmar')
      expect(
        await current()
          .db.select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, cmd.allocationId)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(accessRightsOperations)
          .where(eq(accessRightsOperations.id, cmd.operationId)),
      ).toHaveLength(0)
    } finally {
      release.resolve()
      await holder
    }
  })

  test('nonce de reserva não aceita payload diferente nem colide com operação de alocação comum', async () => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source)
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now)
    await sut.reserve(cmd)
    expect(
      await failureMessage(() => sut.reserve({ ...cmd, allocationId: randomUUID() })),
    ).toContain('outro comando')
    expect(
      await failureMessage(() =>
        repository.allocate(
          {
            operationId: cmd.operationId,
            allocationId: cmd.allocationId,
            source: cmd.source,
            profileId: cmd.learner.profileId,
          },
          now,
        ),
      ),
    ).toContain('outro comando')
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, input.source.id)),
    ).toHaveLength(1)
  })

  test('replay após liberação ou revogação não confirma reserva encerrada', async () => {
    for (const terminate of ['release', 'revoke']) {
      const input = command({ kind: 'family', familyId }),
        cmd = reservation(input.source)
      await repository.applySource(input, now)
      const sut = new DrizzleProfileCapacityRepository(current().db, () => now)
      await sut.reserve(cmd)
      if (terminate === 'release')
        await repository.release(
          { operationId: randomUUID(), allocationId: cmd.allocationId, expectedVersion: 1 },
          now,
        )
      else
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
      expect(await failureMessage(() => sut.reserve(cmd))).toContain('não está')
      const rows = await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.id, cmd.allocationId))
      expect(rows).toHaveLength(1)
      expect(rows[0]?.state).toBe('ended')
    }
  })

  test('reserva futura não antecipa vigência; revisão antiga e grant já vencido não reservam', async () => {
    const future = command({ kind: 'family', familyId }),
      cmd = reservation(future.source)
    future.grants = future.grants.map((grant) => ({
      ...grant,
      startsAt: '2026-12-01T00:00:00.000Z',
    }))
    await repository.applySource(future, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now)
    await sut.reserve(cmd)
    const evidence = await repository.evidence({
      profileId: cmd.learner.profileId,
      resource: game,
      action: 'start',
    })
    expect(evidence[0]?.grant.startsAt).toBe('2026-12-01T00:00:00.000Z')
    expect(
      await failureMessage(() =>
        sut.reserve({ ...reservation(future.source), source: { ...future.source, version: 2 } }),
      ),
    ).toContain('não está disponível')
    const expired = command({ kind: 'family', familyId })
    expired.grants = expired.grants.map((grant) => ({ ...grant, endsAt: now.toISOString() }))
    await repository.applySource(expired, now)
    expect(await failureMessage(() => sut.reserve(reservation(expired.source)))).toContain(
      'Não há concessão',
    )
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, expired.source.id)),
    ).toHaveLength(0)
  })

  test('janela da conferência pode ser renovada sem soltar a vaga nem criar outra alocação', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    let at = now
    const sut = new DrizzleProfileCapacityRepository(current().db, () => at),
      cmd = reservation(input.source),
      first = await sut.reserve(cmd)
    at = new Date(now.getTime() + 3000)
    const renewed = await sut.reserve(cmd)
    expect(renewed).toMatchObject({
      operationId: first.operationId,
      allocationId: first.allocationId,
      allocationVersion: 1,
      checkedAt: at.toISOString(),
    })
    expect(Date.parse(first.validUntil)).toBeLessThan(at.getTime())
    expect(Date.parse(renewed.validUntil)).toBeGreaterThan(at.getTime())
    expect(await failureCode(() => sut.reserve(reservation(input.source)))).toBe(
      'PROFILE_CAPACITY_FULL',
    )
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, input.source.id)),
    ).toHaveLength(1)
    await sut.cancel({ operationId: randomUUID(), reservation: cmd })
    expect((await sut.reserve(reservation(input.source))).status).toBe('reserved')
  })

  test('conferência da fonte não ultrapassa o fim da última concessão disponível', async () => {
    const input = command({ kind: 'family', familyId })
    const deadline = new Date(now.getTime() + 1000).toISOString()
    input.grants = input.grants.map((grant) => ({ ...grant, endsAt: deadline }))
    await repository.applySource(input, now)
    const receipt = await new DrizzleProfileCapacityRepository(current().db, () => now).reserve(
      reservation(input.source),
    )
    expect(receipt.validUntil).toBe(deadline)
    expect(Date.parse(receipt.validUntil) - Date.parse(receipt.checkedAt)).toBe(1000)
  })

  test('cancelamento antes da reserva impede RPC atrasado sem fabricar recibo de reserva', async () => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source),
      cancel = { operationId: randomUUID(), reservation: cmd }
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      first = await sut.cancel(cancel)
    expect(ProfileCapacityCancellationSchema.parse(first)).toEqual({
      operationId: cancel.operationId,
      reservationOperationId: cmd.operationId,
      allocationId: cmd.allocationId,
      profileId: cmd.learner.profileId,
      source: cmd.source,
      status: 'cancelled',
    })
    expect(await sut.cancel(cancel)).toEqual(first)
    expect(
      await current()
        .db.select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, cmd.operationId)),
    ).toHaveLength(0)
    expect(await failureCode(() => sut.reserve(cmd))).toBe('PROFILE_RESERVATION_CONFLICT')
    expect(await failureCode(() => sut.reserve({ ...cmd, operationId: randomUUID() }))).toBe(
      'PROFILE_RESERVATION_CONFLICT',
    )
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.sourceId, input.source.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(profileReservationCancellations)
        .where(eq(profileReservationCancellations.allocationId, cmd.allocationId)),
    ).toHaveLength(1)
    // The same source's actual capacity remains available to another legitimate creation.
    expect((await sut.reserve(reservation(input.source))).status).toBe('reserved')
  })

  test.each([
    'allocation',
    'operation',
  ] as const)('IDs terminais da reserva não podem ser reutilizados por escritores comuns em outra fonte (%s)', async (kind) => {
    const input = command({ kind: 'family', familyId }),
      other = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    await repository.applySource(other, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      cmd = reservation(input.source),
      cancel = { operationId: randomUUID(), reservation: cmd }
    const first = await sut.cancel(cancel)
    const attempt = command({ kind: 'family', familyId })
    attempt.operationId = cmd.operationId
    expect(
      await failureMessage(() =>
        kind === 'allocation'
          ? repository.allocate(
              {
                operationId: randomUUID(),
                allocationId: cmd.allocationId,
                source: other.source,
                profileId: randomUUID(),
              },
              now,
            )
          : repository.applySource(attempt, now),
      ),
    ).toContain('cancelad')
    expect(await sut.cancel(cancel)).toEqual(first)
    expect(
      await current()
        .db.select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, cmd.operationId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.id, cmd.allocationId)),
    ).toHaveLength(0)
  })

  test('fontes diferentes serializam a disputa pelo mesmo ID de alocação terminal', async () => {
    const input = command({ kind: 'family', familyId }),
      other = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    await repository.applySource(other, now)
    const cmd = reservation(input.source),
      ready = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile-allocation:${cmd.allocationId}`},0))`,
      )
      ready.resolve()
      await release.promise
    })
    await ready.promise
    const outcomes = Promise.allSettled([
      new DrizzleProfileCapacityRepository(current().db, () => now).cancel({
        operationId: randomUUID(),
        reservation: cmd,
      }),
      repository.allocate(
        {
          operationId: randomUUID(),
          allocationId: cmd.allocationId,
          source: other.source,
          profileId: randomUUID(),
        },
        now,
      ),
    ])
    try {
      let waiting = 0
      const until = Date.now() + 1000
      do {
        const [row] = await current()
          .sql`select count(*)::int as waiting from pg_stat_activity where datname=current_database() and pid <> pg_backend_pid() and wait_event='advisory'`
        waiting = Number(row?.waiting ?? 0)
        if (waiting >= 2) break
        await Bun.sleep(5)
      } while (Date.now() < until)
      expect(waiting).toBe(2)
    } finally {
      release.resolve()
      await holder
      await outcomes
    }
    const results = await outcomes
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const cancelled = await current()
      .db.select()
      .from(profileReservationCancellations)
      .where(eq(profileReservationCancellations.allocationId, cmd.allocationId))
    const allocations = await current()
      .db.select()
      .from(profileAllocations)
      .where(eq(profileAllocations.id, cmd.allocationId))
    if (cancelled.length) expect(allocations).toHaveLength(0)
    else expect(allocations[0]).toMatchObject({ sourceId: other.source.id, state: 'active' })
  })

  test('lote de perfis separa direitos diretos e vagas ativas da mesma fonte sem duplicar', async () => {
    const a = randomUUID(),
      b = randomUUID(),
      c = randomUUID()
    const family = command({ kind: 'family', familyId })
    family.profileCapacity = 4
    const direct = command({ kind: 'profile', profileId: a })
    await repository.applySource(family, now)
    await repository.applySource(direct, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now)
    for (const id of [a, b, randomUUID()]) await sut.reserve(reservation(family.source, id))
    const ended = reservation(family.source, c)
    await sut.reserve(ended)
    await sut.cancel({ operationId: randomUUID(), reservation: ended })
    let queries = 0
    const result = await readProfileGrantEvidenceBatchOn(current().db, [a, b, c, a], async () => {
      queries++
    })
    expect(queries).toBe(1)
    expect([...result.keys()]).toEqual([a, b, c])
    expect(result.get(a)).toHaveLength(2)
    expect(result.get(a)).toContainEqual(
      expect.objectContaining({
        allocation: null,
        grant: expect.objectContaining({ id: direct.grants[0]!.id }),
      }),
    )
    for (const id of [a, b]) {
      const shared = result.get(id)?.filter((row) => row.grant.id === family.grants[0]!.id)
      expect(shared).toHaveLength(1)
      expect(shared?.[0]?.allocation?.profileId).toBe(id)
    }
    expect(result.get(b)).toHaveLength(1)
    expect(result.get(c)).toEqual([])
  })

  test('cancelamento libera só sua alocação e mantém concessões e outro perfil da mesma fonte', async () => {
    const input = command({ kind: 'family', familyId })
    input.profileCapacity = 2
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      a = reservation(input.source),
      b = reservation(input.source)
    await sut.reserve(a)
    await sut.reserve(b)
    const cancel = { operationId: randomUUID(), reservation: a },
      first = await sut.cancel(cancel)
    expect(await sut.cancel(cancel)).toEqual(first)
    const rows = await current()
      .db.select()
      .from(profileAllocations)
      .where(eq(profileAllocations.sourceId, input.source.id))
    expect(rows.find((row) => row.id === a.allocationId)).toMatchObject({
      state: 'ended',
      version: 2,
      endsAt: now,
    })
    expect(rows.find((row) => row.id === b.allocationId)).toMatchObject({
      state: 'active',
      version: 1,
      endsAt: null,
    })
    expect(
      (
        await current()
          .db.select()
          .from(accessGrants)
          .where(eq(accessGrants.sourceId, input.source.id))
      )[0]?.status,
    ).toBe('active')
    expect((await sut.reserve(reservation(input.source))).status).toBe('reserved')
    expect(await failureCode(() => sut.reserve(a))).toBe('PROFILE_RESERVATION_CONFLICT')
  })

  test('reserva e cancelamento concorrentes terminam sem vaga ativa nem ressurreição', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      cmd = reservation(input.source),
      cancel = { operationId: randomUUID(), reservation: cmd }
    const results = await Promise.allSettled([sut.reserve(cmd), sut.cancel(cancel)])
    expect(results[1]?.status).toBe('fulfilled')
    expect(
      (
        await current()
          .db.select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, cmd.allocationId))
      ).every((row) => row.state === 'ended'),
    ).toBe(true)
    expect(await failureCode(() => sut.reserve(cmd))).toBe('PROFILE_RESERVATION_CONFLICT')
    expect(await sut.cancel(cancel)).toMatchObject({ status: 'cancelled' })
    expect((await sut.reserve(reservation(input.source))).status).toBe('reserved')
  })

  test('fonte revogada ou concessão vencida não impede limpar a reserva antiga', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      cmd = reservation(input.source)
    await sut.reserve(cmd)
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
    expect((await sut.cancel({ operationId: randomUUID(), reservation: cmd })).status).toBe(
      'cancelled',
    )
    expect(
      (
        await current()
          .db.select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, cmd.allocationId))
      )[0]?.version,
    ).toBe(2)
    const second = command({ kind: 'family', familyId })
    await repository.applySource(second, now)
    const secondReservation = reservation(second.source)
    await sut.reserve(secondReservation)
    expect(
      (
        await new DrizzleProfileCapacityRepository(
          current().db,
          () => new Date('2027-01-01T12:00:00Z'),
        ).cancel({ operationId: randomUUID(), reservation: secondReservation })
      ).status,
    ).toBe('cancelled')
  })

  test('colisão de nonce ou tentativa de cancelar outra família não encerra a alocação', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      cmd = reservation(input.source)
    await sut.reserve(cmd)
    expect(
      await failureMessage(() => sut.cancel({ operationId: input.operationId, reservation: cmd })),
    ).toContain('não corresponde')
    expect(
      await failureMessage(() =>
        sut.cancel({
          operationId: randomUUID(),
          reservation: {
            ...cmd,
            learner: {
              ...cmd.learner,
              custody: { kind: 'family_account', familyId: randomUUID() },
            },
          },
        }),
      ),
    ).toContain('não corresponde')
    const cancel = { operationId: randomUUID(), reservation: cmd }
    await sut.cancel(cancel)
    expect(
      await failureMessage(() => sut.cancel({ ...cancel, operationId: randomUUID() })),
    ).toContain('não corresponde')
    expect(
      await failureMessage(() =>
        sut.cancel({ ...cancel, reservation: { ...cmd, allocationId: randomUUID() } }),
      ),
    ).toContain('não corresponde')
    expect(
      await current()
        .db.select()
        .from(profileReservationCancellations)
        .where(eq(profileReservationCancellations.allocationId, cmd.allocationId)),
    ).toHaveLength(1)
  })

  test('cancelamento de admissão não pode encerrar uma alocação comum por adivinhar seu ID', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    const cmd = reservation(input.source)
    await repository.allocate(
      {
        operationId: randomUUID(),
        allocationId: cmd.allocationId,
        source: cmd.source,
        profileId: cmd.learner.profileId,
      },
      now,
    )
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now)
    expect(
      await failureMessage(() => sut.cancel({ operationId: randomUUID(), reservation: cmd })),
    ).toContain('não corresponde')
    expect(
      (
        await current()
          .db.select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, cmd.allocationId))
      )[0]?.state,
    ).toBe('active')
    expect(
      await current()
        .db.select()
        .from(profileReservationCancellations)
        .where(eq(profileReservationCancellations.allocationId, cmd.allocationId)),
    ).toHaveLength(0)
  })

  test('cancelamento faz rollback da liberação, recibo e cerca terminal se a janela vence', async () => {
    const input = command({ kind: 'family', familyId })
    await repository.applySource(input, now)
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      cmd = reservation(input.source)
    await sut.reserve(cmd)
    let finished = false
    const observed = drizzle(current().sql, {
      schema,
      logger: {
        logQuery(query) {
          if (query.startsWith('insert into "members"."profile_reservation_cancellations"'))
            finished = true
        },
      },
    })
    const late = new DrizzleProfileCapacityRepository(observed, () =>
        finished ? new Date(now.getTime() + 2000) : now,
      ),
      cancel = { operationId: randomUUID(), reservation: cmd }
    expect(await failureMessage(() => late.cancel(cancel))).toContain('Não foi possível confirmar')
    expect(
      (
        await current()
          .db.select()
          .from(profileAllocations)
          .where(eq(profileAllocations.id, cmd.allocationId))
      )[0],
    ).toMatchObject({ state: 'active', version: 1, endsAt: null })
    expect(
      await current()
        .db.select()
        .from(profileReservationCancellations)
        .where(eq(profileReservationCancellations.allocationId, cmd.allocationId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, cancel.operationId)),
    ).toHaveLength(0)
    expect((await sut.cancel(cancel)).status).toBe('cancelled')
  })

  test('HTTP real de cancelamento conserva autenticação interna, contrato estrito e recibo privado', async () => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source),
      cancel = { operationId: randomUUID(), reservation: cmd }
    await repository.applySource(input, now)
    const app = await reservationHttp(new DrizzleProfileCapacityRepository(current().db, () => now))
    const request = (body: unknown, headers: Record<string, string> = {}) =>
      new Request('http://members.test/members/internal/profile-admission/reservations/cancel', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'admission-synthetic-token',
          ...headers,
        },
        body: JSON.stringify(body),
      })
    const deniedHeaders: Record<string, string>[] = [
      { 'x-internal-token': 'wrong' },
      { authorization: 'Bearer rejected' },
      { 'x-auth-user-id': randomUUID() },
    ]
    for (const headers of deniedHeaders)
      expect((await app.handle(request(cancel, headers))).status).toBe(401)
    expect((await app.handle(request({ ...cancel, approved: true }))).status).toBe(400)
    expect((await app.handle(request({ ...cancel, operationId: cmd.operationId }))).status).toBe(
      400,
    )
    const first = await app.handle(request(cancel)),
      second = await app.handle(request(cancel))
    expect(first.status).toBe(200)
    expect(first.headers.get('cache-control')).toBe('private, no-store')
    expect(ProfileCapacityCancellationSchema.parse(await first.json())).toEqual(await second.json())
    expect((await app.handle(reservationRequest(cmd))).status).toBe(409)
  })

  async function reservationHttp(
    sut: DrizzleProfileCapacityRepository,
    token: string | undefined = 'admission-synthetic-token',
  ): Promise<{ handle(request: Request): Promise<Response> }> {
    return buildApp({
      profileCapacity: { service: new ProfileCapacityService(sut), admissionToken: token },
    }).app
  }
  function reservationRequest(body: unknown, headers: Record<string, string> = {}) {
    return new Request('http://members.test/members/internal/profile-admission/reservations', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': 'admission-synthetic-token',
        ...headers,
      },
      body: JSON.stringify(body),
    })
  }

  test('API privada registrada no servidor usa serviço e PostgreSQL reais, com recibo repetível', async () => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source)
    await repository.applySource(input, now)
    const app = await reservationHttp(new DrizzleProfileCapacityRepository(current().db, () => now))
    const first = await app.handle(reservationRequest(cmd)),
      second = await app.handle(reservationRequest(cmd))
    expect(first.status).toBe(200)
    expect(first.headers.get('cache-control')).toBe('private, no-store')
    expect(await first.json()).toEqual(await second.json())
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.id, cmd.allocationId)),
    ).toHaveLength(1)
  })

  test('API privada exige configuração/token e recusa identidade de navegador ou suporte', async () => {
    const sut = new DrizzleProfileCapacityRepository(current().db, () => now),
      cmd = reservation({ kind: 'purchase', id: randomUUID(), version: 1 })
    const configured = await reservationHttp(sut),
      unconfigured = await reservationHttp(sut, '')
    expect((await unconfigured.handle(reservationRequest(cmd))).status).toBe(401)
    const rejectedHeaders: Record<string, string>[] = [
      { 'x-internal-token': '' },
      { 'x-internal-token': 'wrong-token' },
      { 'x-auth-user-id': randomUUID() },
      { 'x-auth-account-id': randomUUID() },
      { 'x-auth-impersonator-id': randomUUID() },
      { authorization: 'Bearer forged' },
    ]
    for (const headers of rejectedHeaders)
      expect((await configured.handle(reservationRequest(cmd, headers))).status).toBe(401)
    expect(
      await current()
        .db.select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, cmd.operationId)),
    ).toHaveLength(0)
  })

  test('API privada não normaliza fora campos extras nem transforma validação em500', async () => {
    const app = await reservationHttp(
        new DrizzleProfileCapacityRepository(current().db, () => now),
      ),
      cmd = reservation({ kind: 'purchase', id: randomUUID(), version: 1 })
    for (const input of [
      { ...cmd, accountId: randomUUID() },
      { ...cmd, learner: { ...cmd.learner, ownerId: randomUUID() } },
      { ...cmd, source: { ...cmd.source, version: 0 } },
      { ...cmd, learner: { ...cmd.learner, admission: 'ready' } },
    ])
      expect((await app.handle(reservationRequest(input))).status).toBe(400)
    expect(
      await current()
        .db.select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, cmd.operationId)),
    ).toHaveLength(0)
  })

  test('API privada diferencia capacidade em conflito de janela indisponível', async () => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source)
    await repository.applySource(input, now)
    const app = await reservationHttp(new DrizzleProfileCapacityRepository(current().db, () => now))
    expect((await app.handle(reservationRequest(cmd))).status).toBe(200)
    const full = await app.handle(reservationRequest(reservation(input.source)))
    expect(full.status).toBe(409)
    expect(await full.json()).toMatchObject({ error: { code: 'PROFILE_CAPACITY_FULL' } })
    const unavailable = await app.handle(
      reservationRequest(reservation({ ...input.source, id: randomUUID() })),
    )
    expect(unavailable.status).toBe(409)
    expect(await unavailable.json()).toMatchObject({
      error: { code: 'PROFILE_SOURCE_UNAVAILABLE' },
    })
    const conflict = await app.handle(reservationRequest({ ...cmd, allocationId: randomUUID() }))
    expect(conflict.status).toBe(409)
    expect(await conflict.json()).toMatchObject({ error: { code: 'PROFILE_RESERVATION_CONFLICT' } })
    let reads = 0
    const late = await reservationHttp(
      new DrizzleProfileCapacityRepository(
        current().db,
        () => new Date(now.getTime() + (reads++ > 0 ? 2000 : 0)),
      ),
    )
    expect((await late.handle(reservationRequest(cmd))).status).toBe(503)
  })

  test.each([
    'window',
    'grant',
    'backwards',
  ] as const)('reserva faz rollback integral quando %s invalida depois do recibo SQL', async (kind) => {
    const input = command({ kind: 'family', familyId }),
      cmd = reservation(input.source)
    if (kind === 'grant')
      input.grants = input.grants.map((grant) => ({
        ...grant,
        endsAt: new Date(now.getTime() + 1000).toISOString(),
      }))
    await repository.applySource(input, now)
    let finished = false
    const observed = drizzle(current().sql, {
        schema,
        logger: {
          logQuery(query) {
            if (query.startsWith('insert into "members"."access_rights_operations"'))
              finished = true
          },
        },
      }),
      sut = new DrizzleProfileCapacityRepository(observed, () =>
        !finished
          ? now
          : new Date(now.getTime() + (kind === 'window' ? 2000 : kind === 'grant' ? 1000 : -1)),
      )
    expect(await failureMessage(() => sut.reserve(cmd))).toContain('Não foi possível confirmar')
    expect(
      await current()
        .db.select()
        .from(profileAllocations)
        .where(eq(profileAllocations.id, cmd.allocationId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(accessRightsOperations)
        .where(eq(accessRightsOperations.id, cmd.operationId)),
    ).toHaveLength(0)
  })
})
