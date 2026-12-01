import { playbackLessonStructure } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { isCourseAccessible, type LessonWithContent } from '../../../domain/course/course'
import { CourseNotFoundError, LessonNotFoundError } from '../../../domain/course/course.errors'
import type { CreationDraftState } from '../../../domain/creations/creation'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { sectionDraftWorkspaces } from '../../../domain/learning/section-progress-calculation'
import type { LearningSectionFactsReader } from '../../../domain/ports/learning-section-facts-reader.port'
import { learningCertificateRecord, readCertificateFact } from './certificate-store'
import { readCreationDraftStateRows } from './creation-draft-state-store'
import type { Database } from './db'
import { readLearningProgress } from './learning-activity-store'
import { withLearningLessonRead } from './learning-lesson-context'
import { learningAudience } from './learning-subject-coordinates'
import { readLessonCompletion, readLessonVideoPosition } from './lesson-state-store'
import { readLessonStructure } from './lesson-structure'
import { readQuizSummaries } from './quiz-attempt-store'
import { activeLessonBlocks as lessonBlocks, lessons } from './schema'
import { readSectionProgress } from './section-progress-store'
import { readSubmissionStates } from './studio-submission-store'

/** A consistent read snapshot of the facts needed to calculate section progression. */
export class DrizzleLearningSectionFactsReader implements LearningSectionFactsReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(context: LearningStorageContext, lessonInput: LessonWithContent) {
    const lesson = structuredClone(lessonInput)
    return withLearningLessonRead(
      this.db,
      context,
      lesson.id,
      this.clock,
      async (tx, owner, metadata) => {
        if (!isCourseAccessible(metadata.course.status)) throw new CourseNotFoundError()
        const [current] = await tx
          .select({ published: lessons.isPublished, archived: lessons.archivedAt })
          .from(lessons)
          .where(eq(lessons.id, lesson.id))
        if (!current?.published || current.archived) throw new LessonNotFoundError()
        if (metadata.course.id !== lesson.courseId) throw new LearningConflictError()
        const blocks = await tx
          .select({
            id: lessonBlocks.id,
            revision: lessonBlocks.contentRevision,
            kind: lessonBlocks.kind,
            sortOrder: lessonBlocks.sortOrder,
          })
          .from(lessonBlocks)
          .where(eq(lessonBlocks.lessonId, lesson.id))
        const expected = new Map(lesson.blocks.map((block) => [block.id, block]))
        if (
          expected.size !== lesson.blocks.length ||
          blocks.length !== expected.size ||
          blocks.some((block) => {
            const previous = expected.get(block.id)
            return (
              !previous ||
              previous.contentRevision !== block.revision ||
              previous.kind !== block.kind ||
              previous.sortOrder !== block.sortOrder
            )
          })
        )
          throw new LearningConflictError()
        const storedStructure = await readLessonStructure(tx, lesson.id)
        const structure = playbackLessonStructure(lesson, storedStructure)
        const [completedAt, records, learning, quizzes, submissions, positionSeconds] =
          await Promise.all([
            readLessonCompletion(tx, owner.userId, lesson.id),
            readSectionProgress(tx, owner, lesson.id),
            readLearningProgress(tx, owner, lesson.id),
            readQuizSummaries(tx, owner.userId, { kind: 'lesson', lessonId: lesson.id }),
            readSubmissionStates(tx, owner.userId, { kind: 'lesson', lessonId: lesson.id }),
            readLessonVideoPosition(tx, owner.userId, lesson.id),
          ])
        const certificate = lesson.blocks.some((block) => block.kind === 'certificate')
          ? await readCertificateFact(tx, owner.userId, metadata.course.id)
          : null
        if (certificate) learningCertificateRecord(certificate, metadata.identity)
        const drafts = new Map<string, CreationDraftState>()
        if (!completedAt) {
          const workspaces = [...sectionDraftWorkspaces(structure, lesson, records).values()]
          for (const [kind, tool] of [
            ['studio', 'lesson-studio'],
            ['pinta', 'lesson-pinta'],
            ['molda', 'lesson-molda'],
          ] as const) {
            const ids = workspaces
              .filter((workspace) => workspace.kind === kind)
              .map((workspace) => workspace.blockId)
            const rows = await readCreationDraftStateRows(
              tx,
              owner.userId,
              tool,
              ids,
              learningAudience(metadata.identity.kind),
            )
            if (rows.some((row) => row.accountId !== owner.accountId))
              throw new LearningConflictError()
            for (const row of rows)
              drafts.set(row.itemId, {
                itemId: row.itemId,
                fingerprint: row.fingerprint,
                syncedAt: row.syncedAt,
              })
          }
        }
        return {
          publication: {
            courseId: metadata.course.id,
            modality: metadata.course.modality,
            structureRevision: storedStructure?.revision ?? null,
            blocks,
          },
          structure,
          lessonCompleted: completedAt !== null,
          lessonState: { completedAt, positionSeconds },
          records,
          learning,
          quizzes,
          submissions,
          certificateIssued: certificate !== null,
          drafts,
          freeOrder: metadata.course.modality === 'live',
        }
      },
    )
  }
}
