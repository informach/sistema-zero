import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { CourseNotFoundError } from '../../src/domain/course/course.errors'
import { DrizzleLearningSavedCourseRepository } from '../../src/infrastructure/persistence/drizzle/learning-saved-course.repository'
import {
  courses,
  entitlements,
  learningSavedCourses,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('Minha lista: curso guardado por sujeito', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const base = Date.parse('2027-01-10T15:00:00Z')
  let now = base
  const clock = () => new Date(now),
    sharedId = randomUUID(),
    creator = randomUUID(),
    adultCourse = randomUUID(),
    kidsCourse = randomUUID(),
    otherCourse = randomUUID(),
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
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
  }
  const course = (id: string, audience: 'adult' | 'kids') => ({
    id,
    slug: id,
    title: 'Curso',
    audience,
    status: 'published' as const,
    createdAt: clock(),
    updatedAt: clock(),
  })
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await database.connection.db
      .insert(courses)
      .values([
        course(adultCourse, 'adult'),
        course(kidsCourse, 'kids'),
        course(otherCourse, 'adult'),
      ])
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })

  test('idempotente com o primeiro saved_at; ordem mais novo primeiro; não cria matrícula', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningSavedCourseRepository(db, clock)
    const first = await repo.save(adult, adultCourse)
    now = base + 500
    expect(await repo.save(adult, adultCourse)).toEqual(first)
    now = base + 1000
    await repo.save(adult, otherCourse)
    expect((await repo.list(adult, 10)).map((row) => row.courseId)).toEqual([
      otherCourse,
      adultCourse,
    ])
    expect((await repo.list(adult, 1)).map((row) => row.courseId)).toEqual([otherCourse])
    expect(await db.select().from(entitlements).where(eq(entitlements.userId, sharedId))).toEqual(
      [],
    )
    await repo.remove(adult, otherCourse)
    await repo.remove(adult, otherCourse)
    expect((await repo.list(adult, 10)).map((row) => row.courseId)).toEqual([adultCourse])
    now = base
  })

  test('UUID igual entre adulto e perfil: namespaces separados; espaço errado e rascunho recusados', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningSavedCourseRepository(db, clock)
    expect(await repo.list(learner, 10)).toEqual([])
    const refused = await repo.save(learner, adultCourse).then(
      () => null,
      (error: unknown) => error,
    )
    expect(refused).toBeInstanceOf(CourseNotFoundError)
    await repo.save(learner, kidsCourse)
    expect((await repo.list(learner, 10)).map((row) => row.courseId)).toEqual([kidsCourse])
    expect((await repo.list(adult, 10)).map((row) => row.courseId)).toEqual([adultCourse])
    await db.update(courses).set({ status: 'draft' }).where(eq(courses.id, otherCourse))
    const draft = await repo.save(adult, otherCourse).then(
      () => null,
      (error: unknown) => error,
    )
    expect(draft).toBeInstanceOf(CourseNotFoundError)
    const rows = await db.select().from(learningSavedCourses)
    expect(rows.map((row) => `${row.subjectKind}:${row.creatorAccountSnapshotId}`).sort()).toEqual(
      [`adult_account:${sharedId}`, `learner_profile:${creator}`].sort(),
    )
  })

  test('banco recusa adulto com criador diferente; curso apagado leva a linha', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningSavedCourseRepository(db, clock)
    const failure = await db
      .insert(learningSavedCourses)
      .values({
        subjectKind: 'adult_account',
        subjectId: randomUUID(),
        creatorAccountSnapshotId: randomUUID(),
        courseId: adultCourse,
        savedAt: clock(),
      })
      .then(
        () => null,
        (error: unknown) => error,
      )
    expect(failure === null).toBe(false)
    await db.delete(courses).where(eq(courses.id, kidsCourse))
    expect(await repo.list(learner, 10)).toEqual([])
  })
})
