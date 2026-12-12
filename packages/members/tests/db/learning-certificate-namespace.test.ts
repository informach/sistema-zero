/** Real certificate rows and namespace guards; Auth ownership facts are explicitly synthetic. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { currentLearningStorageContext } from '@sistemazero/core/learning-identity/current-actor'
import { eq, inArray, sql } from 'drizzle-orm'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { DrizzleLearningCertificateRepository } from '../../src/infrastructure/persistence/drizzle/learning-certificate.repository'
import { certificatesIssued, courses } from '../../src/infrastructure/persistence/drizzle/schema'
import { freeToolActorFixture } from '../fakes/free-tool-actor-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('P1-02: certificado conserva namespace', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const at = new Date('2027-01-10T15:00:00Z'),
    clock = () => new Date(at),
    sharedId = randomUUID(),
    creator = randomUUID(),
    courseId = randomUUID(),
    adult: LearningStorageContext = { kind: 'adult_account', accountId: sharedId },
    actor = { userId: randomUUID(), profileId: sharedId, sessionId: randomUUID() },
    child: LearningStorageContext = {
      kind: 'learner_profile',
      scope: {
        state: 'resolved',
        actor,
        identity: {
          kind: 'learner_profile',
          profileId: sharedId,
          creatorAccountSnapshotId: creator,
        },
        verifiedActor: {
          kind: 'learner',
          actorId: actor.userId,
          sessionId: actor.sessionId,
          effectiveProfileId: sharedId,
          familyId: null,
          supportCaseId: null,
          authorizationVersion: 1,
        },
        authorizationVersion: 1,
        authCreatedAtUTC6: '2020-01-01T00:00:00.123456Z',
        checkedAt: at.toISOString(),
        validUntil: new Date(at.getTime() + 2000).toISOString(),
      },
    }
  const command = () => ({
    id: randomUUID(),
    serial: randomUUID(),
    courseId,
    studentName: 'Pessoa confirmada',
    completedAt: clock(),
  })
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await database.connection.db.insert(courses).values({
      id: courseId,
      slug: courseId,
      title: 'Curso',
      audience: 'adult',
      status: 'published',
      createdAt: at,
      updatedAt: at,
    })
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  test('adulto e criança UUID igual mantêm certificados próprios após retag e replay não revela o outro', async () => {
    const repo = new DrizzleLearningCertificateRepository(database.connection.db, clock),
      adultRecord = await repo.issue(adult, command())
    await database.connection.db
      .update(courses)
      .set({ audience: 'kids' })
      .where(eq(courses.id, courseId))
    expect(await repo.find(child, courseId)).toBeNull()
    const childRecord = await repo.issue(child, command())
    expect(childRecord.id === adultRecord.id).toBe(false)
    expect((await repo.find(adult, courseId))?.id).toBe(adultRecord.id)
    expect((await repo.find(child, courseId))?.id).toBe(childRecord.id)
    expect((await repo.issue(child, command())).id).toBe(childRecord.id)
    expect(await database.connection.db.select().from(certificatesIssued)).toHaveLength(2)
  })
  test('titular regular lê a mesma conquista de P e não mistura o certificado adulto com UUID igual', async () => {
    const current = freeToolActorFixture({
        clock,
        kind: 'owned_learner_profile',
        subjectId: sharedId,
        creator,
        authorizer: sharedId,
      }),
      own = currentLearningStorageContext(current),
      repo = new DrizzleLearningCertificateRepository(database.connection.db, clock),
      original = await repo.find(child, courseId),
      account = await repo.find(adult, courseId)
    if (!original || !account) throw Error('Conquistas de teste ausentes.')
    expect(own.kind).toBe('owned_learner_profile')
    expect((await repo.find(own, courseId))?.id).toBe(original.id)
    expect((await repo.byId(own, original.id))?.studentName).toBe(original.studentName)
    expect(await repo.byId(own, account.id)).toBeNull()
    expect((await repo.list(own)).certificates.map((item) => item.id)).toEqual([original.id])
    expect((await repo.issue(own, { ...command(), studentName: 'Outro nome atual' })).id).toBe(
      original.id,
    )
    expect((await repo.find(own, courseId))?.studentName).toBe(original.studentName)
    expect(await database.connection.db.select().from(certificatesIssued)).toHaveLength(2)
  })

  test('certificado anterior sem classificação continua retido para revisão, sem atribuição por UUID', async () => {
    const unknownCourse = randomUUID(),
      repo = new DrizzleLearningCertificateRepository(database.connection.db, clock)
    await database.connection.db.insert(certificatesIssued).values({
      id: randomUUID(),
      userId: sharedId,
      accountId: sharedId,
      courseId: unknownCourse,
      courseRef: 'curso-antigo',
      courseTitle: 'Curso antigo',
      serial: randomUUID(),
      studentName: 'Nome legado',
      completedAt: at,
      issuedAt: at,
    })
    const rejected = await repo.find(child, unknownCourse).then(
      () => null,
      (error: unknown) => error,
    )
    expect(rejected).toBeInstanceOf(LearningSubjectClassificationRequiredError)
  })
  test('leitura própria por ID e lista conservam certificado após apagar curso, sem revelar outro namespace nem nome legado', async () => {
    const db = database.connection.db,
      repo = new DrizzleLearningCertificateRepository(db, clock),
      own = await repo.find(child, courseId)
    if (!own) throw new Error('Certificado infantil de ensaio ausente.')
    await db.delete(courses).where(eq(courses.id, courseId))
    const result = await repo.list(child)
    expect(result.certificates.map((record) => record.id)).toEqual([own.id])
    expect(result.legacyState).toBe('classification_pending')
    expect(JSON.stringify(result).includes('Nome legado')).toBe(false)
    expect((await repo.byId(child, own.id))?.id).toBe(own.id)
    expect(await repo.byId(adult, own.id)).toBeNull()
    await db
      .update(certificatesIssued)
      .set({ revokedAt: at })
      .where(eq(certificatesIssued.id, own.id))
    expect((await repo.byId(child, own.id))?.revokedAt).toEqual(at)
    expect(
      (await db.select().from(certificatesIssued)).filter(
        (row) => row.subjectKind === 'learner_profile',
      ),
    ).toHaveLength(1)
  })
  test('lista própria percorre 100+1 registros com microssegundos sem perder nem repetir conquista', async () => {
    const db = database.connection.db,
      accountId = randomUUID(),
      context: LearningStorageContext = { kind: 'adult_account', accountId },
      repo = new DrizzleLearningCertificateRepository(db, clock),
      ids = Array.from({ length: 101 }, () => randomUUID())
    await db.insert(certificatesIssued).values(
      ids.map((id) => ({
        id,
        userId: accountId,
        accountId,
        subjectKind: 'adult_account' as const,
        courseId: randomUUID(),
        courseRef: 'curso',
        courseTitle: 'Curso',
        serial: randomUUID(),
        studentName: 'Titular',
        completedAt: at,
        issuedAt: at,
      })),
    )
    await db
      .update(certificatesIssued)
      .set({ issuedAt: sql`${certificatesIssued.issuedAt}+interval '123456 microseconds'` })
      .where(inArray(certificatesIssued.id, ids))
    const first = await repo.list(context)
    expect(first.certificates).toHaveLength(100)
    expect(first.nextCursor?.issuedAt).toEndWith('.123456Z')
    if (!first.nextCursor) throw new Error('Cursor do ensaio ausente.')
    const next = await repo.list(context, { after: first.nextCursor })
    expect(next.certificates).toHaveLength(1)
    expect(next.nextCursor).toBeNull()
    expect(
      new Set([...first.certificates, ...next.certificates].map((record) => record.id)).size,
    ).toBe(101)
  })
})
