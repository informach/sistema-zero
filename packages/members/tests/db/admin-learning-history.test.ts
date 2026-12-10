import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { DrizzleAdminLearningHistoryReader } from '../../src/infrastructure/persistence/drizzle/admin-learning-history.reader'
import {
  accountDeletionFences,
  canonicalLearnerProfiles,
  certificatesIssued,
  courseRatings,
  courses,
  learningCourseRatings,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { adminLearningInspectionFixture } from '../fakes/admin-learning-inspection'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/** SQL/migrations reais. As provas privadas Auth são dublês declarados, sem matrícula/Study fictícios. */
describe.skipIf(!accessRightsDatabaseUrl)('histórico administrativo nativo por sujeito', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  async function fixture() {
    const f = adminLearningInspectionFixture(),
      subject = f.frame.request.subject
    if (subject.kind !== 'learner_profile') throw new Error('Invalid fixture')
    const db = database.connection.db,
      profileId = subject.profileId,
      courseId = randomUUID(),
      now = f.clock()
    await db
      .insert(canonicalLearnerProfiles)
      .values({ profileId, creatorAccountSnapshotId: f.creator, createdAt: now })
    await db.insert(courses).values({
      id: courseId,
      slug: `history-${courseId}`,
      title: 'Curso atual Kids',
      status: 'published',
      audience: 'kids',
      learner: 'child',
      createdAt: now,
      updatedAt: now,
    })
    const adult = adminLearningInspectionFixture({ kind: 'adult_account', accountId: profileId })
    // O mesmo operador pode escolher os dois namespaces, sem um virar prova do outro.
    const adultFrame = {
      ...adult.frame,
      request: { ...adult.frame.request, actor: f.frame.request.actor },
      operator: f.frame.operator,
    }
    const reader = new DrizzleAdminLearningHistoryReader(db, f.clock)
    return { ...f, db, profileId, courseId, adultFrame, reader, now }
  }
  test('UUID igual e curso atual Kids não misturam avaliações ou certificados de conta e perfil', async () => {
    const f = await fixture()
    const childRating = randomUUID(),
      adultRating = randomUUID()
    await f.db.insert(learningCourseRatings).values([
      {
        id: childRating,
        subjectKind: 'learner_profile',
        subjectId: f.profileId,
        creatorAccountSnapshotId: f.creator,
        courseId: f.courseId,
        ratingHalf: 10,
        comment: 'Opinião da criança',
        feedbackAnswers: null,
        createdAt: f.now,
        updatedAt: f.now,
      },
      {
        id: adultRating,
        subjectKind: 'adult_account',
        subjectId: f.profileId,
        creatorAccountSnapshotId: f.profileId,
        courseId: f.courseId,
        ratingHalf: 6,
        comment: 'Opinião da conta',
        feedbackAnswers: null,
        createdAt: f.now,
        updatedAt: f.now,
      },
    ])
    await f.db.insert(courseRatings).values({
      subjectKind: 'learner_profile',
      id: randomUUID(),
      userId: f.profileId,
      courseId: f.courseId,
      ratingHalf: 8,
      comment: 'Texto legado não atribuído',
      feedbackAnswers: null,
      createdAt: f.now,
      updatedAt: f.now,
    })
    const certBase = {
      userId: f.profileId,
      courseId: f.courseId,
      courseRef: 'curso-antigo',
      courseTitle: 'Título congelado',
      completedAt: f.now,
      issuedAt: f.now,
      revokedAt: null,
      workloadHours: 12,
    }
    await f.db.insert(certificatesIssued).values([
      {
        ...certBase,
        id: randomUUID(),
        subjectKind: 'learner_profile',
        accountId: f.creator,
        serial: randomUUID(),
        studentName: 'Criança sintética',
      },
      {
        ...certBase,
        id: randomUUID(),
        subjectKind: 'adult_account',
        accountId: f.profileId,
        serial: randomUUID(),
        studentName: 'Adulto sintético',
      },
      {
        ...certBase,
        id: randomUUID(),
        subjectKind: null,
        accountId: f.profileId,
        serial: randomUUID(),
        studentName: 'Nome legado não atribuído',
      },
    ])
    const child = await f.reader.ratings(f.frame, {}),
      adult = await f.reader.ratings(f.adultFrame, {})
    expect(child.items.map((row) => row.id)).toEqual([childRating])
    expect(adult.items.map((row) => row.id)).toEqual([adultRating])
    expect(child.legacyState).toBe('classification_pending')
    expect(adult.legacyState).toBe('classification_pending')
    const childCert = await f.reader.certificates(f.frame, {}),
      adultCert = await f.reader.certificates(f.adultFrame, {})
    expect(childCert.items.map((row) => row.studentName)).toEqual(['Criança sintética'])
    expect(adultCert.items.map((row) => row.studentName)).toEqual(['Adulto sintético'])
    expect(childCert.legacyState).toBe('classification_pending')
    // Excluir o curso não apaga nem renomeia o certificado emitido.
    await f.db.delete(courses).where(eq(courses.id, f.courseId))
    expect((await f.reader.certificates(f.frame, {})).items[0]).toMatchObject({
      courseTitle: 'Título congelado',
      workloadHours: 12,
    })
  })
  test('criador A removido não encerra o perfil; proveniência divergente não vira resultado vazio', async () => {
    const f = await fixture(),
      id = randomUUID()
    await f.db.insert(accountDeletionFences).values({ accountId: f.creator, createdAt: f.now })
    await f.db.insert(learningCourseRatings).values({
      id,
      subjectKind: 'learner_profile',
      subjectId: f.profileId,
      creatorAccountSnapshotId: f.creator,
      courseId: f.courseId,
      ratingHalf: 10,
      comment: null,
      feedbackAnswers: null,
      createdAt: f.now,
      updatedAt: f.now,
    })
    expect((await f.reader.ratings(f.frame, {})).items[0]?.id).toBe(id)
    await f.db
      .update(learningCourseRatings)
      .set({ creatorAccountSnapshotId: randomUUID() })
      .where(eq(learningCourseRatings.id, id))
    expect(
      await f.reader.ratings(f.frame, {}).then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
  })
  test('mais de cem avaliações continuam acessíveis por cursor UTC6 e ID', async () => {
    const f = await fixture(),
      ids = Array.from({ length: 101 }, () => randomUUID())
    await f.db.insert(courses).values(
      ids.map((id) => ({
        id,
        slug: `page-${id}`,
        title: 'Curso sintético',
        status: 'published' as const,
        audience: 'kids' as const,
        learner: 'child' as const,
        createdAt: f.now,
        updatedAt: f.now,
      })),
    )
    await f.db.insert(learningCourseRatings).values(
      ids.map((courseId) => ({
        id: randomUUID(),
        subjectKind: 'learner_profile' as const,
        subjectId: f.profileId,
        creatorAccountSnapshotId: f.creator,
        courseId,
        ratingHalf: 10,
        comment: null,
        feedbackAnswers: null,
        createdAt: f.now,
        updatedAt: f.now,
      })),
    )
    const first = await f.reader.ratings(f.frame, {})
    expect(first.items).toHaveLength(100)
    expect(first.nextCursor?.at).toMatch(/\.\d{6}Z$/)
    if (!first.nextCursor) throw new Error('Missing page cursor')
    const last = await f.reader.ratings(f.frame, { after: first.nextCursor })
    expect(last.items).toHaveLength(1)
    expect(last.nextCursor).toBeNull()
    expect(new Set([...first.items, ...last.items].map((row) => row.id)).size).toBe(101)
  })
  test('prazo vencido na espera SQL não devolve fatos privados', async () => {
    const f = await fixture(),
      entered = Promise.withResolvers<void>(),
      gate = Promise.withResolvers<void>()
    const blocker = f.db.transaction(async (tx) => {
      await tx.execute(sql`lock table members.canonical_learner_profiles in access exclusive mode`)
      entered.resolve()
      await gate.promise
    })
    await entered.promise
    const pending = f.reader.ratings(f.frame, {}).then(
      () => null,
      (error: unknown) => error,
    )
    try {
      let waited = false
      for (let i = 0; i < 200; i++) {
        const rows = await f.db.execute(
          sql`select 1 from pg_stat_activity where datname=current_database() and wait_event='relation'`,
        )
        if (rows.length) {
          waited = true
          break
        }
        await Bun.sleep(5)
      }
      expect(waited).toBe(true)
      f.setTime(f.at + 2000)
    } finally {
      gate.resolve()
      await blocker
    }
    expect(await pending).toBeInstanceOf(Error)
  })
})
