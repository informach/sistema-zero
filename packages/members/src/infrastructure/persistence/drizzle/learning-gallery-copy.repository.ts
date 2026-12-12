import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  GalleryCopyGenerationSchema,
  isGalleryBlock,
  isGallerySubmission,
  isPintaLessonDelivery,
  pintaLessonDeliveryForOwner,
} from '@sistemazero/core/learning'
import {
  type LearningStorageContext,
  learningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import {
  type LearningLessonPublication,
  LearningLessonPublicationSchema,
} from '../../../domain/learning/lesson-publication'
import type {
  LearningGalleryCopyRepository,
  ReserveLearningGalleryCopy,
} from '../../../domain/ports/learning-gallery-copy-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import { reserveGalleryCopy } from './gallery-copy-store'
import {
  assertLearningLessonPublication,
  withLearningLessonRead,
  withLearningLessonWrite,
} from './learning-lesson-context'
import type { LearningFactCoordinates } from './learning-subject-coordinates'
import { withPrivateLearningStorage } from './private-learning-storage'
import { galleryCopyAttempts, lessonBlocks } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

async function assertBlock(
  tx: Transaction,
  command: ReserveLearningGalleryCopy,
  owner: { userId: string },
) {
  const [block] = await tx.select().from(lessonBlocks).where(eq(lessonBlocks.id, command.blockId))
  if (
    !block ||
    block.lessonId !== command.lessonId ||
    block.archivedAt ||
    block.contentRevision !== command.revision ||
    block.content.kind !== block.kind ||
    command.snapshot.copyGeneration !== command.generation ||
    !GalleryCopyGenerationSchema.safeParse(command.generation).success ||
    !IdentityUuidSchema.safeParse(command.snapshot.requestId).success
  )
    throw new LearningConflictError()
  if (isGallerySubmission(command.snapshot)) {
    if (
      !isGalleryBlock(block.content) ||
      command.snapshot.tool !== block.kind ||
      command.snapshot.items.length < block.content.gallery.minItems ||
      command.snapshot.items.length > block.content.gallery.maxItems
    )
      throw new LearningConflictError()
  } else if (
    !isPintaLessonDelivery(command.snapshot) ||
    block.content.kind !== 'pinta' ||
    block.content.gallery ||
    block.content.purpose === 'experiment' ||
    command.snapshot.blockRevision !== command.revision ||
    !pintaLessonDeliveryForOwner(command.snapshot, {
      userId: owner.userId,
      blockId: command.blockId,
    })
  )
    throw new LearningConflictError()
}

function sameCopy(
  row: typeof galleryCopyAttempts.$inferSelect,
  command: ReserveLearningGalleryCopy,
  owner: LearningFactCoordinates,
) {
  return (
    row.userId === owner.userId &&
    row.accountId === owner.accountId &&
    row.blockId === command.blockId &&
    stableJson(row.snapshot) === stableJson(command.snapshot)
  )
}

export class DrizzleLearningGalleryCopyRepository implements LearningGalleryCopyRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async reserve(
    context: LearningStorageContext,
    input: ReserveLearningGalleryCopy,
    publication: LearningLessonPublication,
  ) {
    const command = structuredClone(input),
      subjectKind = learningStorageIdentity(context).kind,
      expected = LearningLessonPublicationSchema.parse(publication)
    return withPrivateLearningStorage(() =>
      withLearningLessonWrite(
        this.db,
        context,
        command.lessonId,
        this.clock,
        async (tx, owner, at, course) => {
          await assertLearningLessonPublication(tx, command.lessonId, course, expected)
          await assertBlock(tx, command, owner)
          const [existing] = await tx
            .select()
            .from(galleryCopyAttempts)
            .where(eq(galleryCopyAttempts.generation, command.generation))
          if (existing) {
            if (!sameCopy(existing, command, owner) || existing.retiredAt || existing.completedAt)
              throw new LearningConflictError()
            if (existing.retainedAt) return 'retained' as const
            if (existing.expiresAt.getTime() <= this.clock().getTime())
              throw new LearningConflictError()
            return 'existing' as const
          }
          await reserveGalleryCopy(
            tx,
            {
              ...owner,
              generation: command.generation,
              blockId: command.blockId,
              snapshot: command.snapshot,
            },
            at,
            subjectKind,
          )
          return 'reserved' as const
        },
      ),
    )
  }

  async assertActive(
    context: LearningStorageContext,
    input: ReserveLearningGalleryCopy,
    publication: LearningLessonPublication,
  ) {
    const command = structuredClone(input),
      expected = LearningLessonPublicationSchema.parse(publication)
    return withPrivateLearningStorage(() =>
      withLearningLessonRead(
        this.db,
        context,
        command.lessonId,
        this.clock,
        async (tx, owner, { course }) => {
          await assertLearningLessonPublication(tx, command.lessonId, course, expected)
          await assertBlock(tx, command, owner)
          const [row] = await tx
            .select()
            .from(galleryCopyAttempts)
            .where(eq(galleryCopyAttempts.generation, command.generation))
          if (
            !row ||
            !sameCopy(row, command, owner) ||
            row.retiredAt ||
            row.retainedAt ||
            row.completedAt ||
            row.expiresAt.getTime() <= this.clock().getTime()
          )
            throw new LearningConflictError()
        },
      ),
    )
  }
}
