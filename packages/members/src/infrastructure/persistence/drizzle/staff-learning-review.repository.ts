import { createHash } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  GALLERY_STUDIO_SOURCE_LIMITS,
  isGallerySubmission,
  PintaLessonDeliverySchema,
  pintaLessonDeliveryForOwner,
} from '@sistemazero/core/learning'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { and, eq, sql } from 'drizzle-orm'
import {
  type StaffConversationTarget,
  StaffConversationTargetSchema,
} from '../../../domain/conversations/learning-conversation'
import { captureStaffConversationWindow } from '../../../domain/conversations/staff-conversation-authorization'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type {
  StaffLearningReviewRepository,
  StaffLearningSubmission,
} from '../../../domain/ports/staff-learning-review-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import { findOwnedLearningConversation } from './learning-conversation.repository'
import { assertLearningFactProvenance } from './learning-fact-provenance'
import { readLearningLessonSubject } from './learning-lesson-subject'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { lockLessonStructureForLearning } from './lesson-structure'
import { courses, lessons, studioSubmissions as submissions } from './schema'
import { withStaffConversationContext } from './staff-conversation-context'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const columns = {
  id: submissions.id,
  userId: submissions.userId,
  accountId: submissions.accountId,
  lessonId: submissions.lessonId,
  courseId: submissions.courseId,
  blockId: submissions.blockId,
  project: submissions.project,
  submittedAt: submissions.submittedAt,
  previousProject: submissions.previousProject,
  previousSubmittedAt: submissions.previousSubmittedAt,
  message: submissions.message,
  messageSpoken: submissions.messageSpoken,
  reviewedAt: submissions.reviewedAt,
  reviewedBy: submissions.reviewedBy,
  currentTime: sql<string>`to_char(${submissions.submittedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  previousTime: sql<
    string | null
  >`to_char(${submissions.previousSubmittedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  reviewTime: sql<
    string | null
  >`to_char(${submissions.reviewedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
}
async function rowAt(tx: Transaction, userId: string, blockId: string, write: boolean) {
  const query = tx
    .select(columns)
    .from(submissions)
    .where(and(eq(submissions.userId, userId), eq(submissions.blockId, blockId)))
  const [row] = write ? await query.for('update') : await query
  if (!row) throw new ContentNotFoundError('Entrega não encontrada.')
  return row
}
type Row = Awaited<ReturnType<typeof rowAt>>
function revision(row: Row) {
  return createHash('sha256')
    .update(
      stableJson({
        id: row.id,
        userId: row.userId,
        accountId: row.accountId,
        lessonId: row.lessonId,
        courseId: row.courseId,
        blockId: row.blockId,
        project: row.project,
        previousProject: row.previousProject,
        submittedAt: row.currentTime,
        previousSubmittedAt: row.previousTime,
        reviewedAt: row.reviewTime,
        reviewedBy: row.reviewedBy,
      }),
    )
    .digest('hex')
}
function project(row: Row): StaffLearningSubmission {
  return {
    project: row.project,
    submittedAt: row.submittedAt,
    previousSubmittedAt: row.previousSubmittedAt,
    message: row.message,
    messageSpoken: row.messageSpoken,
    reviewedAt: row.reviewedAt,
    revision: revision(row),
  }
}

/** Revisão da entrega presa à conversa, ao binding e ao sujeito reais, com CAS e prazo até o commit. */
export class DrizzleStaffLearningReviewRepository implements StaffLearningReviewRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  private async run<T>(
    authority: ResolvedStaffConversationAuthorization,
    targetInput: StaffConversationTarget,
    conversationInput: string,
    write: boolean,
    work: (tx: Transaction, row: Row, at: Date, validUntil: string) => Promise<T>,
  ) {
    const conversationId = IdentityUuidSchema.parse(conversationInput),
      target = StaffConversationTargetSchema.parse(targetInput),
      action = write ? 'reply' : 'read',
      window = captureStaffConversationWindow(authority, action, this.clock)
    const result = await withStaffConversationContext(
      this.db,
      window.authorization,
      target,
      action,
      this.clock,
      write,
      async (tx, identity) => {
        const header = await findOwnedLearningConversation(
          tx,
          identity,
          target.scope,
          conversationId,
        )
        if (header.contextType !== 'studio_submission' || !header.lessonId || !header.courseId)
          throw new ContentNotFoundError('Esta conversa não identifica uma entrega.')
        const block = IdentityUuidSchema.safeParse(header.contextRef)
        if (!block.success) throw new ContentNotFoundError('Entrega não encontrada.')
        const owner = learningSubjectCoordinates(identity)
        if (write) {
          const [course] = await tx
            .select({ id: courses.id })
            .from(courses)
            .where(eq(courses.id, header.courseId))
            .for('share')
          if (!course) throw new ContentNotFoundError('Curso da entrega não encontrado.')
          await lockLessonStructureForLearning(tx, header.lessonId)
          const [lesson] = await tx
            .select({ courseId: lessons.courseId })
            .from(lessons)
            .where(eq(lessons.id, header.lessonId))
            .for('share')
          if (!lesson || lesson.courseId !== header.courseId) throw new LearningConflictError()
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`${owner.userId}:${block.data}`},0))`,
          )
        }
        const row = await rowAt(tx, owner.userId, block.data, write)
        if (
          row.accountId !== owner.accountId ||
          row.lessonId !== header.lessonId ||
          row.courseId !== header.courseId
        )
          throw new LearningConflictError()
        const binding = await readLearningLessonSubject(tx, identity, row.lessonId)
        if (!binding) throw new LearningSubjectClassificationRequiredError()
        await assertLearningFactProvenance(tx, identity, [row.lessonId])
        return work(
          tx,
          row,
          new Date(window.assertCurrent()),
          new Date(window.deadline).toISOString(),
        )
      },
    )
    window.assertCurrent()
    return result
  }
  current(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ) {
    return this.run(authority, target, conversationId, false, async (_tx, row) => project(row))
  }
  previous(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
  ) {
    return this.run(authority, target, conversationId, false, async (_tx, row) => {
      if (row.previousProject === null || !row.previousSubmittedAt)
        throw new ContentNotFoundError('Não há versão anterior desta entrega.')
      return {
        project: row.previousProject,
        submittedAt: row.previousSubmittedAt,
        revision: revision(row),
      }
    })
  }
  restore(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    expectedRevision: string,
  ) {
    return this.run(authority, target, conversationId, true, async (tx, row) => {
      if (revision(row) !== expectedRevision) throw new LearningConflictError()
      if (row.previousProject === null || !row.previousSubmittedAt)
        throw new ContentNotFoundError('Não há versão anterior desta entrega.')
      await tx
        .update(submissions)
        .set({
          project: sql`${submissions.previousProject}`,
          previousProject: sql`${submissions.project}`,
          submittedAt: sql`${submissions.previousSubmittedAt}`,
          previousSubmittedAt: sql`${submissions.submittedAt}`,
          contentFingerprint: null,
        })
        .where(eq(submissions.id, row.id))
      return project(await rowAt(tx, row.userId, row.blockId, true))
    })
  }
  markReviewed(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    command: { expectedRevision: string; reviewed: boolean },
  ) {
    const staffId = IdentityUuidSchema.parse(authority.request.actor.userId),
      captured = { ...command }
    return this.run(authority, target, conversationId, true, async (tx, row, at) => {
      if (revision(row) !== captured.expectedRevision) throw new LearningConflictError()
      if (
        captured.reviewed
          ? row.reviewedAt !== null && row.reviewedAt >= row.submittedAt
          : row.reviewedAt === null
      )
        return project(row)
      await tx
        .update(submissions)
        .set(
          captured.reviewed
            ? { reviewedAt: at, reviewedBy: staffId }
            : { reviewedAt: null, reviewedBy: null },
        )
        .where(eq(submissions.id, row.id))
      return project(await rowAt(tx, row.userId, row.blockId, true))
    })
  }
  pinta(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    version: 'current' | 'previous',
  ) {
    return this.run(authority, target, conversationId, false, async (_tx, row, at, validUntil) => {
      const parsed = PintaLessonDeliverySchema.safeParse(
          version === 'current' ? row.project : row.previousProject,
        ),
        owner = { userId: row.userId, blockId: row.blockId },
        snapshot = parsed.success ? pintaLessonDeliveryForOwner(parsed.data, owner) : null
      if (!snapshot) throw new ContentNotFoundError('Desenho da entrega não encontrado.')
      return { owner, snapshot, checkedAt: at.toISOString(), validUntil }
    })
  }
  gallery(
    authority: ResolvedStaffConversationAuthorization,
    target: StaffConversationTarget,
    conversationId: string,
    input: { version: 'current' | 'previous'; requestId: string; itemId: string },
  ) {
    const command = { ...input }
    return this.run(authority, target, conversationId, false, async (_tx, row, at, validUntil) => {
      const snapshot = command.version === 'current' ? row.project : row.previousProject
      if (
        !isGallerySubmission(snapshot) ||
        snapshot.requestId !== command.requestId ||
        new Set(snapshot.items.map((item) => item.itemId)).size !== snapshot.items.length
      )
        throw new LearningConflictError()
      const item = snapshot.items.find((candidate) => candidate.itemId === command.itemId),
        prefix = `creations/${row.userId}/lesson-submissions/${row.blockId}/${snapshot.requestId}/${snapshot.copyGeneration ? `${snapshot.copyGeneration}/` : ''}`
      if (
        !item ||
        item.parts.length > GALLERY_STUDIO_SOURCE_LIMITS.parts ||
        new Set(item.parts.map((part) => part.hash)).size !== item.parts.length ||
        item.parts.some((part) => !/^[a-f0-9]{64}$/.test(part.hash)) ||
        ![item.storageKey, ...item.parts.map((part) => part.storageKey)].every(
          (key) => key.startsWith(prefix) && !key.includes('..') && !key.includes('\\'),
        )
      )
        throw new ContentNotFoundError('Cópia da entrega não encontrada.')
      return {
        item: { storageKey: item.storageKey, parts: item.parts.map((part) => ({ ...part })) },
        checkedAt: at.toISOString(),
        validUntil,
      }
    })
  }
}
