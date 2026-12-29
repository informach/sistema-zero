import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { ConversationSourceConflictError } from '../../src/domain/conversations/conversation-source-control'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import { DrizzleConversationHistoryBackupRetention } from '../../src/infrastructure/persistence/drizzle/conversation-history-backup-retention.repository'
import { DrizzleConversationHistoryReconciliationReader } from '../../src/infrastructure/persistence/drizzle/conversation-history-reconciliation.reader'
import { DrizzleConversationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/conversation-source-activation.repository'
import {
  conversationHistoryBackups,
  conversationHistoryClassificationHeads,
  conversationHistoryClassifications,
  conversationHistoryImports,
  conversationHistoryPlans,
  conversationSourceControls,
  conversationSourceOperations,
  learningConversationMessages,
  learningConversations,
  teacherThreads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { importedConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('P1-02: ativação durável da fonte de conversas', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const base = Date.parse('2027-01-10T15:00:00.000Z')
  let now = base
  const clock = () => new Date(now)
  const repo = () =>
    new DrizzleConversationSourceActivationRepository(database.connection.db, clock)
  async function failure(operation: Promise<unknown>) {
    return operation.then(
      () => null,
      (error: unknown) => error,
    )
  }
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  beforeEach(async () => {
    const { db } = database.connection
    // Reset only this suite's GUID database, never a runtime recovery/namespace inference.
    await db
      .update(conversationSourceControls)
      .set({ mode: 'legacy', version: 0, operationId: null })
    await db.delete(conversationHistoryImports)
    await db.delete(learningConversations)
    await db.delete(conversationHistoryBackups)
    await db.delete(conversationHistoryClassificationHeads)
    await db.delete(conversationHistoryClassifications)
    await db.delete(conversationHistoryPlans)
    await db.delete(teacherThreads)
    await db.delete(conversationSourceOperations)
    now = base
  })

  test('manifesto completo muda uma vez para canonical; replay mantém recibo sem revalidar payload histórico', async () => {
    const fixture = await importedConversationSourceFixture(database.connection.db, clock, 2)
    const result = await repo().activate(fixture.proof, fixture.activate)
    expect(result).toMatchObject({
      operationId: fixture.activate.id,
      state: 'recorded',
      source: { mode: 'canonical', version: 2 },
    })
    expect(result.manifestHash).toMatch(/^[a-f0-9]{64}$/)
    now = base + 86_400_001
    await new DrizzleConversationHistoryBackupRetention(database.connection.db, clock).expire(100)
    const currentProof = {
      ...fixture.proof,
      request: {
        ...fixture.proof.request,
        actor: { ...fixture.proof.request.actor, sessionId: randomUUID() },
      },
      checkedAt: clock().toISOString(),
      validUntil: new Date(now + 2000).toISOString(),
    }
    const replay = await repo().activate(currentProof, fixture.activate)
    expect(replay).toEqual({ ...result, state: 'replayed' })
    expect(await database.connection.db.select().from(conversationSourceOperations)).toHaveLength(2)
    expect(
      await failure(
        repo().activate(currentProof, {
          ...fixture.activate,
          reason: 'Outro conteúdo para uma operação já confirmada.',
        }),
      ),
    ).toBeInstanceOf(ConversationSourceConflictError)
  })

  test('coorte parcial, ordem trocada ou hash diferente não ativam por mera contagem', async () => {
    const fixture = await importedConversationSourceFixture(database.connection.db, clock, 2)
    const first = fixture.activate.plans[0]
    if (!first) throw new Error('Primeira coorte ausente.')
    const invalid = [
      { ...fixture.activate, plans: [first] },
      { ...fixture.activate, plans: [...fixture.activate.plans].reverse() },
      {
        ...fixture.activate,
        plans: [{ ...first, expectedPlanHash: '0'.repeat(64) }, ...fixture.activate.plans.slice(1)],
      },
    ]
    for (const command of invalid)
      expect(await failure(repo().activate(fixture.proof, command))).toBeTruthy()
    expect(await database.connection.db.select().from(conversationSourceControls)).toMatchObject([
      { mode: 'frozen', version: 1 },
    ])
    expect(await database.connection.db.select().from(conversationSourceOperations)).toHaveLength(1)
  })

  test('perda da cabeça após importar bloqueia ativação mesmo com cópia e recibo preservados', async () => {
    const fixture = await importedConversationSourceFixture(database.connection.db, clock)
    const item = fixture.captured[0]
    if (!item) throw new Error('Conversa da fixture ausente.')
    // Simula falha de integridade; o workflow normal já proíbe reclassificar algo importado.
    await database.connection.db
      .delete(conversationHistoryClassificationHeads)
      .where(eq(conversationHistoryClassificationHeads.conversationId, item.candidate.id))
    expect(await failure(repo().activate(fixture.proof, fixture.activate))).toBeInstanceOf(
      ConversationSourceConflictError,
    )
    expect(await database.connection.db.select().from(conversationSourceControls)).toMatchObject([
      { mode: 'frozen', version: 1 },
    ])
  })

  test('destino adulterado bloqueia ativação mesmo quando o número de mensagens continua igual', async () => {
    const fixture = await importedConversationSourceFixture(database.connection.db, clock)
    const item = fixture.captured[0]
    if (!item) throw new Error('Conversa da fixture ausente.')
    await database.connection.db
      .update(learningConversationMessages)
      .set({ body: 'Conteúdo divergente mantendo a contagem.' })
      .where(eq(learningConversationMessages.conversationId, item.candidate.id))
    expect(await failure(repo().activate(fixture.proof, fixture.activate))).toBeInstanceOf(
      ConversationSourceConflictError,
    )
  })

  test('captura conjunta conserva a ordem e detecta uma alteração no meio do lote', async () => {
    const db = database.connection.db
    const fixture = await importedConversationSourceFixture(db, clock, 5, 5)
    const [plan] = fixture.activate.plans
    if (!plan || fixture.activate.plans.length !== 1)
      throw new Error('Esperava uma captura conjunta.')
    const reader = new DrizzleConversationHistoryReconciliationReader(db, clock)
    const read = () => reader.read(fixture.proof, { ...plan, expectedFreezeVersion: 1 })
    const report = await read()
    expect(report.wholeSourceMatches).toBe(true)
    expect(report.items.map((item) => item.conversationId)).toEqual(
      fixture.captured.map((item) => item.candidate.id),
    )
    const middle = fixture.captured[2]
    if (!middle) throw new Error('Conversa ausente.')
    await db
      .update(learningConversationMessages)
      .set({ body: 'Mudança no meio da captura.' })
      .where(eq(learningConversationMessages.conversationId, middle.candidate.id))
    const changed = await read()
    expect(changed.wholeSourceMatches).toBe(false)
    expect(
      changed.items.filter((item) => item.issues.length).map((item) => item.conversationId),
    ).toEqual([middle.candidate.id])
    expect(await failure(repo().activate(fixture.proof, fixture.activate))).toBeInstanceOf(
      ConversationSourceConflictError,
    )
  })

  test('relatório readonly correspondente continua sem ser autorização de ativar', async () => {
    const fixture = await importedConversationSourceFixture(database.connection.db, clock)
    const plan = fixture.activate.plans[0]
    if (!plan) throw new Error('Coorte ausente.')
    const report = await new DrizzleConversationHistoryReconciliationReader(
      database.connection.db,
      clock,
    ).read(fixture.proof, { ...plan, expectedFreezeVersion: 1 })
    expect(report.wholeSourceMatches).toBe(true)
    expect(report.activationAllowed).toBe(false)
    expect(await database.connection.db.select().from(conversationSourceControls)).toMatchObject([
      { mode: 'frozen', version: 1 },
    ])
  })

  test('autoridade que expira esperando a fonte não muda estado nem grava recibo de ativação', async () => {
    const fixture = await importedConversationSourceFixture(database.connection.db, clock)
    const held = Promise.withResolvers<number>(),
      release = Promise.withResolvers<void>()
    const { sql, db } = database.connection
    const holder = sql.begin(async (tx) => {
      const [session] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
      if (!session) throw new Error('Sessão da barreira ausente.')
      await tx`select pg_advisory_xact_lock(hashtextextended('conversation-source:teacher-conversations-v1',0))`
      held.resolve(session.pid)
      await release.promise
    })
    const blocker = await held.promise
    const pending = repo().activate(fixture.proof, fixture.activate)
    const observed = pending.then(
      () => {},
      () => {},
    )
    try {
      let blocked = false
      const deadline = performance.now() + 1500
      while (performance.now() < deadline) {
        const [row] = await sql<
          { blocked: boolean }[]
        >`select exists(select 1 from pg_stat_activity where datname=current_database() and ${blocker}=any(pg_blocking_pids(pid))) as blocked`
        if (row?.blocked) {
          blocked = true
          break
        }
        await new Promise<void>((resolve) => setImmediate(resolve))
      }
      expect(blocked).toBe(true)
      now = base + 2001
      release.resolve()
      await holder
      expect(await failure(pending)).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      expect(await db.select().from(conversationSourceControls)).toMatchObject([
        { mode: 'frozen', version: 1 },
      ])
      expect(await db.select().from(conversationSourceOperations)).toHaveLength(1)
    } finally {
      release.resolve()
      await Promise.allSettled([holder, observed])
    }
  }, 10_000)
})
