import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq } from 'drizzle-orm'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { DrizzleLearningCourseRatingRepository } from '../../src/infrastructure/persistence/drizzle/learning-course-rating.repository'
import {
  courseRatings,
  courses,
  learningCourseRatings,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('P1-02: opinião do curso por sujeito', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const base = Date.parse('2027-01-10T15:00:00Z'),
    clock = () => new Date(base),
    sharedId = randomUUID(),
    creator = randomUUID(),
    courseId = randomUUID(),
    adult: LearningStorageContext = { kind: 'adult_account', accountId: sharedId }
  const actor = { userId: creator, profileId: sharedId, sessionId: randomUUID() }
  const learner: LearningStorageContext = {
    kind: 'learner_profile',
    scope: {
      state: 'resolved',
      actor,
      identity: { kind: 'learner_profile', profileId: sharedId, creatorAccountSnapshotId: creator },
      verifiedActor: {
        kind: 'learner',
        actorId: creator,
        sessionId: actor.sessionId,
        effectiveProfileId: sharedId,
        familyId: null,
        supportCaseId: null,
        authorizationVersion: 1,
      },
      authorizationVersion: 1,
      checkedAt: clock().toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
  }
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await database.connection.db.insert(courses).values({
      id: courseId,
      slug: courseId,
      title: 'Curso',
      audience: 'adult',
      status: 'published',
      createdAt: clock(),
      updatedAt: clock(),
    })
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  test('retag do curso não muda a opinião adulta para o perfil de UUID igual', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningCourseRatingRepository(db, clock),
      adultRating = await repo.upsert(adult, courseId, {
        ratingHalf: 10,
        comment: 'Opinião adulta',
        feedbackAnswers: null,
      })
    await db.update(courses).set({ audience: 'kids' }).where(eq(courses.id, courseId))
    expect((await repo.find(learner, courseId)).rating).toBeNull()
    const conflict = await repo
      .upsert(learner, courseId, {
        ratingHalf: 6,
        comment: 'Opinião infantil',
        feedbackAnswers: null,
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(conflict).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    expect(conflict).toMatchObject({ reason: 'reward_namespace_conflict' })
    expect(await db.select().from(learningCourseRatings)).toHaveLength(1)
    // Prova do armazenamento de dois registros explicitamente tipados: a escrita de negócio acima permanece retida.
    const childId = randomUUID()
    await db.insert(learningCourseRatings).values({
      id: childId,
      subjectKind: 'learner_profile',
      subjectId: sharedId,
      creatorAccountSnapshotId: creator,
      courseId,
      ratingHalf: 6,
      comment: 'Opinião infantil',
      feedbackAnswers: { enoughPractice: 'yes' },
      createdAt: clock(),
      updatedAt: clock(),
    })
    const childRating = (await repo.find(learner, courseId)).rating
    if (!childRating) throw new Error('Registro tipado de ensaio ausente.')
    expect(childRating.id === adultRating.id).toBe(false)
    expect((await repo.find(adult, courseId)).rating?.comment).toBe('Opinião adulta')
    expect((await repo.find(learner, courseId)).rating?.comment).toBe('Opinião infantil')
    expect(await db.select().from(learningCourseRatings)).toHaveLength(2)
  })
  test('candidata V1 fica explícita e preservada, sem substituir nova opinião ou inferir sujeito', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningCourseRatingRepository(db, clock),
      oldId = randomUUID()
    await db.insert(courseRatings).values({
      id: oldId,
      userId: sharedId,
      courseId,
      ratingHalf: 2,
      comment: 'Privada sem namespace',
      createdAt: clock(),
      updatedAt: clock(),
    })
    const state = await repo.find(learner, courseId)
    expect(state.legacy).toBe('requires_classification')
    expect(state.rating?.ratingHalf).toBe(6)
    const fresh = randomUUID(),
      unknown: LearningStorageContext = { kind: 'adult_account', accountId: fresh }
    await db.insert(courseRatings).values({
      id: randomUUID(),
      userId: fresh,
      courseId,
      ratingHalf: 4,
      comment: 'Não atribuída',
      createdAt: clock(),
      updatedAt: clock(),
    })
    expect(await repo.find(unknown, courseId)).toEqual({
      rating: null,
      legacy: 'requires_classification',
      classificationReasons: ['legacy_rating_unclassified'],
    })
    expect(
      (await db.select().from(courseRatings).where(eq(courseRatings.id, oldId)))[0]?.comment,
    ).toBe('Privada sem namespace')
  })
  test('overwrite preserva identidade/data inicial e banco recusa nota fora do contrato', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningCourseRatingRepository(db, clock),
      profileId = randomUUID()
    if (learner.kind !== 'learner_profile') throw new Error('Contexto infantil de ensaio ausente.')
    const context: LearningStorageContext = {
        ...learner,
        scope: {
          ...learner.scope,
          actor: { ...learner.scope.actor, profileId },
          identity: { ...learner.scope.identity, profileId },
          verifiedActor: { ...learner.scope.verifiedActor, effectiveProfileId: profileId },
        },
      },
      first = await repo.upsert(context, courseId, {
        ratingHalf: 6,
        comment: null,
        feedbackAnswers: null,
      })
    if (!first) throw new Error('Fixture de opinião ausente.')
    const result = await repo.upsert(context, courseId, {
      ratingHalf: 8,
      comment: null,
      feedbackAnswers: null,
    })
    expect(result.id).toBe(first.id)
    expect(result.createdAt).toEqual(first.createdAt)
    expect(result.ratingHalf).toBe(8)
    const failure = await db
      .update(learningCourseRatings)
      .set({ ratingHalf: 11 })
      .where(eq(learningCourseRatings.id, result.id))
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(failure === null).toBe(false)
    expect((await repo.find(context, courseId)).rating?.ratingHalf).toBe(8)
    expect(
      await db
        .select()
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.userId, profileId),
            eq(xpEvents.sourceType, 'course_rated'),
            eq(xpEvents.sourceId, courseId),
          ),
        ),
    ).toHaveLength(1)
  })
  test('falha SQL no marco reverte a opinião e retry não deixa prêmio perdido nem duplicado', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningCourseRatingRepository(db, clock),
      profileId = randomUUID()
    if (learner.kind !== 'learner_profile') throw new Error('Contexto infantil de ensaio ausente.')
    const context: LearningStorageContext = {
      ...learner,
      scope: {
        ...learner.scope,
        actor: { ...learner.scope.actor, profileId },
        identity: { ...learner.scope.identity, profileId },
        verifiedActor: { ...learner.scope.verifiedActor, effectiveProfileId: profileId },
      },
    }
    await database.connection.sql.unsafe(
      `create function members.rating_award_fail() returns trigger language plpgsql as $$ begin if NEW.user_id='${profileId}'::uuid then raise exception 'falha sintética de marco' using errcode='23514'; end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      'create trigger rating_award_fail before insert on members.xp_events for each row execute function members.rating_award_fail()',
    )
    try {
      const failure = await repo
        .upsert(context, courseId, { ratingHalf: 8, comment: 'Opinião', feedbackAnswers: null })
        .then(
          () => null,
          (error: unknown) => error,
        )
      expect(failure === null).toBe(false)
      expect((await repo.find(context, courseId)).rating).toBeNull()
      expect(await db.select().from(xpEvents).where(eq(xpEvents.userId, profileId))).toHaveLength(0)
    } finally {
      await database.connection.sql.unsafe('drop trigger rating_award_fail on members.xp_events')
      await database.connection.sql.unsafe('drop function members.rating_award_fail()')
    }
    await repo.upsert(context, courseId, {
      ratingHalf: 8,
      comment: 'Opinião',
      feedbackAnswers: null,
    })
    expect((await repo.find(context, courseId)).rating?.ratingHalf).toBe(8)
    expect(
      await db
        .select()
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.userId, profileId),
            eq(xpEvents.sourceType, 'course_rated'),
            eq(xpEvents.sourceId, courseId),
          ),
        ),
    ).toHaveLength(1)
  })
})
