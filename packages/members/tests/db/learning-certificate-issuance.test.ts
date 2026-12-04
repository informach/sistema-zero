import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import {
  CertificateNotEligibleError,
  CertificateRevokedError,
} from '../../src/domain/course/course.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { DrizzleLearningCertificateIssuance } from '../../src/infrastructure/persistence/drizzle/learning-certificate-issuance.repository'
import {
  accountDeletionFences,
  certificatesIssued,
  courses,
  gamificationProfiles,
  learningLessonSubjects,
  lessonBlocks,
  lessonCompletions,
  lessonStructures,
  lessons,
  modules,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('P1-02: emissão qualificada e atômica', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const base = Date.parse('2027-01-10T15:00:00Z')
  let now = base
  const clock = () => new Date(now),
    failure = (work: Promise<unknown>) =>
      work.then(
        () => null,
        (error: unknown) => error,
      )
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  async function fixture() {
    now = base
    const db = database.connection.db,
      accountId = randomUUID(),
      courseId = randomUUID(),
      moduleId = randomUUID(),
      firstId = randomUUID(),
      lessonId = randomUUID(),
      blockId = randomUUID(),
      context: LearningStorageContext = {
        kind: 'adult_account',
        accountId,
        executionWindow: {
          checkedAt: clock().toISOString(),
          validUntil: new Date(base + 2000).toISOString(),
        },
      }
    await db.insert(courses).values({
      id: courseId,
      slug: courseId,
      title: 'Curso real',
      audience: 'adult',
      status: 'published',
      version: 3,
      workloadHours: 20,
      createdAt: clock(),
      updatedAt: clock(),
    })
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Unidade', createdAt: clock(), updatedAt: clock() })
    await db.insert(lessons).values([
      {
        id: firstId,
        moduleId,
        courseId,
        slug: 'primeira',
        title: 'Primeira',
        sortOrder: 0,
        isPublished: true,
        createdAt: clock(),
        updatedAt: clock(),
      },
      {
        id: lessonId,
        moduleId,
        courseId,
        slug: 'certificado',
        title: 'Certificado',
        sortOrder: 1,
        isPublished: true,
        createdAt: clock(),
        updatedAt: clock(),
      },
    ])
    await db.insert(lessonBlocks).values({
      id: blockId,
      lessonId,
      kind: 'certificate',
      content: { kind: 'certificate', title: 'Parabéns' },
    })
    await db.insert(learningLessonSubjects).values({
      subjectKind: 'adult_account',
      subjectId: accountId,
      creatorAccountSnapshotId: accountId,
      lessonId: firstId,
      createdAt: clock(),
    })
    const target = { courseId, courseVersion: 3, lessonId, blockId },
      repo = new DrizzleLearningCertificateIssuance(db, clock),
      command = () => ({
        ...target,
        id: randomUUID(),
        serial: randomUUID(),
        studentName: 'Nome confirmado',
      })
    return { db, accountId, firstId, courseId, lessonId, blockId, target, context, repo, command }
  }
  test('requisitos e emissão pertencem ao mesmo sujeito; duas abas não duplicam registro, conclusão ou prêmio', async () => {
    const f = await fixture()
    expect((await f.repo.inspect(f.context, f.target)).eligible).toBe(false)
    expect(await failure(f.repo.issue(f.context, f.command()))).toBeInstanceOf(
      CertificateNotEligibleError,
    )
    expect(await f.db.select().from(certificatesIssued)).toHaveLength(0)
    await f.db.insert(lessonCompletions).values({
      id: randomUUID(),
      userId: f.accountId,
      subjectKind: 'adult_account',
      courseId: f.courseId,
      lessonId: f.firstId,
      completedAt: clock(),
    })
    expect((await f.repo.inspect(f.context, f.target)).eligible).toBe(true)
    const [a, b] = await Promise.all([
      f.repo.issue(f.context, f.command()),
      f.repo.issue(f.context, f.command()),
    ])
    expect(a.certificate.id).toBe(b.certificate.id)
    expect(
      await f.db
        .select()
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.userId, f.accountId),
            eq(xpEvents.sourceType, 'lesson_complete'),
            eq(xpEvents.sourceId, f.lessonId),
          ),
        ),
    ).toHaveLength(1)
    expect(
      await f.db
        .select()
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.userId, f.accountId),
            eq(xpEvents.sourceType, 'course_complete'),
            eq(xpEvents.sourceId, f.courseId),
          ),
        ),
    ).toHaveLength(1)
    const replay = await f.repo.issue(f.context, { ...f.command(), studentName: 'Nome posterior' })
    expect(replay.certificate.studentName).toBe('Nome confirmado')
    expect(
      await f.db
        .select()
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.userId, f.accountId),
            eq(xpEvents.sourceType, 'lesson_complete'),
            eq(xpEvents.sourceId, f.lessonId),
          ),
        ),
    ).toHaveLength(1)
    expect(
      await f.db
        .select()
        .from(lessonCompletions)
        .where(
          and(
            eq(lessonCompletions.userId, f.accountId),
            eq(lessonCompletions.lessonId, f.lessonId),
          ),
        ),
    ).toHaveLength(1)
    await f.db
      .update(certificatesIssued)
      .set({ revokedAt: clock() })
      .where(eq(certificatesIssued.id, a.certificate.id))
    expect(await failure(f.repo.issue(f.context, f.command()))).toBeInstanceOf(
      CertificateRevokedError,
    )
  })
  test('emissão em aula de partes satisfaz só o certificado e não fabrica conclusão da aula', async () => {
    const f = await fixture(),
      section = {
        ...defaultLessonSection(randomUUID(), 'Parte do certificado', [f.blockId]),
        completion: { version: 1 as const, blockIds: [f.blockId] },
      }
    await f.db
      .insert(lessonStructures)
      .values({ lessonId: f.lessonId, revision: randomUUID(), sections: [section] })
    await f.db.insert(lessonCompletions).values({
      id: randomUUID(),
      userId: f.accountId,
      subjectKind: 'adult_account',
      courseId: f.courseId,
      lessonId: f.firstId,
      completedAt: clock(),
    })
    const result = await f.repo.issue(f.context, f.command())
    expect(result.certificate.courseId).toBe(f.courseId)
    expect(await f.db.select().from(xpEvents).where(eq(xpEvents.userId, f.accountId))).toHaveLength(
      0,
    )
    expect(
      await f.db
        .select()
        .from(lessonCompletions)
        .where(
          and(
            eq(lessonCompletions.userId, f.accountId),
            eq(lessonCompletions.lessonId, f.lessonId),
          ),
        ),
    ).toHaveLength(0)
  })
  test('expiração real durante INSERT desfaz certificado, binding e conclusão antes do commit', async () => {
    const f = await fixture(),
      lock = `certificate:${randomUUID()}`,
      command = f.command(),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await f.db.insert(lessonCompletions).values({
      id: randomUUID(),
      userId: f.accountId,
      subjectKind: 'adult_account',
      courseId: f.courseId,
      lessonId: f.firstId,
      completedAt: clock(),
    })
    await database.connection.sql.unsafe(
      `create function members.certificate_wait() returns trigger language plpgsql as $$ begin if NEW.id='${command.id}'::uuid then perform pg_advisory_xact_lock(hashtextextended('${lock}',0)); end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      'create trigger certificate_wait before insert on members.certificates_issued for each row execute function members.certificate_wait()',
    )
    const blocker = f.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      entered.resolve()
      await release.promise
    })
    await entered.promise
    const pending = failure(f.repo.issue(f.context, command))
    try {
      const deadline = Date.now() + 1500
      while (true) {
        const [row] = await f.db.execute<{ blocked: boolean }>(
          sql`select exists(select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and query like '%certificates_issued%') as blocked`,
        )
        if (row?.blocked) break
        if (Date.now() >= deadline)
          throw new Error('INSERT do certificado não atingiu a barreira SQL.')
        await new Promise<void>((resolve) => setImmediate(resolve))
      }
      now = base + 2000
      release.resolve()
      await blocker
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
      expect(
        await f.db.select().from(certificatesIssued).where(eq(certificatesIssued.id, command.id)),
      ).toHaveLength(0)
      expect(
        await f.db
          .select()
          .from(learningLessonSubjects)
          .where(
            and(
              eq(learningLessonSubjects.subjectId, f.accountId),
              eq(learningLessonSubjects.lessonId, f.lessonId),
            ),
          ),
      ).toHaveLength(0)
      expect(
        await f.db
          .select()
          .from(lessonCompletions)
          .where(
            and(
              eq(lessonCompletions.userId, f.accountId),
              eq(lessonCompletions.lessonId, f.lessonId),
            ),
          ),
      ).toHaveLength(0)
      expect(
        await f.db.select().from(xpEvents).where(eq(xpEvents.userId, f.accountId)),
      ).toHaveLength(0)
    } finally {
      release.resolve()
      await blocker
      await pending
      now = base
    }
  })
  test('falha no prêmio SQL reverte também certificado e conclusão; retry produz a conquista completa uma única vez', async () => {
    const f = await fixture()
    await f.db.insert(lessonCompletions).values({
      id: randomUUID(),
      userId: f.accountId,
      subjectKind: 'adult_account',
      courseId: f.courseId,
      lessonId: f.firstId,
      completedAt: clock(),
    })
    await database.connection.sql.unsafe(
      `create function members.certificate_award_fail() returns trigger language plpgsql as $$ begin if NEW.user_id='${f.accountId}'::uuid then raise exception 'falha sintética de prêmio' using errcode='23514'; end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      'create trigger certificate_award_fail before insert on members.xp_events for each row execute function members.certificate_award_fail()',
    )
    const command = f.command()
    try {
      expect((await failure(f.repo.issue(f.context, command))) === null).toBe(false)
      expect(
        await f.db.select().from(certificatesIssued).where(eq(certificatesIssued.id, command.id)),
      ).toHaveLength(0)
      expect(
        await f.db
          .select()
          .from(lessonCompletions)
          .where(
            and(
              eq(lessonCompletions.userId, f.accountId),
              eq(lessonCompletions.lessonId, f.lessonId),
            ),
          ),
      ).toHaveLength(0)
      expect(
        await f.db.select().from(xpEvents).where(eq(xpEvents.userId, f.accountId)),
      ).toHaveLength(0)
      expect(
        await f.db
          .select()
          .from(gamificationProfiles)
          .where(eq(gamificationProfiles.userId, f.accountId)),
      ).toHaveLength(0)
    } finally {
      await database.connection.sql.unsafe(
        'drop trigger certificate_award_fail on members.xp_events',
      )
      await database.connection.sql.unsafe('drop function members.certificate_award_fail()')
    }
    expect((await f.repo.issue(f.context, command)).certificate.id).toBe(command.id)
    expect(
      await f.db
        .select()
        .from(xpEvents)
        .where(and(eq(xpEvents.userId, f.accountId), eq(xpEvents.sourceType, 'lesson_complete'))),
    ).toHaveLength(1)
    expect(
      (
        await f.db
          .select()
          .from(gamificationProfiles)
          .where(eq(gamificationProfiles.userId, f.accountId))
      )[0]?.accountId,
    ).toBe(f.accountId)
  })
  test('premiação infantil conserva criador histórico removido sem usar cerca adulta para autorizar ou eliminar a criança', async () => {
    const f = await fixture(),
      creator = randomUUID(),
      authorizer = randomUUID(),
      sessionId = randomUUID(),
      context: LearningStorageContext = {
        kind: 'learner_profile',
        scope: {
          state: 'resolved',
          actor: { userId: authorizer, profileId: f.accountId, sessionId },
          identity: {
            kind: 'learner_profile',
            profileId: f.accountId,
            creatorAccountSnapshotId: creator,
          },
          authorizationVersion: 2,
          verifiedActor: {
            kind: 'learner',
            actorId: authorizer,
            effectiveProfileId: f.accountId,
            sessionId,
            familyId: null,
            supportCaseId: null,
            authorizationVersion: 2,
          },
          checkedAt: clock().toISOString(),
          validUntil: new Date(base + 2000).toISOString(),
        },
      }
    await f.db
      .update(courses)
      .set({ audience: 'kids', modality: 'live' })
      .where(eq(courses.id, f.courseId))
    await f.db
      .update(learningLessonSubjects)
      .set({ subjectKind: 'learner_profile', creatorAccountSnapshotId: creator })
      .where(
        and(
          eq(learningLessonSubjects.subjectId, f.accountId),
          eq(learningLessonSubjects.lessonId, f.firstId),
        ),
      )
    await f.db.insert(accountDeletionFences).values({ accountId: creator, createdAt: clock() })
    await f.db.insert(lessonCompletions).values({
      id: randomUUID(),
      userId: f.accountId,
      subjectKind: 'learner_profile',
      courseId: f.courseId,
      lessonId: f.firstId,
      completedAt: clock(),
    })
    const result = await f.repo.issue(context, f.command())
    expect(result.certificate.courseId).toBe(f.courseId)
    expect(
      await f.db
        .select()
        .from(xpEvents)
        .where(
          and(
            eq(xpEvents.userId, f.accountId),
            eq(xpEvents.audience, 'kids'),
            eq(xpEvents.sourceType, 'lesson_complete'),
          ),
        ),
    ).toHaveLength(1)
    expect(
      (
        await f.db
          .select()
          .from(gamificationProfiles)
          .where(
            and(
              eq(gamificationProfiles.userId, f.accountId),
              eq(gamificationProfiles.audience, 'kids'),
            ),
          )
      )[0]?.accountId,
    ).toBe(creator)
  })
})
