import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ADULT_REMOVAL_RETENTION_POLICIES,
  type AdultRemovalPeerReceipt,
  AdultRemovalPeerRecordSchema,
  canonicalAdultRemovalPeerRecord,
  canonicalAdultRemovalPeerRequest,
  qualifyAdultRemovalPeerDestination,
} from '@sistemazero/core/account-removal/peer'
import {
  AdultRemovalPurposeRequestSchema,
  canonicalAdultRemovalPurpose,
} from '@sistemazero/core/account-removal/purpose'
import { ForbiddenError } from '@sistemazero/core/http'
import { EMPTY_ADULT_JOURNEY_POLICY } from '@sistemazero/core/journey'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { DEFAULT_ADULT_PROFILE_PREFERENCES } from '@sistemazero/core/profiles'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, type SQL, sql } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { AdultRemovalPeerService } from '../../src/application/account-removal/adult-removal-peer.service'
import { createAdultRemovalPurposeHttpGateway } from '../../src/infrastructure/gateways/adult-removal-purpose-http.gateway'
import { DrizzleAdultJourneyRepository } from '../../src/infrastructure/persistence/drizzle/adult-journey.repository'
import { DrizzleAdultProfileRepository } from '../../src/infrastructure/persistence/drizzle/adult-profile.repository'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import {
  adultJourneyGrants,
  adultJourneyPolicy,
  adultJourneyReached,
  adultProfiles,
  adultRemovalPeerReceipts,
  certificatesIssued,
  courseRatings,
  courses,
  entitlements,
  learningLessonSubjects,
  learningPreferences,
  lessonCompletions,
  lessonEvidence,
  lessonSectionProgress,
  lessons,
  modules,
  teacherMessages,
  teacherThreadStaffReads,
  teacherThreads,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/**
 * Prova SQL do par Members da remoção adulta V3 e recibos V2 históricos (P1-02/A6). O propósito passa pelo gateway HTTP
 * real (correlação, hash e janela); o conteúdo do Auth é uma resposta montada aqui. A autoridade
 * real Auth↔Members é provada no probe de aceite (A8), não neste arquivo.
 */
const at = Date.parse('2026-12-01T12:00:00.000Z')
let database: Awaited<ReturnType<typeof openAccessRightsDatabase>> | null = null
const db = () => {
  if (!database) throw new Error('Banco não preparado.')
  return database.connection.db
}

function childWithOtherGuardian(accountId: string): LearningStorageContext {
  const userId = randomUUID(),
    sessionId = randomUUID()
  return {
    kind: 'learner_profile',
    scope: {
      state: 'resolved',
      actor: { userId, profileId: accountId, sessionId },
      verifiedActor: {
        kind: 'learner',
        actorId: userId,
        sessionId,
        effectiveProfileId: accountId,
        familyId: randomUUID(),
        supportCaseId: null,
        authorizationVersion: 1,
      },
      identity: {
        kind: 'learner_profile',
        profileId: accountId,
        creatorAccountSnapshotId: accountId,
      },
      authorizationVersion: 1,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
    },
  }
}

type Outcome<T> = { ok: true; value: T } | { ok: false; error: unknown }
async function outcome<T>(operation: Promise<T>): Promise<Outcome<T>> {
  return operation.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  )
}

async function waitForDatabaseLock(queryPart: string, advisory = false) {
  const deadline = Date.now() + 1500
  while (Date.now() < deadline) {
    const waiting = await db().execute(sql`select pid from pg_stat_activity
      where datname=current_database() and pid<>pg_backend_pid()
      and wait_event_type='Lock' and query like ${`%${queryPart}%`}
      and (${!advisory} or wait_event='advisory')`)
    if (waiting.length) return
    await Bun.sleep(5)
  }
  throw new Error(`Não observado bloqueio SQL: ${queryPart}`)
}

async function currentAdultJourney() {
  const repository = new DrizzleAdultJourneyRepository(db())
  await repository.insertPolicyIfAbsent(EMPTY_ADULT_JOURNEY_POLICY, new Date(at))
  const policy = await repository.getPolicy()
  if (!policy) throw new Error('Política de ensaio não criada.')
  return { repository, version: policy.version }
}

/** Financial facts remain after adult removal and cannot revive pedagogical grants. */
async function seedAdultEntitlement(accountId: string) {
  const id = randomUUID(),
    productId = randomUUID(),
    offerId = randomUUID(),
    now = new Date(at)
  await db()
    .insert(entitlements)
    .values({
      id,
      userId: accountId,
      productId,
      productKind: 'subscription',
      accessType: 'all_courses',
      sourceKind: 'manual',
      sourceId: id,
      idempotencyKey: id,
      snapshot: {
        offerId,
        offerSlug: 'ensaio-jornada',
        productId,
        sku: 'ensaio-jornada',
        name: 'Ensaio isolado',
        kind: 'subscription',
        accessType: 'all_courses',
        courseRef: null,
        fulfillment: null,
        resolvedAt: now.toISOString(),
      },
      grantedAt: now,
      createdAt: now,
      updatedAt: now,
    })
}

function purposeFor(
  operationId: string,
  accountId: string,
  options: { confirmed?: boolean; purposeHash?: string } = {},
) {
  const request = AdultRemovalPurposeRequestSchema.parse({
      purpose: 'adult_removal_purpose_v2',
      operationId,
      target: { kind: 'adult_account', accountId },
    }),
    confirmation =
      options.confirmed === false
        ? null
        : {
            operationId,
            caseId: randomUUID(),
            target: request.target,
            state: 'confirmed' as const,
            purposeHash: options.purposeHash ?? '1'.repeat(64),
            confirmedAt: new Date(at - 1000).toISOString(),
            counts: {
              profiles: 1,
              guardianships: 1,
              financialFamilies: 1,
              memberships: 1,
              adultInstitutionLinks: 0,
            },
            captureHash: '2'.repeat(64),
            scopeHash: '3'.repeat(64),
            fencedAccountVersion: 1,
          }
  return {
    source: 'auth-adult-removal-purpose-v2' as const,
    request,
    confirmation,
    checkedAt: new Date(at).toISOString(),
    validUntil: new Date(at + 2000).toISOString(),
    snapshotHash: sha256Hex(canonicalAdultRemovalPurpose({ request, confirmation })),
  }
}
function service(
  answer: (body: { operationId: string }) => Response,
  clock: () => Date = () => new Date(at + 10),
) {
  return new AdultRemovalPeerService(
    createAdultRemovalPurposeHttpGateway({
      baseUrl: 'http://auth.test',
      internalToken: 'token-de-teste-interno',
      clock,
      fetchImpl: async (_url, init) => answer(JSON.parse(String(init?.body))),
    }),
    new DrizzleAdultRemovalPeerRepository(db(), clock),
    clock,
  )
}
async function seed(kidsCreatorId?: string) {
  const accountId = randomUUID(),
    now = new Date(at - 60_000),
    kidsCourse = randomUUID(),
    adultCourse = randomUUID(),
    kidsLesson = randomUUID(),
    adultLesson = randomUUID()
  for (const [id, audience] of [
    [kidsCourse, 'kids'],
    [adultCourse, 'adult'],
  ] as const)
    await db()
      .insert(courses)
      .values({ id, slug: `c-${id}`, title: 'Curso', audience, createdAt: now, updatedAt: now })
  for (const [lesson, course] of [
    [kidsLesson, kidsCourse],
    [adultLesson, adultCourse],
  ] as const) {
    const moduleId = randomUUID()
    await db()
      .insert(modules)
      .values({ id: moduleId, courseId: course, title: 'M', createdAt: now, updatedAt: now })
    await db()
      .insert(lessons)
      .values({
        id: lesson,
        moduleId,
        courseId: course,
        slug: `l-${lesson}`,
        title: 'Aula',
        createdAt: now,
        updatedAt: now,
      })
  }
  // O perfil-padrão legado tem o MESMO UUID da conta: o que é Kids dele precisa ficar.
  await db()
    .insert(lessonCompletions)
    .values([
      {
        id: randomUUID(),
        userId: accountId,
        subjectKind: 'learner_profile' as const,
        lessonId: kidsLesson,
        courseId: kidsCourse,
        completedAt: now,
      },
      {
        id: randomUUID(),
        userId: accountId,
        subjectKind: 'adult_account' as const,
        lessonId: adultLesson,
        courseId: adultCourse,
        completedAt: now,
      },
    ])
  await db()
    .insert(xpEvents)
    .values([
      {
        id: randomUUID(),
        userId: accountId,
        audience: 'kids',
        sourceType: 'lesson_complete',
        sourceId: kidsLesson,
        amount: 10,
        createdAt: now,
      },
      {
        id: randomUUID(),
        userId: accountId,
        audience: 'adult',
        sourceType: 'lesson_complete',
        sourceId: adultLesson,
        amount: 10,
        createdAt: now,
      },
    ])
  await db()
    .insert(adultProfiles)
    .values({ userId: accountId, displayName: 'Adulto', updatedAt: now })
  await db()
    .insert(learningPreferences)
    .values([
      {
        subjectKind: 'adult_account' as const,
        subjectId: accountId,
        palette: 'blue',
        updatedAt: now,
      },
      {
        subjectKind: 'learner_profile' as const,
        subjectId: accountId,
        palette: 'pink',
        updatedAt: now,
      },
    ])
  await db()
    .insert(learningLessonSubjects)
    .values([
      {
        subjectId: accountId,
        lessonId: kidsLesson,
        subjectKind: 'learner_profile' as const,
        creatorAccountSnapshotId: kidsCreatorId ?? accountId,
        createdAt: now,
      },
      {
        subjectId: accountId,
        lessonId: adultLesson,
        subjectKind: 'adult_account' as const,
        creatorAccountSnapshotId: accountId,
        createdAt: now,
      },
    ])
  return { accountId, kidsLesson, adultLesson, kidsCourse, adultCourse }
}
async function count(table: PgTable, where: SQL | undefined) {
  const rows = await db().select({ one: sql`1` }).from(table).where(where)
  return rows.length
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'par Members da remoção adulta V3 e recibos V2 históricos',
  () => {
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
      await activateEmptyConversationSourceFixture(database.connection.db, () => new Date(at + 10))
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })

    test('apaga só o namespace adulto e preserva a criança de UUID igual; replay devolve o recibo', async () => {
      const s = await seed(),
        operationId = randomUUID(),
        peer = service(({ operationId: op }) => Response.json(purposeFor(op, s.accountId))),
        command = {
          purpose: 'adult_removal_peer_v2' as const,
          namespace: 'members' as const,
          operationId,
          target: { kind: 'adult_account' as const, accountId: s.accountId },
          expectedPurposeHash: '1'.repeat(64),
        },
        receipt = await peer.purge(command)
      expect(receipt.state).toBe('peer_purged')
      expect(receipt.policy).toBe('members-adult-namespace-v7')
      expect(receipt.privateCleanup).toMatchObject({
        state: 'confirmed',
        operationId: receipt.operationId,
        accountId: receipt.target.accountId,
        objectCount: 0,
      })
      expect(receipt.deleted.adult_profiles).toBe(1)
      expect(receipt.deleted.xp_events).toBe(1)
      expect(receipt.deleted.lesson_completions).toBe(1)
      expect(receipt.deleted.learning_preferences).toBe(1)
      expect(receipt.retained.creations).toBe(0)
      // Kids do perfil de UUID igual continua intacto.
      expect(
        await count(xpEvents, and(eq(xpEvents.userId, s.accountId), eq(xpEvents.audience, 'kids'))),
      ).toBe(1)
      expect(
        await count(
          lessonCompletions,
          and(
            eq(lessonCompletions.userId, s.accountId),
            eq(lessonCompletions.lessonId, s.kidsLesson),
          ),
        ),
      ).toBe(1)
      expect(
        await count(
          learningPreferences,
          and(
            eq(learningPreferences.subjectKind, 'learner_profile'),
            eq(learningPreferences.subjectId, s.accountId),
          ),
        ),
      ).toBe(1)
      expect(await count(adultProfiles, eq(adultProfiles.userId, s.accountId))).toBe(0)
      // Replay: mesmo recibo, nenhum efeito novo.
      const again = await peer.purge(command)
      expect(again.receiptHash).toBe(receipt.receiptHash)
      expect(
        await count(
          adultRemovalPeerReceipts,
          eq(adultRemovalPeerReceipts.operationId, operationId),
        ),
      ).toBe(1)
      // Mesmo operationId com outro propósito: conflito, sem tocar o recibo.
      const other = service(({ operationId: op }) =>
        Response.json(purposeFor(op, s.accountId, { purposeHash: '9'.repeat(64) })),
      )
      const failure = await other.purge({ ...command, expectedPurposeHash: '9'.repeat(64) }).then(
        () => null,
        (error: { code?: string }) => error.code,
      )
      expect(failure).toBe('ADULT_REMOVAL_PEER_CONFLICT')
    })

    test('replay de recibo histórico V2 preserva política/inventário e não cria intento V3', async () => {
      const accountId = randomUUID(),
        operationId = randomUUID(),
        command = {
          purpose: 'adult_removal_peer_v2' as const,
          namespace: 'members' as const,
          operationId,
          target: { kind: 'adult_account' as const, accountId },
          expectedPurposeHash: '1'.repeat(64),
        },
        additions = new Set([
          'conversation_erasure_roots',
          'conversation_erasure_intents',
          'conversation_history_redactions',
          'conversation_history_unqualified',
          'learning_conversation_child_participations',
          'system_team_broadcast_child_deliveries',
          'legacy_broadcast_account_links',
          'legacy_broadcast_contact_artifacts',
          'legacy_broadcast_unredacted_contacts',
          'legacy_broadcast_author_unknown',
          'learning_creations',
          'learning_creation_inventory_floors',
          'learning_studio_sealed_heads',
          'learning_studio_sealed_objects',
          'learning_pinta_causal_units',
          'learning_pinta_causal_objects',
          'creation_subject_bindings',
          'canonical_creation_retirement_receipts',
          'creation_history_plans',
          'creation_history_items',
          'creation_history_heads',
          'creation_history_adult_decisions',
          'creation_history_unclassified_decisions',
          'creation_child_operational_records',
        ]),
        retained = Object.fromEntries(
          Object.keys(ADULT_REMOVAL_RETENTION_POLICIES.members.dispositions)
            .filter((key) => !additions.has(key))
            .map((key) => [key, 0]),
        ),
        requestHash = sha256Hex(canonicalAdultRemovalPeerRequest(command)),
        record = AdultRemovalPeerRecordSchema.parse({
          command,
          requestHash,
          policy: 'members-adult-namespace-v2',
          completedAt: new Date(at).toISOString(),
          deleted: {},
          retained,
        }),
        receiptHash = sha256Hex(canonicalAdultRemovalPeerRecord(record))
      await db()
        .insert(adultRemovalPeerReceipts)
        .values({
          operationId,
          targetAccountId: accountId,
          purposeHash: command.expectedPurposeHash,
          requestHash,
          record,
          receiptHash,
          completedAt: new Date(at),
        })
      const receipt = await service(({ operationId: op }) =>
        Response.json(purposeFor(op, accountId)),
      ).purge(command)
      expect(receipt).toMatchObject({ policy: 'members-adult-namespace-v2', receiptHash, retained })
      const rows = await db().execute<{ n: number }>(
        sql`select count(*)::int as n from members.conversation_adult_purge_intents where operation_id=${operationId}::uuid`,
      )
      expect(rows[0]?.n).toBe(0)
    })

    test('recibo cerca adulto tardio sem cercar criança de UUID igual, criador A e autorizador B', async () => {
      const s = await seed(),
        peer = service(({ operationId }) => Response.json(purposeFor(operationId, s.accountId))),
        command = {
          purpose: 'adult_removal_peer_v2' as const,
          namespace: 'members' as const,
          operationId: randomUUID(),
          target: { kind: 'adult_account' as const, accountId: s.accountId },
          expectedPurposeHash: '1'.repeat(64),
        },
        preferences = new DrizzleLearningPreferencesRepository(db(), () => new Date(at + 10)),
        adult: LearningStorageContext = { kind: 'adult_account', accountId: s.accountId },
        child = childWithOtherGuardian(s.accountId),
        receipt = await peer.purge(command)
      const written = await outcome(preferences.setPalette(adult, 'blue')),
        read = await outcome(preferences.getPalette(adult))
      expect(written.ok).toBe(false)
      expect(read.ok).toBe(false)
      if (!written.ok) expect(written.error).toBeInstanceOf(ForbiddenError)
      if (!read.ok) expect(read.error).toBeInstanceOf(ForbiddenError)
      expect(
        await count(
          learningPreferences,
          and(
            eq(learningPreferences.subjectKind, 'adult_account'),
            eq(learningPreferences.subjectId, s.accountId),
          ),
        ),
      ).toBe(0)
      await preferences.setPalette(child, 'blue')
      expect(await preferences.getPalette(child)).toBe('blue')
      expect((await peer.purge(command)).receiptHash).toBe(receipt.receiptHash)
      expect(await preferences.getPalette(child)).toBe('blue')
    })

    test('purga aguarda writer real anterior pelos locks compartilhados e depois remove seu efeito', async () => {
      const s = await seed(),
        preferences = new DrizzleLearningPreferencesRepository(db(), () => new Date(at + 10)),
        ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        blocker = outcome(
          db().transaction(async (tx) => {
            await tx
              .select()
              .from(learningPreferences)
              .where(
                and(
                  eq(learningPreferences.subjectKind, 'adult_account'),
                  eq(learningPreferences.subjectId, s.accountId),
                ),
              )
              .for('update')
            ready.resolve()
            await release.promise
          }),
        )
      await ready.promise
      const writer = outcome(
        preferences.setPalette({ kind: 'adult_account', accountId: s.accountId }, 'blue'),
      )
      let purging: Promise<Outcome<AdultRemovalPeerReceipt>> | undefined
      try {
        await waitForDatabaseLock('learning_preferences')
        purging = outcome(
          service(({ operationId }) => Response.json(purposeFor(operationId, s.accountId))).purge({
            purpose: 'adult_removal_peer_v2',
            namespace: 'members',
            operationId: randomUUID(),
            target: { kind: 'adult_account', accountId: s.accountId },
            expectedPurposeHash: '1'.repeat(64),
          }),
        )
        await waitForDatabaseLock('pg_advisory_xact_lock', true)
      } finally {
        release.resolve()
        await blocker
        await writer
        await purging
      }
      expect((await writer).ok).toBe(true)
      expect((await purging)?.ok).toBe(true)
      expect(
        await count(
          learningPreferences,
          and(
            eq(learningPreferences.subjectKind, 'adult_account'),
            eq(learningPreferences.subjectId, s.accountId),
          ),
        ),
      ).toBe(0)
    })

    test('writer real espera purga em curso e é recusado após o recibo, sem ressuscitar preferência', async () => {
      const s = await seed(),
        ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        blocker = outcome(
          db().transaction(async (tx) => {
            await tx
              .select()
              .from(adultProfiles)
              .where(eq(adultProfiles.userId, s.accountId))
              .for('update')
            ready.resolve()
            await release.promise
          }),
        )
      await ready.promise
      const purging = outcome(
        service(({ operationId }) => Response.json(purposeFor(operationId, s.accountId))).purge({
          purpose: 'adult_removal_peer_v2',
          namespace: 'members',
          operationId: randomUUID(),
          target: { kind: 'adult_account', accountId: s.accountId },
          expectedPurposeHash: '1'.repeat(64),
        }),
      )
      let writer: Promise<Outcome<void>> | undefined
      try {
        await waitForDatabaseLock('adult_profiles')
        writer = outcome(
          new DrizzleLearningPreferencesRepository(db(), () => new Date(at + 10)).setPalette(
            { kind: 'adult_account', accountId: s.accountId },
            'blue',
          ),
        )
        await waitForDatabaseLock('pg_advisory_xact_lock', true)
      } finally {
        release.resolve()
        await blocker
        await purging
        await writer
      }
      expect((await purging).ok).toBe(true)
      const result = await writer
      expect(result?.ok).toBe(false)
      if (result && !result.ok) expect(result.error).toBeInstanceOf(ForbiddenError)
      expect(
        await count(
          learningPreferences,
          and(
            eq(learningPreferences.subjectKind, 'adult_account'),
            eq(learningPreferences.subjectId, s.accountId),
          ),
        ),
      ).toBe(0)
    })

    test('esperar o lock não renova propósito expirado nem deixa recibo ou cerca sem purga', async () => {
      const s = await seed(),
        ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        operationId = randomUUID()
      let now = at + 10
      const blocker = outcome(
        db().transaction(async (tx) => {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${s.accountId}`},0))`,
          )
          ready.resolve()
          await release.promise
        }),
      )
      await ready.promise
      const purging = outcome(
        service(
          ({ operationId: op }) => Response.json(purposeFor(op, s.accountId)),
          () => new Date(now),
        ).purge({
          purpose: 'adult_removal_peer_v2',
          namespace: 'members',
          operationId,
          target: { kind: 'adult_account', accountId: s.accountId },
          expectedPurposeHash: '1'.repeat(64),
        }),
      )
      try {
        await waitForDatabaseLock('pg_advisory_xact_lock', true)
        now = at + 2000
      } finally {
        release.resolve()
        await blocker
        await purging
      }
      expect((await purging).ok).toBe(false)
      expect(await count(adultProfiles, eq(adultProfiles.userId, s.accountId))).toBe(1)
      expect(
        await count(
          adultRemovalPeerReceipts,
          eq(adultRemovalPeerReceipts.operationId, operationId),
        ),
      ).toBe(0)
      const preferences = new DrizzleLearningPreferencesRepository(db(), () => new Date(now)),
        adult: LearningStorageContext = { kind: 'adult_account', accountId: s.accountId }
      await preferences.setPalette(adult, 'pink')
      expect(await preferences.getPalette(adult)).toBe('pink')
    })

    test('propósito vence depois dos efeitos e antes do recibo: purga inteira reverte', async () => {
      const s = await seed(),
        operationId = randomUUID(),
        key = `qa-members-purge-final:${operationId}`,
        ready = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      let now = at + 10
      await db().execute(
        sql.raw(
          `create function members.qa_peer_receipt_barrier() returns trigger language plpgsql as $$ begin if NEW.operation_id='${operationId}'::uuid then perform pg_advisory_xact_lock(hashtextextended('${key}',0)); end if; return NEW; end $$`,
        ),
      )
      await db().execute(
        sql`create trigger qa_peer_receipt_barrier before insert on members.adult_removal_peer_receipts for each row execute function members.qa_peer_receipt_barrier()`,
      )
      const holding = outcome(
        db().transaction(async (tx) => {
          await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key},0))`)
          ready.resolve()
          await release.promise
        }),
      )
      await ready.promise
      const purging = outcome(
        service(
          ({ operationId: op }) => Response.json(purposeFor(op, s.accountId)),
          () => new Date(now),
        ).purge({
          purpose: 'adult_removal_peer_v2',
          namespace: 'members',
          operationId,
          target: { kind: 'adult_account', accountId: s.accountId },
          expectedPurposeHash: '1'.repeat(64),
        }),
      )
      try {
        await waitForDatabaseLock('adult_removal_peer_receipts')
        now = at + 2000
        release.resolve()
        await holding
        expect((await purging).ok).toBe(false)
        expect(await count(adultProfiles, eq(adultProfiles.userId, s.accountId))).toBe(1)
        expect(
          await count(
            adultRemovalPeerReceipts,
            eq(adultRemovalPeerReceipts.operationId, operationId),
          ),
        ).toBe(0)
      } finally {
        release.resolve()
        await holding
        await purging
        await db().execute(
          sql`drop trigger qa_peer_receipt_barrier on members.adult_removal_peer_receipts`,
        )
        await db().execute(sql`drop function members.qa_peer_receipt_barrier()`)
      }
    })

    test('perfil e concessões individuais adultos não reaparecem depois do recibo', async () => {
      const s = await seed(),
        journey = await currentAdultJourney()
      await service(({ operationId }) => Response.json(purposeFor(operationId, s.accountId))).purge(
        {
          purpose: 'adult_removal_peer_v2',
          namespace: 'members',
          operationId: randomUUID(),
          target: { kind: 'adult_account', accountId: s.accountId },
          expectedPurposeHash: '1'.repeat(64),
        },
      )
      const saved = await outcome(
        new DrizzleAdultProfileRepository(db()).save(
          s.accountId,
          DEFAULT_ADULT_PROFILE_PREFERENCES,
          new Date(at),
        ),
      )
      expect(saved.ok).toBe(false)
      if (!saved.ok) expect(saved.error).toBeInstanceOf(ForbiddenError)
      expect(
        await journey.repository.freezeGranted(
          s.accountId,
          journey.version,
          ['studio'],
          new Date(at),
          1,
          [s.adultCourse],
        ),
      ).toBe(false)
      expect(await count(adultProfiles, eq(adultProfiles.userId, s.accountId))).toBe(0)
      expect(await count(adultJourneyGrants, eq(adultJourneyGrants.userId, s.accountId))).toBe(0)
      expect(await count(adultJourneyReached, eq(adultJourneyReached.userId, s.accountId))).toBe(0)
      expect(await journey.repository.listCourseGrants(s.accountId)).toEqual([])
    })

    test('captura coletiva posterior ao recibo não reabre concessões por matrícula financeira retida', async () => {
      const s = await seed(),
        active = await seed(),
        journey = await currentAdultJourney()
      await seedAdultEntitlement(s.accountId)
      await db().update(courses).set({ status: 'published' }).where(eq(courses.id, s.adultCourse))
      await service(({ operationId }) => Response.json(purposeFor(operationId, s.accountId))).purge(
        {
          purpose: 'adult_removal_peer_v2',
          namespace: 'members',
          operationId: randomUUID(),
          target: { kind: 'adult_account', accountId: s.accountId },
          expectedPurposeHash: '1'.repeat(64),
        },
      )
      expect(
        (
          await journey.repository.savePolicy(
            EMPTY_ADULT_JOURNEY_POLICY,
            journey.version,
            new Date(at),
          )
        )?.version,
      ).toBe(journey.version + 1)
      expect(await count(entitlements, eq(entitlements.userId, s.accountId))).toBe(1)
      expect(await journey.repository.listCourseGrants(s.accountId)).toEqual([])
      expect(await journey.repository.listCourseGrants(active.accountId)).toContain(s.adultCourse)
    })

    for (const first of ['capture', 'purge'] as const)
      test(`captura coletiva e purga compartilham barreira sem ciclo de locks: ${first} primeiro`, async () => {
        const s = await seed(),
          active = await seed(),
          journey = await currentAdultJourney(),
          ready = Promise.withResolvers<void>(),
          release = Promise.withResolvers<void>(),
          command = {
            purpose: 'adult_removal_peer_v2' as const,
            namespace: 'members' as const,
            operationId: randomUUID(),
            target: { kind: 'adult_account' as const, accountId: s.accountId },
            expectedPurposeHash: '1'.repeat(64),
          },
          peer = service(({ operationId }) => Response.json(purposeFor(operationId, s.accountId)))
        await seedAdultEntitlement(s.accountId)
        await db().update(courses).set({ status: 'published' }).where(eq(courses.id, s.adultCourse))
        const blocker = outcome(
          db().transaction(async (tx) => {
            if (first === 'capture')
              await tx
                .select()
                .from(adultJourneyPolicy)
                .where(eq(adultJourneyPolicy.id, 'adult'))
                .for('update')
            else
              await tx
                .select()
                .from(adultProfiles)
                .where(eq(adultProfiles.userId, s.accountId))
                .for('update')
            ready.resolve()
            await release.promise
          }),
        )
        await ready.promise
        const capture = () =>
            journey.repository.savePolicy(
              EMPTY_ADULT_JOURNEY_POLICY,
              journey.version,
              new Date(at),
            ),
          initial: Promise<Outcome<unknown>> =
            first === 'capture' ? outcome(capture()) : outcome(peer.purge(command))
        let following: Promise<Outcome<unknown>> | undefined
        try {
          await waitForDatabaseLock(first === 'capture' ? 'adult_journey_policy' : 'adult_profiles')
          following = first === 'capture' ? outcome(peer.purge(command)) : outcome(capture())
          await waitForDatabaseLock('adult_removal_peer_receipts')
        } finally {
          release.resolve()
          await blocker
          await initial
          await following
        }
        expect((await initial).ok).toBe(true)
        expect((await following)?.ok).toBe(true)
        expect((await journey.repository.getPolicy())?.version).toBe(journey.version + 1)
        expect(await count(adultProfiles, eq(adultProfiles.userId, s.accountId))).toBe(0)
        expect(await journey.repository.listCourseGrants(s.accountId)).toEqual([])
        expect(await journey.repository.listCourseGrants(active.accountId)).toContain(s.adultCourse)
        expect(
          await count(
            adultRemovalPeerReceipts,
            eq(adultRemovalPeerReceipts.operationId, command.operationId),
          ),
        ).toBe(1)
        expect((await peer.purge(command)).receiptHash).toMatch(/^[0-9a-f]{64}$/)
        const preferences = new DrizzleLearningPreferencesRepository(db(), () => new Date(at + 10)),
          child = childWithOtherGuardian(s.accountId)
        await preferences.setPalette(child, 'pink')
        expect(await preferences.getPalette(child)).toBe('pink')
      })

    test('catálogo reclassificado não muda namespace histórico; legado sem sujeito fica para revisão', async () => {
      const s = await seed(),
        now = new Date(at - 60000),
        moduleId = randomUUID(),
        legacyLesson = randomUUID()
      await db().insert(modules).values({
        id: moduleId,
        courseId: s.kidsCourse,
        title: 'Legado',
        sortOrder: 1,
        createdAt: now,
        updatedAt: now,
      })
      await db().insert(lessons).values({
        id: legacyLesson,
        moduleId,
        courseId: s.kidsCourse,
        slug: legacyLesson,
        title: 'Sem classificação',
        createdAt: now,
        updatedAt: now,
      })
      await db()
        .insert(lessonCompletions)
        .values({
          id: randomUUID(),
          userId: s.accountId,
          subjectKind: 'adult_account' as const,
          lessonId: legacyLesson,
          courseId: s.kidsCourse,
          completedAt: now,
        })
      await db()
        .insert(courseRatings)
        .values({
          id: randomUUID(),
          userId: s.accountId,
          subjectKind: 'adult_account' as const,
          courseId: s.kidsCourse,
          ratingHalf: 10,
          createdAt: now,
          updatedAt: now,
        })
      const certificate = (courseId: string) => ({
        id: randomUUID(),
        userId: s.accountId,
        accountId: s.accountId,
        courseId,
        courseRef: courseId,
        serial: randomUUID(),
        studentName: 'Pessoa',
        courseTitle: 'Curso histórico',
        completedAt: now,
        issuedAt: now,
      })
      await db()
        .insert(certificatesIssued)
        .values([
          { ...certificate(s.kidsCourse), subjectKind: null },
          { ...certificate(s.adultCourse), subjectKind: 'adult_account' },
          { ...certificate(randomUUID()), subjectKind: 'learner_profile' },
        ])
      await db().update(courses).set({ audience: 'adult' }).where(eq(courses.id, s.kidsCourse))
      await db().update(courses).set({ audience: 'kids' }).where(eq(courses.id, s.adultCourse))
      const peer = service(({ operationId }) => Response.json(purposeFor(operationId, s.accountId)))
      const command = {
        purpose: 'adult_removal_peer_v2' as const,
        namespace: 'members' as const,
        operationId: randomUUID(),
        target: { kind: 'adult_account' as const, accountId: s.accountId },
        expectedPurposeHash: '1'.repeat(64),
      }
      const receipt = await peer.purge(command)
      const completions = await db()
        .select({ lessonId: lessonCompletions.lessonId })
        .from(lessonCompletions)
        .where(eq(lessonCompletions.userId, s.accountId))
      expect(completions.map((row) => row.lessonId).sort()).toEqual(
        [s.kidsLesson, legacyLesson].sort(),
      )
      const certificates = await db()
        .select({ subjectKind: certificatesIssued.subjectKind })
        .from(certificatesIssued)
        .where(eq(certificatesIssued.userId, s.accountId))
      expect(certificates.map((row) => row.subjectKind ?? 'unclassified').sort()).toEqual([
        'learner_profile',
        'unclassified',
      ])
      // v6: a avaliação do sujeito adulto sai com ele (o tipo é obrigatório desde a J2b-2).
      expect(await count(courseRatings, eq(courseRatings.userId, s.accountId))).toBe(0)
      expect(receipt.deleted.course_ratings).toBe(1)
      expect(receipt.deleted.lesson_completions).toBe(1)
      expect(receipt.retained.ambiguous_lesson_completions).toBe(1)
      expect(receipt.retained.ambiguous_certificates_issued).toBe(1)
      expect(receipt.retained.ambiguous_course_ratings).toBe(0)
      expect(await peer.purge(command)).toEqual(receipt)
    })

    test('binding adulto não repara proveniência divergente ou nula dos próprios fatos', async () => {
      const foreign = randomUUID(),
        s = await seed(foreign),
        now = new Date(at)
      await db()
        .insert(lessonEvidence)
        .values(
          [s.accountId, foreign, null].map((accountId) => ({
            id: randomUUID(),
            userId: s.accountId,
            subjectKind: 'adult_account' as const,
            accountId,
            lessonId: s.adultLesson,
            kind: 'platform_action' as const,
            revision: 'r1',
            payload: {},
            createdAt: now,
          })),
        )
      await db()
        .insert(lessonSectionProgress)
        .values(
          [s.accountId, foreign].map((accountId) => ({
            userId: s.accountId,
            subjectKind: 'adult_account' as const,
            accountId,
            lessonId: s.adultLesson,
            sectionId: randomUUID(),
            revision: 'r1',
          })),
        )
      await db()
        .insert(lessonEvidence)
        .values({
          id: randomUUID(),
          userId: s.accountId,
          subjectKind: 'learner_profile' as const,
          accountId: foreign,
          lessonId: s.kidsLesson,
          kind: 'platform_action',
          revision: 'r1',
          payload: {},
          createdAt: now,
        })
      await db()
        .insert(lessonSectionProgress)
        .values({
          userId: s.accountId,
          subjectKind: 'learner_profile' as const,
          accountId: foreign,
          lessonId: s.kidsLesson,
          sectionId: randomUUID(),
          revision: 'r1',
        })
      const receipt = await service(({ operationId }) =>
        Response.json(purposeFor(operationId, s.accountId)),
      ).purge({
        purpose: 'adult_removal_peer_v2',
        namespace: 'members',
        operationId: randomUUID(),
        target: { kind: 'adult_account', accountId: s.accountId },
        expectedPurposeHash: '1'.repeat(64),
      })
      expect(await count(lessonEvidence, eq(lessonEvidence.userId, s.accountId))).toBe(3)
      expect(
        await count(lessonSectionProgress, eq(lessonSectionProgress.userId, s.accountId)),
      ).toBe(2)
      expect(receipt.deleted.lesson_evidence).toBe(1)
      expect(receipt.deleted.lesson_section_progress).toBe(1)
      expect(receipt.retained.ambiguous_lesson_evidence).toBe(2)
      expect(receipt.retained.ambiguous_lesson_section_progress).toBe(1)
    })

    test('sem confirmação, com hash diferente ou Auth fora do ar nada é apagado', async () => {
      const s = await seed(),
        command = {
          purpose: 'adult_removal_peer_v2' as const,
          namespace: 'members' as const,
          operationId: randomUUID(),
          target: { kind: 'adult_account' as const, accountId: s.accountId },
          expectedPurposeHash: '1'.repeat(64),
        },
        outcomes = [
          service(({ operationId }) =>
            Response.json(purposeFor(operationId, s.accountId, { confirmed: false })),
          ),
          service(({ operationId }) =>
            Response.json(purposeFor(operationId, s.accountId, { purposeHash: '8'.repeat(64) })),
          ),
          service(() => new Response('indisponível', { status: 503 })),
        ]
      const codes = []
      for (const peer of outcomes)
        codes.push(
          await peer.purge(command).then(
            () => null,
            (error: { code?: string }) => error.code,
          ),
        )
      expect(codes).toEqual([
        'ADULT_REMOVAL_PEER_NOT_CONFIRMED',
        'ADULT_REMOVAL_PEER_NOT_CONFIRMED',
        'ADULT_REMOVAL_PURPOSE_UNAVAILABLE',
      ])
      expect(await count(adultProfiles, eq(adultProfiles.userId, s.accountId))).toBe(1)
      expect(
        await count(
          xpEvents,
          and(eq(xpEvents.userId, s.accountId), eq(xpEvents.audience, 'adult')),
        ),
      ).toBe(1)
      expect(
        await count(
          adultRemovalPeerReceipts,
          eq(adultRemovalPeerReceipts.operationId, command.operationId),
        ),
      ).toBe(0)
    })
  },
)

describe.skipIf(!accessRightsDatabaseUrl)(
  'par Members da remoção adulta com a fonte de recados em legacy',
  () => {
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60_000)
    afterAll(async () => {
      await database?.close()
    })

    test('os recados do próprio adulto saem; o de público Kids com o mesmo UUID fica guardado sem travar', async () => {
      const [source] = await db().execute<{ mode: string }>(
        sql`select mode from members.conversation_source_controls where source='teacher-conversations-v1'`,
      )
      expect(source?.mode).toBe('legacy')
      const accountId = randomUUID(),
        teacherId = randomUUID(),
        adultThread = randomUUID(),
        kidsThread = randomUUID(),
        now = new Date(at - 60_000)
      for (const [id, audience] of [
        [adultThread, 'adult'],
        [kidsThread, 'kids'],
      ] as const)
        await db().insert(teacherThreads).values({
          id,
          userId: accountId,
          accountId,
          audience,
          contextType: 'general',
          title: 'Dúvida',
          lastMessageAt: now,
          createdAt: now,
        })
      for (const [threadId, authorRole, authorId] of [
        [adultThread, 'student', accountId],
        [adultThread, 'teacher', teacherId],
        [kidsThread, 'student', accountId],
      ] as const)
        await db()
          .insert(teacherMessages)
          .values({
            id: randomUUID(),
            threadId,
            authorRole,
            authorId,
            authorName: authorRole === 'teacher' ? 'Professora' : 'Aluno',
            body: 'Recado de teste',
            createdAt: now,
          })
      await db()
        .insert(teacherThreadStaffReads)
        .values({ threadId: adultThread, staffUserId: teacherId, readAt: now })
      const receipt = await service(({ operationId: op }) =>
        Response.json(purposeFor(op, accountId)),
      ).purge({
        purpose: 'adult_removal_peer_v2',
        namespace: 'members',
        operationId: randomUUID(),
        target: { kind: 'adult_account', accountId },
        expectedPurposeHash: '1'.repeat(64),
      })
      expect(receipt.policy).toBe('members-adult-namespace-v7')
      expect(receipt.deleted).toMatchObject({
        teacher_threads: 1,
        teacher_messages: 2,
        teacher_thread_staff_reads: 1,
      })
      expect(receipt.retained).toMatchObject({
        teacher_threads: 0,
        conversation_history_unqualified: 0,
        ambiguous_legacy_teacher_threads: 1,
      })
      expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
      expect(
        (await db().select({ id: teacherThreads.id }).from(teacherThreads)).map((row) => row.id),
      ).toEqual([kidsThread])
      expect(await count(teacherMessages, eq(teacherMessages.threadId, kidsThread))).toBe(1)
    })
  },
)
