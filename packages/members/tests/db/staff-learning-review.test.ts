import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { PintaLessonDelivery } from '@sistemazero/core/learning'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { eq, sql } from 'drizzle-orm'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import {
  canonicalLearnerProfiles,
  courses,
  learningConversations,
  learningLessonSubjects,
  lessonBlocks,
  lessons,
  modules,
  studioSubmissions,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStaffLearningReviewRepository } from '../../src/infrastructure/persistence/drizzle/staff-learning-review.repository'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('P1-02: visualizador e revisão pela conversa', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  const base = Date.parse('2027-01-10T15:00:00Z'),
    actor = { userId: randomUUID(), sessionId: randomUUID() }
  let now = base
  const clock = () => new Date(now),
    proof = (action: 'read' | 'reply' = 'read'): ResolvedStaffConversationAuthorization => ({
      state: 'resolved',
      request: { actor, action },
      role: 'staff',
      userVersion: 1,
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    })
  const failure = (work: Promise<unknown>) =>
    work.then(
      () => null,
      (error: unknown) => error,
    )
  async function fixture() {
    now = base
    const db = database.connection.db,
      profileId = randomUUID(),
      creator = randomUUID(),
      courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      blockId = randomUUID(),
      conversationId = randomUUID(),
      submissionId = randomUUID(),
      target = {
        subject: { kind: 'learner_profile' as const, profileId },
        scope: { audience: 'kids' as const, scopeKey: 'profile' },
      },
      repo = new DrizzleStaffLearningReviewRepository(db, clock)
    await db
      .insert(canonicalLearnerProfiles)
      .values({ profileId, creatorAccountSnapshotId: creator, createdAt: clock() })
    await db.insert(courses).values({
      id: courseId,
      slug: courseId,
      title: 'Curso',
      audience: 'kids',
      status: 'published',
      createdAt: clock(),
      updatedAt: clock(),
    })
    await db
      .insert(modules)
      .values({ id: moduleId, courseId, title: 'Unidade', createdAt: clock(), updatedAt: clock() })
    await db.insert(lessons).values({
      id: lessonId,
      moduleId,
      courseId,
      slug: 'fase',
      title: 'Fase',
      createdAt: clock(),
      updatedAt: clock(),
    })
    await db.insert(lessonBlocks).values({
      id: blockId,
      lessonId,
      kind: 'studio',
      content: { kind: 'studio', initialProject: {} },
    })
    await db.insert(learningLessonSubjects).values({
      subjectKind: 'learner_profile',
      subjectId: profileId,
      creatorAccountSnapshotId: creator,
      lessonId,
      createdAt: clock(),
    })
    await db.insert(studioSubmissions).values({
      id: submissionId,
      userId: profileId,
      subjectKind: 'learner_profile',
      accountId: creator,
      courseId,
      lessonId,
      blockId,
      project: { name: 'Atual' },
      submittedAt: new Date(base - 1000),
      previousProject: { name: 'Anterior' },
      previousSubmittedAt: new Date(base - 2000),
      message: 'Meu recado',
      messageSpoken: true,
      contentFingerprint: 'fingerprint',
    })
    await db.insert(learningConversations).values({
      id: conversationId,
      subjectKind: 'learner_profile',
      subjectId: profileId,
      creatorAccountSnapshotId: creator,
      audience: 'kids',
      scopeKey: 'profile',
      contextType: 'studio_submission',
      contextRef: blockId,
      courseId,
      lessonId,
      workflowStatus: 'waiting_teacher',
      lastMessageSequence: 0,
      studentReadSequence: 0,
      createdAt: clock(),
      lastMessageAt: clock(),
    })
    return {
      db,
      repo,
      target,
      profileId,
      creator,
      courseId,
      lessonId,
      blockId,
      conversationId,
      submissionId,
    }
  }
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    await activateEmptyConversationSourceFixture(database.connection.db, clock)
  }, 60_000)
  afterAll(async () => {
    await database?.close()
  })
  test('current/previous vêm do vínculo persistido e restauração CAS concorrente não troca duas vezes', async () => {
    const f = await fixture(),
      current = await f.repo.current(proof(), f.target, f.conversationId),
      previous = await f.repo.previous(proof(), f.target, f.conversationId)
    expect(current.project).toEqual({ name: 'Atual' })
    expect(previous.project).toEqual({ name: 'Anterior' })
    const results = await Promise.allSettled([
      f.repo.restore(proof('reply'), f.target, f.conversationId, current.revision),
      f.repo.restore(proof('reply'), f.target, f.conversationId, current.revision),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const rejected = results.find((result) => result.status === 'rejected')
    expect(
      rejected?.status === 'rejected' && rejected.reason instanceof LearningConflictError,
    ).toBe(true)
    const restored = await f.repo.current(proof(), f.target, f.conversationId)
    expect(restored.project).toEqual({ name: 'Anterior' })
    expect(restored.message).toBe('Meu recado')
    expect(restored.messageSpoken).toBe(true)
    expect((await f.repo.previous(proof(), f.target, f.conversationId)).project).toEqual({
      name: 'Atual',
    })
  })
  test('adulto UUID igual, outro alvo e cabeçalho divergente não leem nem revisam a entrega infantil', async () => {
    const f = await fixture(),
      adult = {
        subject: { kind: 'adult_account' as const, accountId: f.profileId },
        scope: { audience: 'kids' as const, scopeKey: 'profile' },
      }
    expect(await failure(f.repo.current(proof(), adult, f.conversationId))).toBeInstanceOf(
      ContentNotFoundError,
    )
    await f.db
      .update(learningConversations)
      .set({ lessonId: randomUUID() })
      .where(eq(learningConversations.id, f.conversationId))
    expect(await failure(f.repo.current(proof(), f.target, f.conversationId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      (
        await f.db.select().from(studioSubmissions).where(eq(studioSubmissions.id, f.submissionId))
      )[0]?.reviewedAt,
    ).toBeNull()
  })
  test('CAS conserva microssegundos e revisão não carimba um reenvio posterior', async () => {
    const f = await fixture(),
      first = await f.repo.current(proof(), f.target, f.conversationId)
    await f.db.execute(
      sql`update ${studioSubmissions} set submitted_at=submitted_at+interval '1 microsecond' where id=${f.submissionId}::uuid`,
    )
    const next = await f.repo.current(proof(), f.target, f.conversationId)
    expect(next.submittedAt.getTime()).toBe(first.submittedAt.getTime())
    expect(next.revision === first.revision).toBe(false)
    expect(
      await failure(
        f.repo.markReviewed(proof('reply'), f.target, f.conversationId, {
          expectedRevision: first.revision,
          reviewed: true,
        }),
      ),
    ).toBeInstanceOf(LearningConflictError)
    const reviewed = await f.repo.markReviewed(proof('reply'), f.target, f.conversationId, {
      expectedRevision: next.revision,
      reviewed: true,
    })
    expect(reviewed.reviewedAt).toEqual(clock())
    const cleared = await f.repo.markReviewed(proof('reply'), f.target, f.conversationId, {
      expectedRevision: reviewed.revision,
      reviewed: false,
    })
    expect(cleared.reviewedAt).toBeNull()
  })
  test('mídia Pinta atual/anterior usa dono real e recusa snapshot de outro perfil', async () => {
    const f = await fixture(),
      requestId = randomUUID(),
      copyGeneration = randomUUID(),
      snapshot: PintaLessonDelivery = {
        kind: 'pinta-lesson-delivery',
        version: 1,
        requestId,
        copyGeneration,
        blockRevision: 'r1',
        source: {
          itemId: f.blockId,
          revision: 1,
          formatVersion: 8,
          storageKey: pintaLessonDeliveryKey(f.profileId, f.blockId, requestId, copyGeneration),
        },
      }
    await f.db
      .update(studioSubmissions)
      .set({ project: snapshot, previousProject: snapshot })
      .where(eq(studioSubmissions.id, f.submissionId))
    for (const version of ['current', 'previous'] as const) {
      const receipt = await f.repo.pinta(proof(), f.target, f.conversationId, version)
      expect(receipt.owner).toEqual({ userId: f.profileId, blockId: f.blockId })
      expect(receipt.snapshot).toEqual(snapshot)
      expect(receipt.validUntil).toBe(new Date(base + 2000).toISOString())
    }
    await f.db
      .update(studioSubmissions)
      .set({
        project: {
          ...snapshot,
          source: {
            ...snapshot.source,
            storageKey: pintaLessonDeliveryKey(randomUUID(), f.blockId, requestId, copyGeneration),
          },
        },
      })
      .where(eq(studioSubmissions.id, f.submissionId))
    expect(
      await failure(f.repo.pinta(proof(), f.target, f.conversationId, 'current')),
    ).toBeInstanceOf(ContentNotFoundError)
  })
  test('galeria assina somente a cópia selecionada do sujeito e da versão factual', async () => {
    const f = await fixture(),
      requestId = randomUUID(),
      copyGeneration = randomUUID(),
      hash = 'a'.repeat(64),
      prefix = `creations/${f.profileId}/lesson-submissions/${f.blockId}/${requestId}/${copyGeneration}/`,
      item = {
        itemId: 'desenho',
        revision: 1,
        name: 'Meu desenho',
        kind: 'pixel-sprite',
        storageKey: `${prefix}desenho/project.gz`,
        parts: [{ hash, storageKey: `${prefix}desenho/${hash}` }],
      },
      snapshot = {
        kind: 'gallery-delivery',
        version: 1,
        tool: 'pinta',
        requestId,
        copyGeneration,
        items: [item],
      }
    await f.db
      .update(studioSubmissions)
      .set({ project: snapshot, previousProject: snapshot })
      .where(eq(studioSubmissions.id, f.submissionId))
    for (const version of ['current', 'previous'] as const) {
      const result = await f.repo.gallery(proof(), f.target, f.conversationId, {
        version,
        requestId,
        itemId: item.itemId,
      })
      expect(result.item).toEqual({ storageKey: item.storageKey, parts: item.parts })
      expect(result.validUntil).toBe(new Date(base + 2000).toISOString())
    }
    expect(
      await failure(
        f.repo.gallery(proof(), f.target, f.conversationId, {
          version: 'current',
          requestId: randomUUID(),
          itemId: item.itemId,
        }),
      ),
    ).toBeInstanceOf(LearningConflictError)
    await f.db
      .update(studioSubmissions)
      .set({
        project: {
          ...snapshot,
          items: [{ ...item, storageKey: `creations/${randomUUID()}/foreign` }],
        },
      })
      .where(eq(studioSubmissions.id, f.submissionId))
    expect(
      await failure(
        f.repo.gallery(proof(), f.target, f.conversationId, {
          version: 'current',
          requestId,
          itemId: item.itemId,
        }),
      ),
    ).toBeInstanceOf(ContentNotFoundError)
    await f.db
      .update(studioSubmissions)
      .set({ project: { ...snapshot, items: [item, { ...item, storageKey: `${prefix}other` }] } })
      .where(eq(studioSubmissions.id, f.submissionId))
    expect(
      await failure(
        f.repo.gallery(proof(), f.target, f.conversationId, {
          version: 'current',
          requestId,
          itemId: item.itemId,
        }),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })
  test('janela que vence durante UPDATE desfaz o carimbo antes do commit', async () => {
    const f = await fixture(),
      lock = `review:${randomUUID()}`,
      row = await f.repo.current(proof(), f.target, f.conversationId),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await database.connection.sql.unsafe(
      `create function members.review_wait() returns trigger language plpgsql as $$ begin if NEW.id='${f.submissionId}'::uuid then perform pg_advisory_xact_lock(hashtextextended('${lock}',0)); end if; return NEW; end $$`,
    )
    await database.connection.sql.unsafe(
      'create trigger review_wait before update on members.studio_submissions for each row execute function members.review_wait()',
    )
    const blocker = f.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      entered.resolve()
      await release.promise
    })
    await entered.promise
    const pending = failure(
      f.repo.markReviewed(proof('reply'), f.target, f.conversationId, {
        expectedRevision: row.revision,
        reviewed: true,
      }),
    )
    try {
      const deadline = Date.now() + 1500
      while (true) {
        const [wait] = await f.db.execute<{ blocked: boolean }>(
          sql`select exists(select 1 from pg_stat_activity where datname=current_database() and wait_event_type='Lock' and query like '%studio_submissions%') as blocked`,
        )
        if (wait?.blocked) break
        if (Date.now() >= deadline) throw new Error('O UPDATE não atingiu a barreira SQL.')
        await new Promise<void>((resolve) => setImmediate(resolve))
      }
      now = base + 2000
      release.resolve()
      await blocker
      expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      expect(
        (
          await f.db
            .select()
            .from(studioSubmissions)
            .where(eq(studioSubmissions.id, f.submissionId))
        )[0]?.reviewedAt,
      ).toBeNull()
    } finally {
      release.resolve()
      await blocker
      await pending
      now = base
    }
  })
})
