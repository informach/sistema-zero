import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq } from 'drizzle-orm'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { withLearningStorageWrite } from '../../src/infrastructure/persistence/drizzle/learning-storage-context'
import { xpEvents } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('P1-02: colisão factual de premiação nativa', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const at = new Date('2027-01-10T15:00:00Z'),
    clock = () => new Date(at)
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  test('evento adulto existente não confirma nem deduplica silenciosamente o marco infantil de UUID/curso iguais', async () => {
    const db = database.connection.db,
      profileId = randomUUID(),
      creator = randomUUID(),
      courseId = randomUUID(),
      sessionId = randomUUID(),
      context: LearningStorageContext = {
        kind: 'learner_profile',
        scope: {
          state: 'resolved',
          actor: { userId: creator, profileId, sessionId },
          identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
          authorizationVersion: 1,
          verifiedActor: {
            kind: 'learner',
            actorId: creator,
            effectiveProfileId: profileId,
            sessionId,
            familyId: null,
            supportCaseId: null,
            authorizationVersion: 1,
          },
          checkedAt: at.toISOString(),
          validUntil: new Date(at.getTime() + 2000).toISOString(),
        },
      }
    await db.insert(xpEvents).values({
      id: randomUUID(),
      userId: profileId,
      audience: 'adult',
      sourceType: 'course_rated',
      sourceId: courseId,
      amount: 0,
      createdAt: at,
    })
    const result = await withLearningStorageWrite(db, context, clock, (tx, identity) =>
      new DrizzleGamificationRepository(db, clock).awardForSubjectInTransaction(tx, identity, {
        userId: profileId,
        accountId: creator,
        audience: 'kids',
        events: [{ sourceType: 'course_rated', sourceId: courseId, amount: 0 }],
        privileged: false,
        today: '2027-01-10',
        now: at,
      }),
    ).then(
      () => null,
      (error: unknown) => error,
    )
    expect(result).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    expect(result).toMatchObject({ reason: 'reward_namespace_conflict' })
    expect(
      await db
        .select()
        .from(xpEvents)
        .where(and(eq(xpEvents.userId, profileId), eq(xpEvents.audience, 'kids'))),
    ).toHaveLength(0)
    expect(
      await db
        .select()
        .from(xpEvents)
        .where(and(eq(xpEvents.userId, profileId), eq(xpEvents.audience, 'adult'))),
    ).toHaveLength(1)
  })
  test('repetição na mesma audiência conserva chave de idempotência sem gerar outro evento', async () => {
    const db = database.connection.db,
      accountId = randomUUID(),
      courseId = randomUUID(),
      context: LearningStorageContext = { kind: 'adult_account', accountId },
      input = {
        userId: accountId,
        accountId,
        audience: 'adult' as const,
        events: [{ sourceType: 'course_rated' as const, sourceId: courseId, amount: 0 }],
        privileged: false,
        today: '2027-01-10',
        now: at,
      },
      run = () =>
        withLearningStorageWrite(db, context, clock, (tx, identity) =>
          new DrizzleGamificationRepository(db, clock).awardForSubjectInTransaction(
            tx,
            identity,
            input,
          ),
        )
    expect((await run()).newEvents).toHaveLength(1)
    expect((await run()).newEvents).toHaveLength(0)
    expect(await db.select().from(xpEvents).where(eq(xpEvents.userId, accountId))).toHaveLength(1)
  })
})
