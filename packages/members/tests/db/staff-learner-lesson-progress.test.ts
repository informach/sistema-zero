import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  defaultLessonSection,
  type PintaLessonDelivery,
  pintaLessonDeliveryKey,
} from '@sistemazero/core/learning'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { eq } from 'drizzle-orm'
import { observationFixture } from '../../../core/tests/fixtures/pedagogical-observation'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { LearnerProfileConflictError } from '../../src/domain/learning/learner-profile.errors'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleLearningSectionFactsReader } from '../../src/infrastructure/persistence/drizzle/learning-section-facts.reader'
import {
  canonicalLearnerProfiles,
  courses,
  learningConversations,
  learningLessonSubjects,
  lessonCompletions,
  lessonEvidence,
  lessonNavigation,
  lessonSectionProgress,
  lessonStructures,
  lessons,
  modules,
  pedagogicalObservations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStaffLearnerLessonProgressReader } from '../../src/infrastructure/persistence/drizzle/staff-learner-lesson-progress.reader'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('P1-02: progresso privado pela conversa factual', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const instant = Date.parse('2027-01-10T15:00:00Z'),
    clock = () => new Date(instant),
    actor = { userId: randomUUID(), sessionId: randomUUID() },
    profileId = randomUUID(),
    creator = randomUUID(),
    courseId = randomUUID(),
    lessonId = randomUUID(),
    conversationId = randomUUID(),
    sectionId = randomUUID(),
    target = {
      subject: { kind: 'learner_profile' as const, profileId },
      scope: { audience: 'kids' as const, scopeKey: 'profile' },
    }
  const proof = (): ResolvedStaffConversationAuthorization => ({
    state: 'resolved',
    request: { actor, action: 'read' },
    role: 'staff',
    userVersion: 1,
    checkedAt: clock().toISOString(),
    validUntil: new Date(instant + 2000).toISOString(),
  })
  const failure = (work: Promise<unknown>) =>
    work.then(
      () => null,
      (error: unknown) => error,
    )
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const db = database.connection.db,
      at = clock(),
      moduleId = randomUUID()
    await activateEmptyConversationSourceFixture(db, clock)
    await db
      .insert(canonicalLearnerProfiles)
      .values({ profileId, creatorAccountSnapshotId: creator, createdAt: at })
    await db.insert(courses).values({
      id: courseId,
      slug: courseId,
      title: 'Curso real de ensaio',
      audience: 'kids',
      status: 'published',
      createdAt: at,
      updatedAt: at,
    })
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Unidade', createdAt: at, updatedAt: at })
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId,
      slug: 'fase',
      title: 'Fase',
      createdAt: at,
      updatedAt: at,
    })
    await db.insert(learningLessonSubjects).values({
      subjectKind: 'learner_profile' as const,
      subjectId: profileId,
      creatorAccountSnapshotId: creator,
      lessonId,
      createdAt: at,
    })
    await db.insert(lessonNavigation).values({
      userId: profileId,
      subjectKind: 'learner_profile' as const,
      accountId: creator,
      lessonId,
      sectionId,
      updatedAt: at,
    })
    await db.insert(learningConversations).values({
      id: conversationId,
      subjectKind: 'learner_profile' as const,
      subjectId: profileId,
      creatorAccountSnapshotId: creator,
      audience: 'kids',
      scopeKey: 'profile',
      contextType: 'lesson_section',
      contextRef: sectionId,
      courseId,
      lessonId,
      title: 'Ajuda na fase',
      workflowStatus: 'waiting_teacher',
      lastMessageSequence: 0,
      studentReadSequence: 0,
      lastMessageAt: at,
      createdAt: at,
    })
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  test('obtém aula e progresso do cabeçalho sem StudySID nem conta pagadora', async () => {
    const reader = new DrizzleStaffLearnerLessonProgressReader(database.connection.db, clock)
    expect(await reader.read(proof(), target, conversationId)).toEqual({
      lessonId,
      progress: { sectionId, blocks: [] },
    })
  })
  test('observações: CAS concorrente, reenvio e bloqueio do outro aluno', async () => {
    const reader = new DrizzleStaffLearnerLessonProgressReader(database.connection.db, clock)
    const write = { ...proof(), request: { ...proof().request, action: 'reply' as const } }
    const command = {
      id: randomUUID(),
      expectedRevision: 0,
      observation: observationFixture(),
      correctionReason: '',
    }
    const first = await reader.saveObservation(write, target, conversationId, command)
    expect(first.history[0]).toMatchObject({ revision: 1, createdBy: actor.userId })
    expect(
      (await reader.saveObservation(write, target, conversationId, command)).history,
    ).toHaveLength(1)
    const revised = {
      ...command,
      expectedRevision: 1,
      correctionReason: 'Ajustei o contexto observado na tarefa.',
    }
    const results = await Promise.allSettled([
      reader.saveObservation(write, target, conversationId, {
        ...revised,
        observation: {
          ...command.observation,
          action: 'Escolheu e explicou a nova sequência com clareza.',
        },
      }),
      reader.saveObservation(write, target, conversationId, {
        ...revised,
        observation: {
          ...command.observation,
          action: 'Explicou outra sequência enquanto outra pessoa operou.',
        },
      }),
    ])
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find((r) => r.status === 'rejected')
    expect(rejected?.status === 'rejected' ? rejected.reason : null).toBeInstanceOf(
      LearningConflictError,
    )
    expect((await reader.observations(proof(), target, conversationId)).history).toHaveLength(2)
    expect(
      await failure(
        database.connection.db
          .update(pedagogicalObservations)
          .set({ record: first.history[0]! })
          .where(eq(pedagogicalObservations.id, command.id)),
      ),
    ).not.toBeNull()
    const deletedProfileId = randomUUID(),
      deletedConversationId = randomUUID(),
      deletedTarget = {
        ...target,
        subject: { kind: 'learner_profile' as const, profileId: deletedProfileId },
      }
    await database.connection.db.insert(canonicalLearnerProfiles).values({
      profileId: deletedProfileId,
      creatorAccountSnapshotId: creator,
      createdAt: clock(),
      deletedAt: clock(),
    })
    const [source] = await database.connection.db
      .select()
      .from(learningConversations)
      .where(eq(learningConversations.id, conversationId))
    await database.connection.db
      .insert(learningConversations)
      .values({ ...source!, id: deletedConversationId, subjectId: deletedProfileId })
    expect(
      await failure(reader.observations(proof(), deletedTarget, deletedConversationId)),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      await failure(
        reader.saveObservation(write, deletedTarget, deletedConversationId, {
          ...command,
          id: randomUUID(),
        }),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
    await expect(
      reader.observations(
        proof(),
        { ...target, subject: { kind: 'learner_profile', profileId: randomUUID() } },
        conversationId,
      ),
    ).rejects.toThrow()
    await expect(reader.saveObservation(proof(), target, conversationId, revised)).rejects.toThrow()
  })
  test('não aceita outro sujeito ou conversa geral como alvo privado de aula', async () => {
    const db = database.connection.db,
      reader = new DrizzleStaffLearnerLessonProgressReader(db, clock)
    const other = randomUUID()
    await db
      .insert(canonicalLearnerProfiles)
      .values({ profileId: other, creatorAccountSnapshotId: creator, createdAt: clock() })
    expect(
      await failure(
        reader.read(
          proof(),
          { ...target, subject: { kind: 'learner_profile', profileId: other } },
          conversationId,
        ),
      ),
    ).toBeInstanceOf(ContentNotFoundError)
    const general = randomUUID()
    await db.insert(learningConversations).values({
      id: general,
      subjectKind: 'learner_profile' as const,
      subjectId: profileId,
      creatorAccountSnapshotId: creator,
      audience: 'kids',
      scopeKey: 'profile',
      contextType: 'general',
      contextRef: null,
      courseId: null,
      lessonId: null,
      workflowStatus: 'waiting_teacher',
      lastMessageSequence: 0,
      studentReadSequence: 0,
      lastMessageAt: clock(),
      createdAt: clock(),
    })
    expect(await failure(reader.read(proof(), target, general))).toBeInstanceOf(
      ContentNotFoundError,
    )
  })
  test('janela original vencida não é renovada pelo leitor', async () => {
    const reader = new DrizzleStaffLearnerLessonProgressReader(
      database.connection.db,
      () => new Date(instant + 2000),
    )
    expect(await failure(reader.read(proof(), target, conversationId))).toBeInstanceOf(
      StaffConversationAuthorityUnavailableError,
    )
  })
  test('relatório preserva seções, marcos e evidências paginadas sem gravar progresso, inclusive após retag', async () => {
    const db = database.connection.db,
      reader = new DrizzleStaffLearnerLessonProgressReader(db, clock),
      revision = randomUUID(),
      milestoneRevision = 'a'.repeat(32)
    await db
      .insert(lessonStructures)
      .values({ lessonId, revision, sections: [defaultLessonSection(sectionId, 'Parte real', [])] })
    await db.insert(lessonSectionProgress).values({
      userId: profileId,
      subjectKind: 'learner_profile' as const,
      accountId: creator,
      lessonId,
      sectionId,
      revision: milestoneRevision,
      completedAt: clock(),
      projectPassed: false,
    })
    const records = Array.from({ length: 101 }, (_, index) => ({
      id: randomUUID(),
      userId: profileId,
      subjectKind: 'learner_profile' as const,
      accountId: creator,
      lessonId,
      kind: 'platform_action' as const,
      blockId: null,
      sectionId,
      revision: milestoneRevision,
      payload: {
        sectionTitle: `Fato ${index}`,
        internalAnswer: 'Dado somente do detalhe autorizado',
      },
      createdAt: clock(),
    }))
    await db.insert(lessonEvidence).values(records)
    await db
      .update(courses)
      .set({ audience: 'adult', status: 'draft' })
      .where(eq(courses.id, courseId))
    await db.update(lessons).set({ isPublished: false }).where(eq(lessons.id, lessonId))
    const report = await reader.report(proof(), target, conversationId)
    expect(report.sections.map((item) => item.title)).toEqual(['Parte real'])
    expect(report.sectionId).toBe(sectionId)
    expect(report.milestones?.[0]?.revision).toBe(milestoneRevision)
    expect(report.evidence).toHaveLength(100)
    expect(report.evidenceNextCursor === null).toBe(false)
    expect(JSON.stringify(report).includes('internalAnswer')).toBe(false)
    const next = await reader.report(
      proof(),
      target,
      conversationId,
      report.evidenceNextCursor ?? undefined,
    )
    expect(next.evidence).toHaveLength(1)
    expect(next.evidenceNextCursor).toBeNull()
    expect(
      new Set([...(report.evidence ?? []), ...(next.evidence ?? [])].map((item) => item.id)).size,
    ).toBe(101)
    expect(
      (await reader.evidence(proof(), target, conversationId, records[0]!.id)).payload,
    ).toEqual(records[0]!.payload)
    expect(await db.select().from(lessonSectionProgress)).toHaveLength(1)
    expect(await db.select().from(lessonCompletions)).toHaveLength(0)
    const lesson = await new DrizzleCourseRepository(db).findLessonWithContent(lessonId)
    if (!lesson) throw new Error('Aula de ensaio ausente.')
    const context = { kind: 'adult_account' as const, accountId: profileId }
    expect(
      (await failure(new DrizzleLearningSectionFactsReader(db, clock).read(context, lesson))) ===
        null,
    ).toBe(false)
  })
  test('Pinta da evidência conserva a cópia congelada após remoção do bloco e rejeita referência de outro sujeito', async () => {
    const db = database.connection.db,
      reader = new DrizzleStaffLearnerLessonProgressReader(db, clock),
      evidenceId = randomUUID(),
      blockId = randomUUID(),
      requestId = randomUUID(),
      copyGeneration = randomUUID(),
      snapshot: PintaLessonDelivery = {
        kind: 'pinta-lesson-delivery',
        version: 1,
        requestId,
        copyGeneration,
        blockRevision: 'r1',
        source: {
          itemId: blockId,
          revision: 1,
          formatVersion: 8,
          storageKey: pintaLessonDeliveryKey(profileId, blockId, requestId, copyGeneration),
        },
      }
    await db.insert(lessonEvidence).values({
      id: evidenceId,
      userId: profileId,
      subjectKind: 'learner_profile' as const,
      accountId: creator,
      lessonId,
      kind: 'studio',
      blockId: null,
      sectionId,
      revision: 'b'.repeat(32),
      payload: { project: snapshot },
      createdAt: clock(),
    })
    const result = await reader.pintaEvidence(proof(), target, conversationId, evidenceId)
    expect(result.owner).toEqual({ userId: profileId, blockId })
    expect(result.snapshot).toEqual(snapshot)
    expect(result.validUntil).toBe(new Date(instant + 2000).toISOString())
    await db
      .update(lessonEvidence)
      .set({
        payload: {
          project: {
            ...snapshot,
            source: {
              ...snapshot.source,
              storageKey: pintaLessonDeliveryKey(randomUUID(), blockId, requestId, copyGeneration),
            },
          },
        },
      })
      .where(eq(lessonEvidence.id, evidenceId))
    expect(
      await failure(reader.pintaEvidence(proof(), target, conversationId, evidenceId)),
    ).toBeInstanceOf(ContentNotFoundError)
  })
})
