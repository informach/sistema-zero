import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalStaffRecipientDirectorySnapshot,
  type ResolvedStaffConversationAuthorization,
  type StaffRecipientDirectory,
} from '@sistemazero/core/staff'
import { eq } from 'drizzle-orm'
import {
  learningConversationMessages,
  learningConversations,
  learningLessonSubjects,
  studioSubmissions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStaffConversationRepository } from '../../src/infrastructure/persistence/drizzle/staff-conversation.repository'
import { DrizzleSystemTeamConversationTargetReader } from '../../src/infrastructure/persistence/drizzle/system-team-conversation-target.reader'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { seedStaffLearningSubmission } from '../support/staff-learning-submission-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('P1-02: âncora factual do envio para a conversa', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const base = Date.parse('2027-01-10T15:00:00Z'),
    clock = () => new Date(base),
    actor = { userId: randomUUID(), sessionId: randomUUID() },
    proof = (action: 'read' | 'reply' = 'read'): ResolvedStaffConversationAuthorization => ({
      state: 'resolved',
      request: { actor, action },
      role: 'staff',
      userVersion: 1,
      checkedAt: clock().toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    })
  const code = (work: Promise<unknown>) =>
    work.then(
      () => null,
      (error: unknown) =>
        error && typeof error === 'object' && 'code' in error ? error.code : null,
    )
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await activateEmptyConversationSourceFixture(database.connection.db, clock)
  }, 60_000)
  afterAll(async () => database?.close())
  test('UUID adulto igual conserva o binding infantil, sem inferência pela audiência', async () => {
    const db = database.connection.db,
      f = await seedStaffLearningSubmission(db, clock, true),
      reader = new DrizzleSystemTeamConversationTargetReader(db, clock)
    // Jornada única: o tipo do sujeito entra na chave do vínculo da aula (0267, continuidade
    // 9392f3b039; README da Escola, J2 e C2b "Revisão"). A conta adulta com o mesmo UUID tem o
    // próprio vínculo explícito, e ele não muda o dono da entrega infantil.
    const coexists = await db
      .insert(learningLessonSubjects)
      .values({
        subjectKind: 'adult_account',
        subjectId: f.profileId,
        creatorAccountSnapshotId: f.profileId,
        lessonId: f.lessonId,
        createdAt: clock(),
      })
      .then(
        () => true,
        () => false,
      )
    expect(coexists).toBe(true)
    expect(await reader.bySubmission(proof(), { userId: f.profileId, blockId: f.blockId })).toEqual(
      {
        target: {
          subject: { kind: 'learner_profile', profileId: f.profileId },
          scope: { audience: 'kids', scopeKey: 'profile' },
        },
        metadata: f.metadata,
      },
    )
  })
  test('cabeçalho de outra aula não recebe retorno do envio atual nem deixa mensagem órfã', async () => {
    const db = database.connection.db,
      f = await seedStaffLearningSubmission(db, clock),
      reader = new DrizzleSystemTeamConversationTargetReader(db, clock),
      source = await reader.bySubmission(proof(), { userId: f.profileId, blockId: f.blockId }),
      id = randomUUID()
    await db.insert(learningConversations).values({
      id,
      subjectKind: 'learner_profile',
      subjectId: f.profileId,
      creatorAccountSnapshotId: f.creator,
      audience: 'kids',
      scopeKey: 'profile',
      contextType: 'studio_submission',
      contextRef: f.blockId,
      courseId: f.courseId,
      lessonId: randomUUID(),
      title: 'Cabeçalho histórico divergente',
      workflowStatus: 'waiting_teacher',
      lastMessageSequence: 0,
      studentReadSequence: 0,
      lastMessageAt: clock(),
      createdAt: clock(),
    })
    const records = [
        {
          profileId: f.profileId,
          profile: {
            profileId: f.profileId,
            creatorAccountSnapshotId: f.creator,
            displayName: 'Lia',
            status: 'active' as const,
            admissionState: 'ready' as const,
            detailsVersion: 1,
            createdAt: '2026-11-29T00:00:00.123456Z',
            custody: { kind: 'family_account' as const, familyId: randomUUID() },
            familyState: 'active' as const,
          },
        },
      ],
      page = { total: 1, nextCursor: null },
      directory: StaffRecipientDirectory = {
        source: 'staff-recipient-directory-v1',
        request: { actor, query: { kind: 'select', profileIds: [f.profileId] } },
        operator: proof(),
        records,
        page,
        snapshotHash: sha256Hex(canonicalStaffRecipientDirectorySnapshot({ records, page })),
      }
    expect(
      await code(
        new DrizzleStaffConversationRepository(db, clock).startForSubmission(
          proof('reply'),
          source.target,
          directory,
          {
            id: randomUUID(),
            userId: f.profileId,
            blockId: f.blockId,
            body: 'Minha orientação',
            authorName: 'Equipe',
          },
        ),
      ),
    ).toBe('LEARNING_CONFLICT')
    expect(
      await db
        .select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.conversationId, id)),
    ).toHaveLength(0)
  })
  test('ausência de binding, origem nula e origem divergente não adotam o envio', async () => {
    const db = database.connection.db,
      reader = new DrizzleSystemTeamConversationTargetReader(db, clock)
    for (const variant of ['missing', 'null', 'divergent'] as const) {
      const f = await seedStaffLearningSubmission(db, clock)
      if (variant === 'missing')
        await db
          .delete(learningLessonSubjects)
          .where(eq(learningLessonSubjects.lessonId, f.lessonId))
      else
        await db
          .update(studioSubmissions)
          .set({ accountId: variant === 'null' ? null : randomUUID() })
          .where(eq(studioSubmissions.id, f.submissionId))
      expect(
        await code(reader.bySubmission(proof(), { userId: f.profileId, blockId: f.blockId })),
      ).toBe(
        variant === 'divergent' ? 'LEARNING_CONFLICT' : 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED',
      )
    }
  })
})
