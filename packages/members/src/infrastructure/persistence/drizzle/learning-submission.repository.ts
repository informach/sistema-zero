import { ValidationError } from '@sistemazero/core/errors'
import { isGallerySubmission } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import {
  isSubmissionBlockKind,
  MAX_SUBMISSION_MESSAGE_CHARS,
} from '../../../domain/course/lesson-block'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type {
  LearningSubmissionReceipt,
  LearningSubmissionRepository,
  SaveLearningSubmission,
} from '../../../domain/ports/learning-submission-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import { withLearningLessonRead, withLearningLessonWrite } from './learning-lesson-context'
import { lessonBlocks, lessonEvidence } from './schema'
import {
  readSubmissionDetail,
  readSubmissionStates,
  writeStudioSubmission,
} from './studio-submission-store'

export class DrizzleLearningSubmissionRepository implements LearningSubmissionRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async summarize(context: LearningStorageContext, lessonId: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readSubmissionStates(tx, owner.userId, { kind: 'lesson', lessonId }),
    )
  }

  async find(context: LearningStorageContext, lessonId: string, blockId: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readSubmissionDetail(tx, owner.userId, blockId, { kind: 'lesson', lessonId }),
    )
  }

  async save(
    context: LearningStorageContext,
    input: SaveLearningSubmission,
  ): Promise<LearningSubmissionReceipt> {
    const command = structuredClone(input)
    if (
      (command.message?.length ?? 0) > MAX_SUBMISSION_MESSAGE_CHARS ||
      (command.contentFingerprint?.length ?? 0) > 70
    )
      throw new ValidationError('O recado ou a identificação do projeto ultrapassou o limite.')
    const gallery = isGallerySubmission(command.project) ? command.project : null
    if (gallery && (!gallery.copyGeneration || gallery.requestId !== command.id))
      throw new LearningConflictError()
    const metadata = {
      message: command.message,
      messageSpoken: command.messageSpoken,
      contentFingerprint: command.contentFingerprint,
    }
    return withLearningLessonWrite(
      this.db,
      context,
      command.lessonId,
      this.clock,
      async (tx, owner, at, course) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`${owner.userId}:${command.blockId}`},0))`,
        )
        const [evidence] = await tx
          .select()
          .from(lessonEvidence)
          .where(eq(lessonEvidence.id, command.id))
        if (evidence) {
          const payload = evidence.payload
          if (
            evidence.userId !== owner.userId ||
            evidence.accountId !== owner.accountId ||
            evidence.lessonId !== command.lessonId ||
            evidence.blockId !== command.blockId ||
            evidence.kind !== 'studio' ||
            evidence.revision !== command.revision ||
            !payload ||
            typeof payload !== 'object' ||
            !('project' in payload) ||
            !('receipt' in payload) ||
            stableJson(payload.project) !== stableJson(command.project) ||
            stableJson(payload.receipt) !== stableJson(metadata)
          )
            throw new LearningConflictError()
          return { state: 'replayed', submittedAt: evidence.createdAt }
        }
        // An accepted nonce acknowledges immutable history even after a new publication.
        // Only a new effect must match the current block definition.
        const [block] = await tx
          .select()
          .from(lessonBlocks)
          .where(
            and(eq(lessonBlocks.id, command.blockId), eq(lessonBlocks.lessonId, command.lessonId)),
          )
          .for('share')
        if (
          !block ||
          block.archivedAt ||
          !isSubmissionBlockKind(block.kind) ||
          block.content.kind !== block.kind
        )
          throw new LessonNotFoundError('Atividade de entrega não encontrada.')
        if (block.contentRevision !== command.revision) throw new LearningConflictError()
        if (gallery && gallery.tool !== block.kind) throw new LearningConflictError()
        const result = await writeStudioSubmission(
          tx,
          {
            id: command.id,
            userId: owner.userId,
            accountId: owner.accountId,
            lessonId: command.lessonId,
            courseId: course.id,
            blockId: command.blockId,
            project: command.project,
            submittedAt: at,
            ...metadata,
          },
          {
            revision: command.revision,
            ...(gallery ? { galleryRequestId: gallery.requestId } : {}),
          },
          { id: command.id, metadata },
          this.clock,
        )
        // A native gallery retry always has its correlated evidence above; never adopt an older writer's receipt.
        if (result?.duplicateGallery) throw new LearningConflictError()
        return { state: 'recorded', submittedAt: at }
      },
    )
  }
}
