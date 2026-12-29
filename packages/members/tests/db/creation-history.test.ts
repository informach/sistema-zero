import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
  type HistoryIdentityRecord,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import { CreationSourceMigratingError } from '../../src/domain/creations/creation.errors'
import {
  CreationHistoryConflictError,
  CreationHistoryUnavailableError,
} from '../../src/domain/creations/creation-history'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import { DrizzleCreationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryPlanRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-plan.repository'
import { DrizzleCreationHistoryPreviewReader } from '../../src/infrastructure/persistence/drizzle/creation-history-preview.reader'
import { readCreationHistorySource } from '../../src/infrastructure/persistence/drizzle/creation-history-source'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { withLegacyCreationMutation } from '../../src/infrastructure/persistence/drizzle/creation-source-control'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import {
  creationHistoryDecisions,
  creationHistoryHeads,
  creationHistoryItems,
  creationHistoryPlans,
  creationSourceControls,
  creationSourceOperations,
  creationSubjectBindings,
  learningCreations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const base = Date.parse('2027-03-12T12:00:00.000Z'),
  clock = () => new Date(base)
// Envelope de contrato identificado: prova SQL/contexto; não substitui teste do emissor Auth real.
function authority(
  actorId: string = randomUUID(),
  sessionId: string = randomUUID(),
  checkedAt = base,
  startedAt = checkedAt,
  selectedRecords?: HistoryIdentityRecord[],
): CreationHistoryAuthorityInput {
  const actor = { userId: actorId, sessionId },
    records: HistoryIdentityRecord[] = [
      {
        id: actorId,
        account: {
          id: actorId,
          createdAt: '2026-12-01T00:00:00.000001Z',
          status: 'active',
          version: 1,
          removalMarked: false,
        },
        profile: null,
        creation: null,
      },
    ],
    facts = selectedRecords ?? records,
    request = { actor, ids: facts.map((record) => record.id) }
  return {
    startedAt,
    expectedRequest: request,
    inspection: HistoryIdentityInspectionSchema.parse({
      request,
      operator: {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(checkedAt).toISOString(),
        validUntil: new Date(checkedAt + 2000).toISOString(),
      },
      records: facts,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(facts)),
    }),
  }
}
async function failure(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}
describe.skipIf(!accessRightsDatabaseUrl)('histórico de criações: fonte e pausa explícita', () => {
  test('fresh219 mantém legado normal e captura lesson-* com paginação, SHA e precisão SQL', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        owner = randomUUID(),
        legacy = new DrizzleCreationsRepository(db, 'kids')
      for (const itemId of ['Projeto-A', 'Projeto-B'])
        expect(
          await legacy.reserveUpload({
            userId: owner,
            accountId: owner,
            tool: 'lesson-molda',
            itemId,
            name: 'Nome privado não deve sair na captura',
            kind: 'model',
            itemUpdatedAt: clock(),
            now: clock(),
            bytes: 10,
            baseRevision: 0,
            thumb: null,
            limits: { maxItemBytes: 1000, maxTotalBytes: 2000, maxItemsPerTool: 10 },
          }),
        ).toMatchObject({ ok: true })
      const page = await db.transaction(async (tx) => {
        await tx.execute(sql`set local time zone 'UTC'`)
        return readCreationHistorySource(tx, { after: null, limit: 1 })
      })
      expect(page.items).toHaveLength(1)
      expect(page.items[0]?.key).toMatchObject({
        userId: owner,
        tool: 'lesson-molda',
        scopeRef: 'Projeto-A',
      })
      expect(page.nextCursor).not.toBeNull()
      const next = await db.transaction(async (tx) => {
        await tx.execute(sql`set local time zone 'UTC'`)
        return readCreationHistorySource(tx, { after: page.nextCursor, limit: 1 })
      })
      expect(next.items[0]?.key.scopeRef).toBe('Projeto-B')
      expect(next.nextCursor).toBeNull()
      expect(JSON.stringify(page)).not.toContain('Nome privado')
      const first = page.items[0]
      if (!first) throw new Error('A captura precisa da chave real.')
      await database.connection
        .sql`update members.creations set item_updated_at='2027-03-12T00:00:00.000001Z'::timestamptz where user_id=${owner}::uuid and item_id='Projeto-A'`
      const before = await db.transaction(async (tx) => {
        await tx.execute(sql`set local time zone 'UTC'`)
        return readCreationHistorySource(tx, { after: null, limit: 1 })
      })
      await database.connection
        .sql`update members.creations set item_updated_at='2027-03-12T00:00:00.000002Z'::timestamptz where user_id=${owner}::uuid and item_id='Projeto-A'`
      const after = await db.transaction(async (tx) => {
        await tx.execute(sql`set local time zone 'UTC'`)
        return readCreationHistorySource(tx, { after: null, limit: 1 })
      })
      expect(after.items[0]?.counts).toEqual(before.items[0]?.counts)
      expect(after.items[0]?.sourceHash).not.toBe(before.items[0]?.sourceHash)
    } finally {
      await database.close()
    }
  }, 30000)
  test('pausa só após operação própria, replay nova SID e erro sem SQL/cause para writer antigo', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        input = authority(),
        repository = new DrizzleCreationSourceRepository(db, clock),
        command = { id: randomUUID(), action: 'freeze' as const, expectedVersion: 0 as const }
      expect(await repository.read(input)).toEqual({
        mode: 'legacy',
        version: 0,
        operationId: null,
      })
      const accepted = await repository.freeze(input, command)
      expect(accepted).toMatchObject({
        state: 'recorded',
        operation: { after: { mode: 'frozen', version: 1, operationId: command.id } },
      })
      expect(JSON.stringify(accepted)).not.toContain(input.expectedRequest.actor.sessionId)
      const replay = await repository.freeze(authority(input.expectedRequest.actor.userId), command)
      expect(replay).toEqual({ ...accepted, state: 'replayed' })
      const denied = await failure(() =>
        withLegacyCreationMutation(db, (tx) =>
          tx.execute(sql`delete from members.creations where false`),
        ),
      )
      expect(denied).toBeInstanceOf(CreationSourceMigratingError)
      expect(denied).not.toHaveProperty('cause')
      expect(await db.select().from(creationSourceOperations)).toHaveLength(1)
    } finally {
      await database.close()
    }
  }, 30000)
  test('janela local antes da RPC não é renovada pela prova administrativa emitida depois', async () => {
    const database = await openAccessRightsDatabase(),
      name = `creation_source_expiry_${randomUUID().replaceAll('-', '')}`
    try {
      const db = database.connection.db,
        started = Date.now(),
        live = () => new Date(base + 1800 + Date.now() - started),
        input = authority(randomUUID(), randomUUID(), base + 1800, base),
        repository = new DrizzleCreationSourceRepository(db, live)
      await database.connection.sql.unsafe(
        `create function public.${name}() returns trigger language plpgsql as $$ begin perform pg_sleep(0.3); return NEW; end $$`,
      )
      await database.connection.sql.unsafe(
        `create trigger ${name} before insert on members.creation_source_operations for each row execute function public.${name}()`,
      )
      const result = await failure(() =>
        repository.freeze(input, { id: randomUUID(), action: 'freeze', expectedVersion: 0 }),
      )
      expect(result).toBeInstanceOf(CreationHistoryUnavailableError)
      expect(await db.select().from(creationSourceOperations)).toHaveLength(0)
      expect(await db.select().from(creationSourceControls)).toMatchObject([
        { mode: 'legacy', version: 0, operationId: null },
      ])
    } finally {
      await database.close()
    }
  }, 30000)
  test('plano congela coorte inclusive vazia e ACK usa comando/ator originais sem consultar fonte nova', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        repository = new DrizzleCreationHistoryPlanRepository(db, clock),
        input = authority(),
        command = { id: randomUUID(), after: null, limit: 2 }
      const accepted = await repository.capture(input, command)
      expect(accepted).toMatchObject({ state: 'recorded', plan: { items: [], nextCursor: null } })
      const owner = randomUUID(),
        legacy = new DrizzleCreationsRepository(db, 'kids')
      expect(
        await legacy.reserveUpload({
          userId: owner,
          accountId: owner,
          tool: 'lesson-molda',
          itemId: 'nova-fonte',
          name: 'Fonte posterior',
          kind: 'model',
          itemUpdatedAt: clock(),
          now: clock(),
          bytes: 10,
          baseRevision: 0,
          thumb: null,
          limits: { maxItemBytes: 1000, maxTotalBytes: 2000, maxItemsPerTool: 10 },
        }),
      ).toMatchObject({ ok: true })
      expect(
        await repository.capture(authority(input.expectedRequest.actor.userId), command),
      ).toEqual({ ...accepted, state: 'replayed' })
      expect(await repository.read(authority(), command.id)).toEqual(accepted.plan)
      expect(
        await failure(() => repository.capture(input, { ...command, limit: 1 })),
      ).toBeInstanceOf(CreationHistoryConflictError)
      expect(await failure(() => repository.capture(authority(), command))).toBeInstanceOf(
        CreationHistoryConflictError,
      )
      expect(await db.select().from(creationHistoryPlans)).toHaveLength(1)
      expect(await db.select().from(creationHistoryItems)).toHaveLength(0)
    } finally {
      await database.close()
    }
  }, 30000)
  test('leitura verifica JSON bruto do ledger antes de normalizar e nunca devolve prova privada', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        repository = new DrizzleCreationHistoryPlanRepository(db, clock),
        input = authority(),
        id = randomUUID()
      const accepted = await repository.capture(input, { id, after: null, limit: 1 })
      expect(JSON.stringify(accepted)).not.toContain(input.expectedRequest.actor.sessionId)
      await database.connection
        .sql`update members.creation_history_plans set record=jsonb_set(record,'{audit,role}','"superadmin"'::jsonb) where id=${id}::uuid`
      expect(await failure(() => repository.read(input, id))).toBeInstanceOf(
        CreationHistoryConflictError,
      )
    } finally {
      await database.close()
    }
  }, 30000)
  test('snapshot RR anterior à pausa não atravessa trigger com estado antigo', async () => {
    const database = await openAccessRightsDatabase(),
      db = database.connection.db
    let release = () => {},
      arrive = () => {}
    const blocked = new Promise<void>((resolve) => {
        release = resolve
      }),
      arrived = new Promise<void>((resolve) => {
        arrive = resolve
      })
    const pending = failure(() =>
      withLegacyCreationMutation(db, async (tx) => {
        await tx.execute(sql`set transaction isolation level repeatable read`)
        await tx.select().from(creationSourceControls)
        arrive()
        await blocked
        await tx.execute(sql`delete from members.creations where false`)
      }),
    )
    try {
      await Promise.race([
        arrived,
        pending.then(() => {
          throw new Error('O snapshot deve atingir a barreira antes de encerrar.')
        }),
      ])
      await new DrizzleCreationSourceRepository(db, clock).freeze(authority(), {
        id: randomUUID(),
        action: 'freeze',
        expectedVersion: 0,
      })
      release()
      const denied = await pending
      expect(denied).toBeInstanceOf(CreationHistoryUnavailableError)
      expect(denied).not.toHaveProperty('cause')
      expect(await db.select().from(creationSourceControls)).toMatchObject([
        { mode: 'frozen', version: 1 },
      ])
    } finally {
      release()
      await pending
      await database.close()
    }
  }, 30000)
  test('pausa não enfileira exclusivo entre writer quota→fonte e SQL fonte→quota', async () => {
    const database = await openAccessRightsDatabase(),
      db = database.connection.db,
      owner = randomUUID(),
      legacy = new DrizzleCreationsRepository(db, 'kids')
    for (const itemId of ['primeiro', 'segundo'])
      await legacy.reserveUpload({
        userId: owner,
        accountId: owner,
        tool: 'pinta',
        itemId,
        name: itemId,
        kind: 'image',
        itemUpdatedAt: clock(),
        now: clock(),
        bytes: 1,
        baseRevision: 0,
        thumb: null,
        limits: { maxItemBytes: 10, maxTotalBytes: 100, maxItemsPerTool: 10 },
      })
    let release = () => {},
      arrive = () => {}
    const blocked = new Promise<void>((resolve) => {
        release = resolve
      }),
      arrived = new Promise<void>((resolve) => {
        arrive = resolve
      }),
      name = `creation_mixed_order_${randomUUID()}`
    const first = failure(() =>
      db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${owner}`},0))`,
        )
        arrive()
        await blocked
        await tx.execute(
          sql`update members.creations set name='writer por quota' where user_id=${owner}::uuid and item_id='segundo'`,
        )
      }),
    )
    let second: Promise<unknown> | undefined,
      freeze: Promise<unknown> | undefined,
      trying: Promise<void> | undefined,
      stopWitness = false
    const witness = async (query: () => Promise<boolean>) => {
      const deadline = Date.now() + 1000
      do {
        if (stopWitness) return
        if (await query()) return
        await new Promise((resolve) => setTimeout(resolve, 5))
      } while (Date.now() < deadline)
      throw new Error('A condição SQL de concorrência não foi observada.')
    }
    try {
      await Promise.race([
        arrived,
        first.then(() => {
          throw new Error('O writer deve segurar quota antes da barreira.')
        }),
      ])
      second = failure(() =>
        db.transaction(async (tx) => {
          await tx.execute(sql`select set_config('application_name',${name},true)`)
          await tx.execute(
            sql`update members.creations set name='writer SQL direto' where user_id=${owner}::uuid and item_id='primeiro'`,
          )
        }),
      )
      await witness(async () => {
        const [state] = await db.execute<{
          waiting: boolean
        }>(sql`select exists(select 1 from pg_stat_activity a join pg_locks l on l.pid=a.pid
          where a.datname=current_database() and a.application_name=${name} and l.locktype='advisory' and not l.granted) as waiting`)
        return state?.waiting === true
      })
      const started = Date.now(),
        live = () => new Date(base + Date.now() - started),
        proof = authority()
      freeze = failure(() =>
        new DrizzleCreationSourceRepository(db, live).freeze(proof, {
          id: randomUUID(),
          action: 'freeze',
          expectedVersion: 0,
        }),
      )
      trying = witness(async () => {
        const [state] = await db.execute<{
          trying: boolean
        }>(sql`select exists(select 1 from pg_stat_activity where datname=current_database()
          and pid<>pg_backend_pid() and query like 'select pg_try_advisory_xact_lock%') as trying`)
        return state?.trying === true
      })
      await Promise.race([
        trying,
        freeze.then((result) => {
          throw new Error(
            `A pausa encerrou antes de observar a tentativa: ${result instanceof Error ? result.name : 'success'}`,
          )
        }),
      ])
      release()
      expect(await first).toBeNull()
      expect(await second).toBeNull()
      expect(await freeze).toBeNull()
      expect(await db.select().from(creationSourceControls)).toMatchObject([
        { mode: 'frozen', version: 1 },
      ])
    } finally {
      stopWitness = true
      release()
      await first
      await second
      await freeze
      await trying?.catch(() => undefined)
      await database.close()
    }
  }, 30000)
  test('classificação explícita adultoKids não adota perfil igual, exige pausa e ACK não restaura destino', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        shared = randomUUID(),
        actorId = randomUUID(),
        facts: HistoryIdentityRecord = {
          id: shared,
          account: {
            id: shared,
            createdAt: '2026-12-01T00:00:00.000001Z',
            status: 'active',
            version: 1,
            removalMarked: false,
          },
          profile: {
            id: shared,
            recordCreatorAccountId: shared,
            createdAt: '2026-12-01T00:00:00.000002Z',
            status: 'active',
            detailsVersion: 1,
          },
          creation: null,
        },
        input = authority(actorId, randomUUID(), base, base, [facts]),
        plans = new DrizzleCreationHistoryPlanRepository(db, clock),
        classifier = new DrizzleCreationHistoryClassificationRepository(db, clock),
        preview = new DrizzleCreationHistoryPreviewReader(db, clock),
        source = new DrizzleCreationSourceRepository(db, clock),
        legacy = new DrizzleCreationsRepository(db, 'kids')
      expect(
        await legacy.reserveUpload({
          userId: shared,
          accountId: shared,
          tool: 'lesson-molda',
          itemId: 'historiaKids',
          name: 'Histórico privado',
          kind: 'model',
          itemUpdatedAt: clock(),
          now: clock(),
          bytes: 1,
          baseRevision: 0,
          thumb: null,
          limits: { maxItemBytes: 10, maxTotalBytes: 100, maxItemsPerTool: 10 },
        }),
      ).toMatchObject({ ok: true })
      const plan = await plans.capture(input, { id: randomUUID(), after: null, limit: 10 }),
        item = plan.plan.items[0]
      if (!item) throw new Error('A prova precisa da chave física histórica.')
      const command = {
        id: randomUUID(),
        planId: plan.plan.id,
        key: item.key,
        expectedSourceHash: item.sourceHash,
        expectedIdentityHash: sha256Hex(canonicalHistoryIdentityRecords([facts])),
        expectedHeadId: null,
        decision: {
          kind: 'assign' as const,
          subject: { kind: 'adult_account' as const, accountId: shared },
          review: {
            kind: 'operator_attestation' as const,
            reference: 'fixture de revisão explícita por chave real',
            sha256: 'b'.repeat(64),
          },
        },
      }
      expect(await preview.read(input, plan.plan.id)).toMatchObject({
        items: [{ currentState: 'unchanged', head: null, identityFacts: { id: shared } }],
      })
      expect(await failure(() => classifier.classify(input, command))).toBeInstanceOf(
        CreationHistoryConflictError,
      )
      expect(await db.select().from(creationHistoryDecisions)).toHaveLength(0)
      await source.freeze(input, { id: randomUUID(), action: 'freeze', expectedVersion: 0 })
      const attempts = await Promise.all([
        classifier.classify(input, command),
        classifier.classify(input, command),
      ])
      expect(attempts.map((attempt) => attempt.state).sort()).toEqual(['recorded', 'replayed'])
      const accepted = attempts.find((attempt) => attempt.state === 'recorded')
      if (!accepted) throw new Error('Uma única decisão precisa ter sido gravada.')
      expect(accepted).toMatchObject({
        state: 'recorded',
        decision: {
          subject: { kind: 'adult_account', accountId: shared },
          recoveryState: 'not_verified',
        },
      })
      expect(await db.select().from(creationSubjectBindings)).toMatchObject([
        {
          physicalAudience: 'kids',
          subjectKind: 'adult_account',
          creatorAccountSnapshotId: shared,
        },
      ])
      expect(await db.select().from(learningCreations)).toEqual([])
      const inspected = await preview.read(input, plan.plan.id)
      expect(inspected.items[0]?.head?.id).toBe(command.id)
      expect(JSON.stringify(inspected)).not.toContain(input.expectedRequest.actor.sessionId)
      expect(JSON.stringify(inspected)).not.toContain('Histórico privado')
      const missing = authority(actorId, randomUUID(), base, base, [
        { id: shared, account: null, profile: null, creation: null },
      ])
      expect(await classifier.classify(missing, command)).toEqual({
        ...accepted,
        state: 'replayed',
      })
      const other = {
        ...command,
        id: randomUUID(),
        expectedHeadId: command.id,
        decision: {
          ...command.decision,
          subject: {
            kind: 'learner_profile' as const,
            profileId: shared,
            creatorAccountSnapshotId: shared,
          },
        },
      }
      expect(await failure(() => classifier.classify(input, other))).toBeInstanceOf(
        CreationHistoryConflictError,
      )
      expect(await db.select().from(creationHistoryDecisions)).toHaveLength(1)
      expect(await db.select().from(creationHistoryHeads)).toMatchObject([
        { decisionId: command.id },
      ])
    } finally {
      await database.close()
    }
  }, 30000)
})
