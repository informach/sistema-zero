/** Real PG/migrations/constraints and source operations; Auth/curriculum frames are protocol fixtures.
 * No canonical activation is fabricated. Positive runtime waits for the complete importer/cut. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalLessonCreationObjectKey,
  LessonCreationTicketSchema,
} from '@sistemazero/core/creations/lesson-creation-intent'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityInspectionSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { CreationHistoryUnavailableError } from '../../src/domain/creations/creation-history'
import {
  buildLessonCreationTicket,
  lessonCreationHash,
} from '../../src/domain/creations/lesson-creation-protocol'
import type { CreationHistoryAuthorityInput } from '../../src/domain/ports/creation-history-repository.port'
import { DrizzleCreationHistoryPlanRepository } from '../../src/infrastructure/persistence/drizzle/creation-history-plan.repository'
import { DrizzleCreationSourceRepository } from '../../src/infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleLearningLessonCreationsRepository } from '../../src/infrastructure/persistence/drizzle/learning-lesson-creations.repository'
import {
  learningLessonCreationObjects,
  lessonCreationIntents,
} from '../../src/infrastructure/persistence/drizzle/lesson-creation-intent.schema'
import {
  creationSubjectGenerations,
  learningCreations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { sqlFailureMatches } from '../../src/infrastructure/persistence/drizzle/transient-sql-failure'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { lessonCreationProtocolFixture } from '../support/lesson-creation-protocol-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
function operator(at: number): CreationHistoryAuthorityInput {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    request = { actor, ids: [actor.userId] },
    records = [
      {
        id: actor.userId,
        account: {
          id: actor.userId,
          createdAt: '2020-01-01T00:00:00.123456Z',
          status: 'active' as const,
          version: 1,
          removalMarked: false,
        },
        profile: null,
        creation: null,
      },
    ]
  return {
    startedAt: at,
    expectedRequest: request,
    inspection: HistoryIdentityInspectionSchema.parse({
      request,
      operator: {
        state: 'resolved',
        request: { actor, action: 'manage' },
        role: 'admin',
        userVersion: 1,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
      records,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
    }),
  }
}

describe.skipIf(!accessRightsDatabaseUrl)(
  'lesson B: fresh229 e fronteiras preparadas sem ativação fictícia',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    const db = () => database.connection.db
    test('fresh0–229 cria somente os dois destinos e suas FKs4/9 sem cascata editorial', async () => {
      const rows = await db().execute<{
        name: string
        width: number
        deletion: string
      }>(sql`select conname as name,array_length(conkey,1) as width,confdeltype as deletion from pg_constraint
      where conname in ('lesson_creation_intents_generation_fk','lesson_creation_objects_generation_fk','lesson_creation_objects_intent_fk') order by conname`)
      expect(rows.map((row) => [row.name, row.width, row.deletion])).toEqual([
        ['lesson_creation_intents_generation_fk', 4, 'a'],
        ['lesson_creation_objects_generation_fk', 4, 'a'],
        ['lesson_creation_objects_intent_fk', 9, 'a'],
      ])
      expect(await db().select().from(lessonCreationIntents)).toEqual([])
      expect(await db().select().from(learningLessonCreationObjects)).toEqual([])
    })
    test('FK4 exige geraçãoUTC6 exata; FK9 liga objeto ao aceite e nunca a outro tool/bloco', async () => {
      const f = lessonCreationProtocolFixture(),
        ticket = buildLessonCreationTicket(f.origin(), 1, [], [], f.clock()),
        identity = f.context.identity,
        subjectId = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
        creator =
          identity.kind === 'adult_account'
            ? identity.accountId
            : identity.creatorAccountSnapshotId,
        row: typeof lessonCreationIntents.$inferInsert = {
          subjectKind: identity.kind,
          subjectId,
          creatorAccountSnapshotId: creator,
          authCreatedAt: ticket.generationCreatedAt,
          operationId: ticket.operationId,
          tool: ticket.tool,
          blockId: ticket.blockId,
          revision: 1,
          request: f.request,
          requestHash: ticket.requestHash,
          ticket,
          ticketHash: lessonCreationHash(ticket),
          acceptedAt: new Date(ticket.acceptedAt),
          expiresAt: new Date(ticket.expiresAt),
        }
      const orphan = await failure(db().insert(lessonCreationIntents).values(row))
      expect(sqlFailureMatches(orphan, ['23503'])).toBe(true)
      await insertCreationSubjectGenerationFixture(db(), {
        identity,
        authCreatedAtUTC6: ticket.generationCreatedAt,
        acceptedAt: f.clock(),
      })
      await db().insert(lessonCreationIntents).values(row)
      const operationId = randomUUID(),
        changedRequest = { ...f.request, operationId },
        birth = '2020-01-01T00:00:00.123457Z',
        physical = `creations/${identity.kind === 'adult_account' ? 'adult/' : ''}${subjectId}/lesson-pinta/${ticket.blockId}/2.json.gz`,
        changedTicket = LessonCreationTicketSchema.parse({
          ...ticket,
          operationId,
          revision: 2,
          requestHash: lessonCreationHash(changedRequest),
          generationCreatedAt: birth,
          storageKey: canonicalLessonCreationObjectKey(identity, birth, physical),
          uploadKey: canonicalLessonCreationObjectKey(
            identity,
            birth,
            physical.replace('.json.gz', '.upload.gz'),
          ),
        }),
        changed = await failure(
          db()
            .insert(lessonCreationIntents)
            .values({
              ...row,
              operationId,
              revision: 2,
              request: changedRequest,
              requestHash: changedTicket.requestHash,
              ticket: changedTicket,
              ticketHash: lessonCreationHash(changedTicket),
              authCreatedAt: changedTicket.generationCreatedAt,
            }),
        )
      expect(sqlFailureMatches(changed, ['23503'])).toBe(true)
      const object: typeof learningLessonCreationObjects.$inferInsert = {
        id: randomUUID(),
        subjectKind: identity.kind,
        subjectId,
        creatorAccountSnapshotId: creator,
        authCreatedAt: ticket.generationCreatedAt,
        operationId: ticket.operationId,
        tool: ticket.tool,
        blockId: ticket.blockId,
        revision: 1,
        ticketHash: row.ticketHash,
        objectKey: ticket.storageKey,
        role: 'main',
        gzipSha256: ticket.gzipSha256,
        bytes: ticket.manifestBytes,
        notBefore: new Date(Date.parse(ticket.expiresAt) + 1200000),
      }
      await db().insert(learningLessonCreationObjects).values(object)
      const wrongBlock = randomUUID(),
        wrongKey = canonicalLessonCreationObjectKey(
          identity,
          ticket.generationCreatedAt,
          `creations/${identity.kind === 'adult_account' ? 'adult/' : ''}${subjectId}/lesson-pinta/${wrongBlock}/1.json.gz`,
        ),
        foreign = await failure(
          db()
            .insert(learningLessonCreationObjects)
            .values({ ...object, id: randomUUID(), blockId: wrongBlock, objectKey: wrongKey }),
        )
      expect(sqlFailureMatches(foreign, ['23503'])).toBe(true)
      const blankId = randomUUID(),
        blankHash = lessonCreationHash({}),
        blankTicket = {
          ...ticket,
          operationId: blankId,
          revision: 3,
          requestHash: blankHash,
          storageKey: ticket.storageKey.replace('/1.json.gz', '/3.json.gz'),
          uploadKey: ticket.uploadKey.replace('/1.upload.gz', '/3.upload.gz'),
        },
        nullRequest = await failure(
          db()
            .insert(lessonCreationIntents)
            .values({
              ...row,
              operationId: blankId,
              revision: 3,
              request: {},
              requestHash: blankHash,
              ticket: blankTicket,
              ticketHash: lessonCreationHash(blankTicket),
            }),
        )
      expect(sqlFailureMatches(nullRequest, ['23514'])).toBe(true)
      expect((await db().select().from(lessonCreationIntents)).length).toBe(1)
      expect((await db().select().from(learningLessonCreationObjects)).length).toBe(1)
    })
    test('Pensa: migration admite intenção e objeto da aula e impede partes e sujeito estrangeiro', async () => {
      const f = lessonCreationProtocolFixture('lesson-pensa'),
        ticket = buildLessonCreationTicket(f.origin(), 1, [], [], f.clock()),
        identity = f.context.identity
      if (identity.kind !== 'learner_profile') throw Error('Perfil esperado')
      await insertCreationSubjectGenerationFixture(db(), {
        identity,
        authCreatedAtUTC6: ticket.generationCreatedAt,
        acceptedAt: f.clock(),
      })
      const row: typeof lessonCreationIntents.$inferInsert = {
        subjectKind: identity.kind,
        subjectId: identity.profileId,
        creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
        authCreatedAt: ticket.generationCreatedAt,
        operationId: ticket.operationId,
        tool: ticket.tool,
        blockId: ticket.blockId,
        revision: 1,
        request: f.request,
        requestHash: ticket.requestHash,
        ticket,
        ticketHash: lessonCreationHash(ticket),
        acceptedAt: new Date(ticket.acceptedAt),
        expiresAt: new Date(ticket.expiresAt),
      }
      await db().insert(lessonCreationIntents).values(row)
      const object: typeof learningLessonCreationObjects.$inferInsert = {
        id: randomUUID(),
        subjectKind: identity.kind,
        subjectId: identity.profileId,
        creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
        authCreatedAt: ticket.generationCreatedAt,
        operationId: ticket.operationId,
        tool: ticket.tool,
        blockId: ticket.blockId,
        revision: 1,
        ticketHash: row.ticketHash,
        objectKey: ticket.storageKey,
        role: 'main',
        gzipSha256: ticket.gzipSha256,
        bytes: ticket.manifestBytes,
        notBefore: new Date(Date.parse(ticket.expiresAt) + 1200000),
      }
      await db().insert(learningLessonCreationObjects).values(object)
      const parts = await failure(
        db()
          .insert(learningLessonCreationObjects)
          .values({ ...object, id: randomUUID(), role: 'part' }),
      )
      expect(sqlFailureMatches(parts, ['23514'])).toBe(true)
      const foreign = await failure(
        db()
          .insert(lessonCreationIntents)
          .values({ ...row, subjectId: randomUUID(), operationId: randomUUID() }),
      )
      expect(sqlFailureMatches(foreign, ['23503', '23514'])).toBe(true)
      expect(
        await db()
          .select()
          .from(lessonCreationIntents)
          .where(eq(lessonCreationIntents.operationId, ticket.operationId)),
      ).toHaveLength(1)
    })
    test('legacy e pausa real recusam store sem criar índice/intenção/objeto/âncora; não devolvem falso vazio', async () => {
      const f = lessonCreationProtocolFixture('lesson-molda', 'reserve', {
          id: randomUUID(),
          kind: 'adult_account',
        }),
        native = new DrizzleLearningLessonCreationsRepository(db(), f.clock)
      expect(await failure(native.reserve(f.context, f.request))).toBeInstanceOf(
        CreationHistoryUnavailableError,
      )
      const authority = operator(f.start),
        plans = new DrizzleCreationHistoryPlanRepository(db(), f.clock),
        source = new DrizzleCreationSourceRepository(db(), f.clock),
        captured = await plans.capture(authority, { id: randomUUID(), after: null, limit: 200 })
      expect(captured.plan.items).toEqual([])
      expect(captured.plan.nextCursor).toBeNull()
      const frozen = await source.freeze(authority, {
        id: randomUUID(),
        action: 'freeze',
        expectedVersion: 0,
      })
      expect(frozen.operation.after.mode).toBe('frozen')
      expect(await failure(native.reserve(f.context, f.request))).toBeInstanceOf(
        CreationHistoryUnavailableError,
      )
      const identity = f.context.identity
      if (identity.kind !== 'adult_account') throw Error('Fixture adulta explícita esperada.')
      expect(
        await db()
          .select()
          .from(creationSubjectGenerations)
          .where(
            and(
              eq(creationSubjectGenerations.subjectKind, 'adult_account'),
              eq(creationSubjectGenerations.subjectId, identity.accountId),
            ),
          ),
      ).toEqual([])
      expect(
        await db()
          .select()
          .from(learningCreations)
          .where(
            and(
              eq(learningCreations.subjectKind, 'adult_account'),
              eq(learningCreations.userId, identity.accountId),
            ),
          ),
      ).toEqual([])
      expect(
        await db()
          .select()
          .from(lessonCreationIntents)
          .where(eq(lessonCreationIntents.subjectId, identity.accountId)),
      ).toEqual([])
      expect(
        await db()
          .select()
          .from(learningLessonCreationObjects)
          .where(eq(learningLessonCreationObjects.subjectId, identity.accountId)),
      ).toEqual([])
      const read = lessonCreationProtocolFixture('lesson-molda', 'read_own', {
        id: identity.accountId,
        kind: 'adult_account',
      })
      expect(await failure(native.list(read.context, { limit: 10 }))).toBeInstanceOf(
        CreationHistoryUnavailableError,
      )
    })
  },
)
