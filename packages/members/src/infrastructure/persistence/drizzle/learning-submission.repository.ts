import {
  isGallerySubmission,
  isLessonCopySnapshot,
  pintaLessonDeliveryForOwner,
} from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { and, eq, sql } from 'drizzle-orm'
import { LessonNotFoundError } from '../../../domain/course/course.errors'
import { isSubmissionBlockKind } from '../../../domain/course/lesson-block'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import {
  type LearningLessonPublication,
  LearningLessonPublicationSchema,
} from '../../../domain/learning/lesson-publication'
import { LearningSubmissionCommandSchema } from '../../../domain/learning/submission-command'
import type {
  LearningSubmissionReceipt,
  LearningSubmissionRepository,
  SaveLearningSubmission,
} from '../../../domain/ports/learning-submission-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import {
  assertLearningLessonPublication,
  withLearningLessonRead,
  withLearningLessonWrite,
} from './learning-lesson-context'
import type { LearningFactCoordinates } from './learning-subject-coordinates'
import { lessonBlocks, lessonEvidence } from './schema'
import {
  readSubmissionDetail,
  readSubmissionStates,
  writeStudioSubmission,
} from './studio-submission-store'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

async function readAcceptedReceipt(
  tx: Transaction,
  owner: LearningFactCoordinates,
  command: SaveLearningSubmission,
): Promise<LearningSubmissionReceipt | null> {
  const [evidence] = await tx.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id))
  if (!evidence) return null
  const payload = evidence.payload
  if (
    evidence.userId !== owner.userId ||
    evidence.subjectKind !== owner.subjectKind ||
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
    stableJson(payload.receipt) !==
      stableJson({
        message: command.message,
        messageSpoken: command.messageSpoken,
        contentFingerprint: command.contentFingerprint,
      })
  )
    throw new LearningConflictError()
  return { state: 'replayed', submittedAt: evidence.createdAt }
}

function captureSubmission(input: SaveLearningSubmission) {
  const command = LearningSubmissionCommandSchema.parse({
      ...input,
      project: copyStudioProjectJson(input.project),
    }),
    gallery = isLessonCopySnapshot(command.project) ? command.project : null
  if (gallery && (!gallery.copyGeneration || gallery.requestId !== command.id))
    throw new LearningConflictError()
  return { command, gallery }
}

/** Native caller holds the subject, course, structure and lesson locks, and checks the full window. */
export async function saveLearningSubmissionInTransaction(
  tx: Transaction,
  owner: LearningFactCoordinates,
  at: Date,
  course: Parameters<Parameters<typeof withLearningLessonWrite>[4]>[3],
  captured: ReturnType<typeof captureSubmission>,
  expected: LearningLessonPublication,
  clock: () => Date,
): Promise<LearningSubmissionReceipt> {
  const { command, gallery } = captured,
    metadata = {
      message: command.message,
      messageSpoken: command.messageSpoken,
      contentFingerprint: command.contentFingerprint,
    }
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`${owner.userId}:${command.blockId}`},0))`,
  )
  const receipt = await readAcceptedReceipt(tx, owner, command)
  if (receipt) return receipt
  // An accepted nonce acknowledges immutable history even after a new publication.
  // Only a new effect must match the current block definition.
  const [block] = await tx
    .select()
    .from(lessonBlocks)
    .where(and(eq(lessonBlocks.id, command.blockId), eq(lessonBlocks.lessonId, command.lessonId)))
    .for('share')
  if (
    !block ||
    block.archivedAt ||
    !isSubmissionBlockKind(block.kind) ||
    block.content.kind !== block.kind
  )
    throw new LessonNotFoundError('Atividade de entrega não encontrada.')
  if (block.contentRevision !== command.revision) throw new LearningConflictError()
  if (
    gallery &&
    (isGallerySubmission(gallery)
      ? gallery.tool !== block.kind
      : block.kind !== 'pinta' ||
        !pintaLessonDeliveryForOwner(gallery, { userId: owner.userId, blockId: command.blockId }))
  )
    throw new LearningConflictError()
  await assertLearningLessonPublication(tx, command.lessonId, course, expected)
  const result = await writeStudioSubmission(
    tx,
    {
      id: command.id,
      userId: owner.userId,
      subjectKind: owner.subjectKind,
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
    clock,
  )
  // A native gallery retry always has its correlated evidence above; never adopt an older writer's receipt.
  if (result?.duplicateGallery) throw new LearningConflictError()
  return { state: 'recorded', submittedAt: at }
}

export class DrizzleLearningSubmissionRepository implements LearningSubmissionRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async summarize(context: LearningStorageContext, lessonId: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readSubmissionStates(tx, owner, { kind: 'lesson', lessonId }),
    )
  }

  async find(context: LearningStorageContext, lessonId: string, blockId: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readSubmissionDetail(tx, owner, blockId, { kind: 'lesson', lessonId }),
    )
  }

  async save(
    context: LearningStorageContext,
    input: SaveLearningSubmission,
    publication: LearningLessonPublication,
  ): Promise<LearningSubmissionReceipt> {
    const { command, gallery } = captureSubmission(input),
      expected = LearningLessonPublicationSchema.parse(publication)
    return withLearningLessonWrite(
      this.db,
      context,
      command.lessonId,
      this.clock,
      (tx, owner, at, course) =>
        saveLearningSubmissionInTransaction(
          tx,
          owner,
          at,
          course,
          { command, gallery },
          expected,
          this.clock,
        ),
    )
  }

  async findReceipt(context: LearningStorageContext, input: SaveLearningSubmission) {
    const { command } = captureSubmission(input)
    return withLearningLessonRead(this.db, context, command.lessonId, this.clock, (tx, owner) =>
      readAcceptedReceipt(tx, owner, command),
    )
  }
}

export {
  captureSubmission as captureLearningSubmission,
  readAcceptedReceipt as readAcceptedLearningSubmissionReceipt,
}
