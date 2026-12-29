import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type AdultRemovalPeerRequest,
  qualifyAdultRemovalPeerDestination,
} from '@sistemazero/core/account-removal/peer'
import { DomainError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { LearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import { DrizzleConversationHistoryCaseReader } from '../../src/infrastructure/persistence/drizzle/conversation-history-case.reader'
import { DrizzleConversationHistoryReconciliationReader } from '../../src/infrastructure/persistence/drizzle/conversation-history-reconciliation.reader'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLearningConversationRepository } from '../../src/infrastructure/persistence/drizzle/learning-conversation.repository'
import {
  adultNamespacePurgeArtifacts,
  adultRemovalPeerReceipts,
  certificatesIssued,
  conversationAdultPurgeIntents,
  conversationAdultPurgeRoots,
  conversationHistoryBackups,
  conversationHistoryClassifications,
  conversationHistoryImports,
  conversationHistoryPlans,
  courses,
  learningConversationMessages,
  learningConversations,
  learningCourseRatings,
  teacherBroadcastRecipients,
  teacherBroadcasts,
  teacherMessages,
  teacherThreadStaffReads,
  teacherThreads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleTeacherBroadcastRepository } from '../../src/infrastructure/persistence/drizzle/teacher-broadcast.repository'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { importedAdultAndEqualChildFixture } from '../support/conversation-erasure-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

function currentPurpose(command: AdultRemovalPeerRequest, time: () => number) {
  const start = time()
  return {
    request: {
      purpose: 'adult_removal_purpose_v2' as const,
      operationId: command.operationId,
      target: command.target,
    },
    purposeHash: command.expectedPurposeHash,
    checkedAt: new Date(start).toISOString(),
    validUntil: new Date(start + 2000).toISOString(),
    assertCurrent: () => {
      const now = time()
      if (now < start || now >= start + 2000) throw new Error('Original purpose expired')
      return now
    },
  }
}
/** Real SQL, migrations and reviewed import. Auth purpose/subject are labelled protocol fixtures. */
describe.skipIf(!accessRightsDatabaseUrl)(
  'P1-02 V3: remoção adulta de conversas qualificadas',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
      timezoneConnection: DbConnection | undefined
    beforeEach(async () => {
      database = await openAccessRightsDatabase()
    }, 60_000)
    afterEach(async () => {
      await timezoneConnection?.close()
      timezoneConnection = undefined
      await database?.close()
    })
    const failure = (work: Promise<unknown>) =>
      work.then(
        () => null,
        (error: unknown) => error,
      )
    test('raiz adulta é removida; filha de UUID igual, captura mista e ACK histórico permanecem coerentes', async () => {
      timezoneConnection = createDbConnection(database.url, { max: 1 })
      await timezoneConnection.sql`set time zone 'America/Sao_Paulo'`
      const db = timezoneConnection.db
      let time = Date.now()
      const clock = () => new Date(time),
        f = await importedAdultAndEqualChildFixture(db, clock),
        operationId = randomUUID(),
        command = {
          purpose: 'adult_removal_peer_v2' as const,
          namespace: 'members' as const,
          operationId,
          target: { kind: 'adult_account' as const, accountId: f.accountId },
          expectedPurposeHash: 'a'.repeat(64),
        },
        repository = new DrizzleAdultRemovalPeerRepository(db, clock),
        purpose = () => {
          const start = time
          return {
            request: {
              purpose: 'adult_removal_purpose_v2' as const,
              operationId,
              target: command.target,
            },
            purposeHash: command.expectedPurposeHash,
            checkedAt: new Date(start).toISOString(),
            validUntil: new Date(start + 2000).toISOString(),
            assertCurrent: () => {
              if (time < start || time >= start + 2000) throw new Error('Purpose expired')
              return time
            },
          }
        }
      const courseId = randomUUID()
      await db.insert(courses).values({
        id: courseId,
        slug: courseId,
        title: 'Curso preservado',
        audience: 'adult',
        status: 'published',
        createdAt: clock(),
        updatedAt: clock(),
      })
      for (const subjectKind of ['adult_account', 'learner_profile'] as const) {
        await db.insert(learningCourseRatings).values({
          id: randomUUID(),
          subjectKind,
          subjectId: f.accountId,
          creatorAccountSnapshotId: subjectKind === 'adult_account' ? f.accountId : f.creator,
          courseId,
          ratingHalf: 10,
          createdAt: clock(),
          updatedAt: clock(),
        })
        await db.insert(certificatesIssued).values({
          id: randomUUID(),
          userId: f.accountId,
          accountId: subjectKind === 'adult_account' ? f.accountId : f.creator,
          subjectKind,
          courseId,
          courseRef: 'factual',
          serial: randomUUID(),
          studentName: subjectKind === 'adult_account' ? f.marker : 'Criadora',
          courseTitle: 'Curso preservado',
          completedAt: clock(),
          issuedAt: clock(),
        })
      }
      // Canonical mode rejects every legacy target without its exact transaction/root.
      expect(
        await failure(db.delete(teacherMessages).where(eq(teacherMessages.threadId, f.adultId))),
      ).not.toBeNull()
      expect(
        await failure(
          db.delete(teacherThreadStaffReads).where(eq(teacherThreadStaffReads.threadId, f.childId)),
        ),
      ).not.toBeNull()
      expect(
        await failure(db.delete(teacherThreads).where(eq(teacherThreads.id, f.childId))),
      ).not.toBeNull()
      // Even a real adult purge intent cannot delete the same-UUID child's row.
      await db.execute(
        sql.raw(
          `create function members.qa_cross_subject_delete() returns trigger language plpgsql as $$ begin if OLD.id='${f.adultId}'::uuid then delete from members.teacher_messages where thread_id='${f.childId}'::uuid; end if; return OLD; end $$`,
        ),
      )
      await db.execute(
        sql`create trigger aa_qa_cross_subject_delete before delete on members.teacher_threads for each row execute function members.qa_cross_subject_delete()`,
      )
      time = Date.now()
      expect(await failure(repository.purge(command, purpose()))).not.toBeNull()
      expect(
        await db
          .select()
          .from(adultRemovalPeerReceipts)
          .where(eq(adultRemovalPeerReceipts.operationId, operationId)),
      ).toHaveLength(0)
      expect(await db.select().from(conversationAdultPurgeRoots)).toHaveLength(0)
      expect(await db.select().from(teacherThreads)).toHaveLength(2)
      expect(await db.select().from(learningConversations)).toHaveLength(2)
      // The transaction-bound DELETE exception never permits a legacy UPDATE or TRUNCATE.
      for (const mutation of [
        `update members.teacher_messages set body='Forbidden change' where thread_id='${f.childId}'::uuid`,
        'truncate members.teacher_messages',
      ]) {
        await db.execute(
          sql.raw(
            `create or replace function members.qa_cross_subject_delete() returns trigger language plpgsql as $$ begin if OLD.id='${f.adultId}'::uuid then ${mutation}; end if; return OLD; end $$`,
          ),
        )
        time = Date.now()
        expect(await failure(repository.purge(command, purpose()))).not.toBeNull()
        expect(await db.select().from(conversationAdultPurgeRoots)).toHaveLength(0)
        expect(
          await db.select().from(teacherMessages).where(eq(teacherMessages.threadId, f.childId)),
        ).toHaveLength(1)
      }
      await db.execute(sql`drop trigger aa_qa_cross_subject_delete on members.teacher_threads`)
      await db.execute(sql`drop function members.qa_cross_subject_delete()`)
      time = Date.now()
      const receipt = await repository.purge(command, purpose())
      expect(receipt.policy).toBe('members-adult-namespace-v11')
      expect(receipt.privateCleanup).toMatchObject({
        state: 'confirmed',
        operationId: receipt.operationId,
        accountId: receipt.target.accountId,
        objectCount: 0,
      })
      expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
      expect(
        await db.select().from(teacherThreads).where(eq(teacherThreads.id, f.adultId)),
      ).toHaveLength(0)
      expect(
        await db
          .select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.adultId)),
      ).toHaveLength(0)
      expect(
        await db.select().from(teacherThreads).where(eq(teacherThreads.id, f.childId)),
      ).toHaveLength(1)
      expect(
        await db
          .select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.childId)),
      ).toHaveLength(1)
      expect(
        await db
          .select()
          .from(learningCourseRatings)
          .where(
            and(
              eq(learningCourseRatings.subjectId, f.accountId),
              eq(learningCourseRatings.subjectKind, 'adult_account'),
            ),
          ),
      ).toHaveLength(0)
      expect(
        await db
          .select()
          .from(learningCourseRatings)
          .where(
            and(
              eq(learningCourseRatings.subjectId, f.accountId),
              eq(learningCourseRatings.subjectKind, 'learner_profile'),
            ),
          ),
      ).toHaveLength(1)
      expect(
        await db
          .select()
          .from(certificatesIssued)
          .where(eq(certificatesIssued.subjectKind, 'adult_account')),
      ).toHaveLength(0)
      expect(
        await db
          .select()
          .from(certificatesIssued)
          .where(eq(certificatesIssued.subjectKind, 'learner_profile')),
      ).toHaveLength(1)
      const [root] = await db.select().from(conversationAdultPurgeRoots)
      expect(root?.record.namespace).toBe('adult_account')
      expect(JSON.stringify(root)).not.toContain(f.marker)
      expect(JSON.stringify(root)).not.toContain('sessionId')
      const [image] = await db
          .select()
          .from(conversationHistoryBackups)
          .where(eq(conversationHistoryBackups.id, f.adult.backup.id)),
        [decision] = await db
          .select()
          .from(conversationHistoryClassifications)
          .where(eq(conversationHistoryClassifications.id, f.adult.classification.id)),
        [imported] = await db
          .select()
          .from(conversationHistoryImports)
          .where(eq(conversationHistoryImports.id, f.adult.importCommand.id)),
        [plan] = await db
          .select()
          .from(conversationHistoryPlans)
          .where(eq(conversationHistoryPlans.id, f.plan.id))
      expect(image?.payload).toBeNull()
      expect(image?.purgeReason).toBe('erasure')
      expect(
        JSON.stringify([image?.command, decision?.reason, imported?.command, plan?.command]),
      ).not.toContain(f.marker)
      expect(plan?.sourceHash).toBe(f.plan.sourceHash)
      f.markAccountRemoved()
      expect((await f.importRepo.import(f.inspection(), f.adult.importCommand)).state).toBe(
        'replayed',
      )
      expect((await f.backupRepo.create(f.inspection(), f.adult.backup)).availability).toBe(
        'purged',
      )
      expect(
        (await f.classificationRepo.classify(f.inspection(), f.adult.classification)).state,
      ).toBe('replayed')
      const report = await new DrizzleConversationHistoryReconciliationReader(db, clock).read(
        f.proof(),
        { planId: f.plan.id, expectedPlanHash: f.plan.sourceHash, expectedFreezeVersion: 1 },
      )
      expect(report.items.find((item) => item.conversationId === f.adultId)).toMatchObject({
        issues: [],
        erasure: { operationId },
      })
      expect(report.items.find((item) => item.conversationId === f.childId)?.issues).toEqual([])
      expect(report.activationAllowed).toBe(false)
      expect(
        await new DrizzleConversationHistoryCaseReader(db, clock).read(f.inspection(), {
          planId: f.plan.id,
          conversationId: f.adultId,
          subjectId: f.accountId,
          expectedPlanHash: f.plan.sourceHash,
          expectedSourceHash: f.adult.candidate.sourceHash,
          limit: 10,
        }),
      ).toMatchObject({ state: 'erased', erasure: { operationId } })
      expect((await repository.purge(command, purpose())).receiptHash).toBe(receipt.receiptHash)
      expect(await db.select().from(conversationAdultPurgeIntents)).toHaveLength(1)
      // An intent committed in another transaction is never a permanent deletion permission.
      expect(
        await failure(db.delete(teacherThreads).where(eq(teacherThreads.id, f.childId))),
      ).not.toBeNull()
      const sid = randomUUID(),
        context = LearningStorageContextSchema.parse({
          kind: 'learner_profile',
          scope: {
            state: 'resolved',
            actor: { userId: f.authorizer, profileId: f.accountId, sessionId: sid },
            verifiedActor: {
              kind: 'learner',
              actorId: f.authorizer,
              sessionId: sid,
              effectiveProfileId: f.accountId,
              familyId: randomUUID(),
              supportCaseId: null,
              authorizationVersion: 1,
            },
            identity: {
              kind: 'learner_profile',
              profileId: f.accountId,
              creatorAccountSnapshotId: f.creator,
            },
            authorizationVersion: 1,
            checkedAt: clock().toISOString(),
            validUntil: new Date(time + 2000).toISOString(),
          },
        }),
        native = new DrizzleLearningConversationRepository(db, clock)
      await native.post(
        context,
        { audience: 'kids', scopeKey: 'profile' },
        {
          id: randomUUID(),
          target: { kind: 'conversation', conversationId: f.childId },
          body: 'Continuo com o responsável B.',
          spoken: false,
          authorName: null,
          helpContext: null,
        },
        { courseId: null, lessonId: null, title: 'Conversa infantil preservada' },
      )
      expect(
        (await native.read(context, { audience: 'kids', scopeKey: 'profile' }, f.childId)).messages,
      ).toHaveLength(2)
      expect(
        await db
          .select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.conversationId, f.adultId)),
      ).toHaveLength(0)
    })

    test('duas remoções esperam a captura compartilhada e redigem uma vez sem perder a prova alheia', async () => {
      const db = database.connection.db,
        connection = database.connection.sql,
        additionalAdultId = randomUUID()
      let time = Date.now()
      const clock = () => new Date(time),
        f = await importedAdultAndEqualChildFixture(db, clock, additionalAdultId),
        ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        holding = connection.begin(async (tx) => {
          await tx`select id from members.conversation_history_plans where id=${f.plan.id}::uuid for update`
          ready.resolve()
          await release.promise
        })
      await ready.promise
      time = Date.now()
      const commands = [f.accountId, additionalAdultId].map((accountId) => ({
          purpose: 'adult_removal_peer_v2' as const,
          namespace: 'members' as const,
          operationId: randomUUID(),
          target: { kind: 'adult_account' as const, accountId },
          expectedPurposeHash: 'a'.repeat(64),
        })),
        repo = new DrizzleAdultRemovalPeerRepository(db, clock),
        observed = Promise.all(
          commands.map((command) =>
            repo
              .purge(
                command,
                currentPurpose(command, () => time),
              )
              .then(
                (receipt) => ({ ok: true as const, receipt }),
                (error) => ({ ok: false as const, error }),
              ),
          ),
        )
      try {
        let blocked = 0
        const until = performance.now() + 700
        while (performance.now() < until) {
          const [row] = await connection<
            { n: number }[]
          >`select count(*)::int as n from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and pid<>pg_backend_pid()`
          blocked = row?.n ?? 0
          if (blocked >= 2) break
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(blocked).toBeGreaterThanOrEqual(2)
        release.resolve()
        await holding
        const result = await observed
        expect(
          result.map((item) =>
            item.ok
              ? 'ok'
              : item.error instanceof DomainError
                ? item.error.code
                : 'unexpected_error',
          ),
        ).toEqual(['ok', 'ok'])
        for (const item of result) if (!item.ok) throw item.error
        const roots = await db.select().from(conversationAdultPurgeRoots)
        expect(roots).toHaveLength(2)
        expect(
          roots.flatMap((root) => root.record.redactions).filter((proof) => proof.kind === 'plan'),
        ).toHaveLength(1)
        expect(await db.select().from(teacherThreads)).toHaveLength(1)
        expect(await db.select().from(learningConversations)).toHaveLength(1)
        expect((await db.select().from(learningConversations))[0]?.subjectKind).toBe(
          'learner_profile',
        )
      } finally {
        release.resolve()
        await holding
        await observed
      }
    })

    test('prazo original vence no recibo depois da redação e dos DELETEs: nenhuma prova ou conteúdo parcial fica', async () => {
      const db = database.connection.db,
        connection = database.connection.sql
      let time = Date.now()
      const clock = () => new Date(time),
        f = await importedAdultAndEqualChildFixture(db, clock),
        operationId = randomUUID(),
        key = `qa-v3-final:${operationId}`,
        ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        command = {
          purpose: 'adult_removal_peer_v2' as const,
          namespace: 'members' as const,
          operationId,
          target: { kind: 'adult_account' as const, accountId: f.accountId },
          expectedPurposeHash: 'a'.repeat(64),
        }
      await db.execute(
        sql.raw(
          `create function members.qa_v3_final_barrier() returns trigger language plpgsql as $$ begin if NEW.operation_id='${operationId}'::uuid then perform pg_advisory_xact_lock(hashtextextended('${key}',0)); end if; return NEW; end $$`,
        ),
      )
      await db.execute(
        sql`create trigger qa_v3_final_barrier before insert on members.adult_removal_peer_receipts for each row execute function members.qa_v3_final_barrier()`,
      )
      const holding = connection.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
        ready.resolve()
        await release.promise
      })
      await ready.promise
      time = Date.now()
      const start = time,
        observed = failure(
          new DrizzleAdultRemovalPeerRepository(db, clock).purge(
            command,
            currentPurpose(command, () => time),
          ),
        )
      try {
        let blocked = false
        // Folga para a purga chegar ao recibo (desde a política v6 ela também apaga as criações).
        const until = performance.now() + 5000
        while (performance.now() < until) {
          const [row] = await connection<
            { n: number }[]
          >`select count(*)::int as n from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and pid<>pg_backend_pid()`
          if (row?.n) {
            blocked = true
            break
          }
          await new Promise<void>((resolve) => setImmediate(resolve))
        }
        expect(blocked).toBe(true)
        time = start + 2000
        release.resolve()
        await holding
        expect(await observed).not.toBeNull()
        expect(await db.select().from(conversationAdultPurgeRoots)).toHaveLength(0)
        expect(await db.select().from(conversationAdultPurgeIntents)).toHaveLength(0)
        expect(await db.select().from(adultRemovalPeerReceipts)).toHaveLength(0)
        expect(await db.select().from(teacherThreads)).toHaveLength(2)
        expect(await db.select().from(learningConversations)).toHaveLength(2)
        const [image] = await db
            .select()
            .from(conversationHistoryBackups)
            .where(eq(conversationHistoryBackups.id, f.adult.backup.id)),
          [plan] = await db
            .select()
            .from(conversationHistoryPlans)
            .where(eq(conversationHistoryPlans.id, f.plan.id))
        expect(image?.payload).not.toBeNull()
        expect(JSON.stringify(plan?.command)).toContain(f.marker)
      } finally {
        release.resolve()
        await holding
        await observed
        await db.execute(
          sql`drop trigger qa_v3_final_barrier on members.adult_removal_peer_receipts`,
        )
        await db.execute(sql`drop function members.qa_v3_final_barrier()`)
      }
    })

    for (const first of ['writer', 'purge'] as const)
      test(`escritor nativo e purga serializam a mesma conta: ${first} primeiro`, async () => {
        const db = database.connection.db,
          connection = database.connection.sql
        let time = Date.now()
        const clock = () => new Date(time),
          f = await importedAdultAndEqualChildFixture(db, clock),
          operationId = randomUUID(),
          writerId = randomUUID(),
          key = `qa-v3-order:${operationId}`,
          ready = Promise.withResolvers<void>(),
          release = Promise.withResolvers<void>(),
          command = {
            purpose: 'adult_removal_peer_v2' as const,
            namespace: 'members' as const,
            operationId,
            target: { kind: 'adult_account' as const, accountId: f.accountId },
            expectedPurposeHash: 'a'.repeat(64),
          },
          table =
            first === 'writer' ? 'learning_conversation_messages' : 'adult_removal_peer_receipts',
          column = first === 'writer' ? 'id' : 'operation_id',
          probe = first === 'writer' ? writerId : operationId
        await db.execute(
          sql.raw(
            `create function members.qa_v3_order_barrier() returns trigger language plpgsql as $$ begin if NEW.${column}='${probe}'::uuid then perform pg_advisory_xact_lock(hashtextextended('${key}',0)); end if; return NEW; end $$`,
          ),
        )
        await db.execute(
          sql.raw(
            `create trigger qa_v3_order_barrier before insert on members.${table} for each row execute function members.qa_v3_order_barrier()`,
          ),
        )
        const holding = connection.begin(async (tx) => {
          await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
          ready.resolve()
          await release.promise
        })
        await ready.promise
        time = Date.now()
        const native = new DrizzleLearningConversationRepository(db, clock),
          repo = new DrizzleAdultRemovalPeerRepository(db, clock),
          writer = () =>
            native.post(
              {
                kind: 'adult_account',
                accountId: f.accountId,
                executionWindow: {
                  checkedAt: clock().toISOString(),
                  validUntil: new Date(time + 2000).toISOString(),
                },
              },
              { audience: 'adult', scopeKey: 'profile' },
              {
                id: writerId,
                target: { kind: 'conversation', conversationId: f.adultId },
                body: 'Mensagem adulta em voo antes do corte.',
                spoken: false,
                authorName: null,
                helpContext: null,
              },
              { courseId: null, lessonId: null, title: null },
            ),
          purge = () =>
            repo.purge(
              command,
              currentPurpose(command, () => time),
            ),
          settle = <T>(work: Promise<T>) =>
            work.then(
              (value) => ({ ok: true as const, value }),
              (error) => ({ ok: false as const, error }),
            ),
          primary = first === 'writer' ? settle(writer()) : settle(purge())
        const waitFor = async (expected: number) => {
          const until = performance.now() + 700
          while (performance.now() < until) {
            const [row] = await connection<
              { n: number }[]
            >`select count(*)::int as n from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and pid<>pg_backend_pid()`
            if ((row?.n ?? 0) >= expected) return
            await new Promise<void>((resolve) => setImmediate(resolve))
          }
          throw new Error(`Não observados ${expected} escritores bloqueados`)
        }
        let secondary: ReturnType<typeof settle> | undefined
        try {
          await waitFor(1)
          secondary = first === 'writer' ? settle(purge()) : settle(writer())
          await waitFor(2)
          release.resolve()
          await holding
          const primaryResult = await primary,
            secondaryResult = await secondary
          expect(primaryResult.ok).toBe(true)
          expect(secondaryResult.ok).toBe(first === 'writer')
          if (first === 'purge' && !secondaryResult.ok)
            expect(secondaryResult.error).toBeInstanceOf(ForbiddenError)
          const [root] = await db
            .select()
            .from(conversationAdultPurgeRoots)
            .where(eq(conversationAdultPurgeRoots.conversationId, f.adultId))
          expect(root?.record.deleted.nativeMessages).toBe(first === 'writer' ? 2 : 1)
          expect(await db.select().from(learningConversations)).toHaveLength(1)
          expect((await db.select().from(learningConversations))[0]?.subjectKind).toBe(
            'learner_profile',
          )
          expect(await db.select().from(adultRemovalPeerReceipts)).toHaveLength(1)
        } finally {
          release.resolve()
          await holding
          await primary
          await secondary
          await db.execute(sql.raw(`drop trigger qa_v3_order_barrier on members.${table}`))
          await db.execute(sql`drop function members.qa_v3_order_barrier()`)
        }
      })

    test('contatos legados são redigidos em artefato bound à TX; autor UUID ambíguo fica em revisão', async () => {
      const db = database.connection.db
      let time = Date.now()
      const clock = () => new Date(time),
        accountId = randomUUID(),
        broadcastId = randomUUID(),
        name = 'Nome infantil preservado',
        body = 'Texto legado cuja autoria exige revisão.',
        legacy = new DrizzleTeacherBroadcastRepository(db)
      await legacy.create(
        {
          id: broadcastId,
          authorId: accountId,
          authorName: 'Autor legado sem namespace',
          audience: { kind: 'kids' },
          title: 'Cabeçalho preservado',
          body,
          createdAt: clock(),
        },
        [
          {
            profileId: accountId,
            accountId,
            name,
            accountName: 'Contato adulto privado',
            accountEmail: 'privado@example.test',
          },
        ],
      )
      await activateEmptyConversationSourceFixture(db, clock)
      time = Date.now()
      const command = {
          purpose: 'adult_removal_peer_v2' as const,
          namespace: 'members' as const,
          operationId: randomUUID(),
          target: { kind: 'adult_account' as const, accountId },
          expectedPurposeHash: 'a'.repeat(64),
        },
        repo = new DrizzleAdultRemovalPeerRepository(db, clock),
        receipt = await repo.purge(
          command,
          currentPurpose(command, () => time),
        )
      const [contact] = await db.select().from(teacherBroadcastRecipients),
        [header] = await db.select().from(teacherBroadcasts),
        [artifact] = await db.select().from(adultNamespacePurgeArtifacts),
        [intent] = await db.select().from(conversationAdultPurgeIntents)
      expect(contact).toMatchObject({
        profileId: accountId,
        accountId,
        name,
        accountName: '',
        accountEmail: '',
        status: 'pending',
      })
      expect(header).toMatchObject({
        id: broadcastId,
        authorId: accountId,
        authorName: 'Autor legado sem namespace',
        body,
      })
      expect(artifact).toMatchObject({
        operationId: command.operationId,
        targetAccountId: accountId,
        artifactId: broadcastId,
        recipientProfileId: accountId,
        transactionId: intent?.transactionId,
        fieldCount: 2,
      })
      expect(artifact?.originalHash).not.toBe(artifact?.redactedHash)
      expect(JSON.stringify(artifact)).not.toContain('privado@example.test')
      expect(receipt.retained.legacy_broadcast_unredacted_contacts).toBe(0)
      expect(receipt.retained.legacy_broadcast_author_unknown).toBe(1)
      expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({
        state: 'review_required',
        reason: 'unresolved_data',
      })
      if (!artifact) throw new Error('Artefato esperado')
      // A new TX receives its real txid by default; the old intent cannot be reused as a grant.
      const { transactionId: _oldTransaction, ...copy } = artifact
      expect(
        await failure(
          db
            .insert(adultNamespacePurgeArtifacts)
            .values({ ...copy, recipientProfileId: randomUUID() }),
        ),
      ).not.toBeNull()
      expect(
        (
          await repo.purge(
            command,
            currentPurpose(command, () => time),
          )
        ).receiptHash,
      ).toBe(receipt.receiptHash)
      expect(await db.select().from(adultNamespacePurgeArtifacts)).toHaveLength(1)
    })
  },
)
