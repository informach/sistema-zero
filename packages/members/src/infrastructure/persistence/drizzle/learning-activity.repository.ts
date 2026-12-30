import type { LearningAttemptView } from '@sistemazero/core/learning'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import {
  LearningNavigationConfirmationExpiredError,
  LearningProgressConfirmationExpiredError,
} from '../../../domain/learning/learning-identity.errors'
import {
  type LearningLessonPublication,
  LearningLessonPublicationSchema,
} from '../../../domain/learning/lesson-publication'
import type {
  LearningActivityRepository,
  RecordLearningMaterialDownload,
  SaveLearningActivityProgress,
} from '../../../domain/ports/learning-activity-repository.port'
import type { Database } from './db'
import {
  readLearningAttempt,
  readLearningAttempts,
  readLearningProgress,
  writeLearningAttempt,
  writeLearningMaterialDownload,
  writeLearningNavigation,
  writeLearningProgress,
} from './learning-activity-store'
import { readLearningEvidence, readLearningEvidenceItem } from './learning-evidence-store'
import {
  assertLearningLessonPublication,
  withLearningLessonRead,
  withLearningLessonWrite,
} from './learning-lesson-context'

/** Prepared replacement for native activity persistence; never resolves by current payer/guardian. */
export class DrizzleLearningActivityRepository implements LearningActivityRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(context: LearningStorageContext, lessonId: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readLearningProgress(tx, owner, lessonId),
    )
  }
  async navigate(
    context: LearningStorageContext,
    lessonId: string,
    sectionId: string,
    opening: boolean,
    publication: LearningLessonPublication,
  ) {
    const expected = LearningLessonPublicationSchema.parse(publication)
    return withLearningLessonWrite(
      this.db,
      context,
      lessonId,
      this.clock,
      async (tx, owner, at, course) => {
        const validated = await assertLearningLessonPublication(tx, lessonId, course, expected)
        return writeLearningNavigation(tx, owner, lessonId, sectionId, opening, at, validated)
      },
      () => new LearningNavigationConfirmationExpiredError(expected),
    )
  }
  async save(
    context: LearningStorageContext,
    input: SaveLearningActivityProgress,
    publication: LearningLessonPublication,
  ) {
    const command = structuredClone(input),
      expected = LearningLessonPublicationSchema.parse(publication)
    return withLearningLessonWrite(
      this.db,
      context,
      command.lessonId,
      this.clock,
      async (tx, owner, _at, course) => {
        await assertLearningLessonPublication(tx, command.lessonId, course, expected)
        return writeLearningProgress(tx, owner, command)
      },
      () => new LearningProgressConfirmationExpiredError(command.progress.updatedAt),
    )
  }
  async download(
    context: LearningStorageContext,
    input: RecordLearningMaterialDownload,
    publication: LearningLessonPublication,
  ) {
    const command = structuredClone(input),
      expected = LearningLessonPublicationSchema.parse(publication)
    return withLearningLessonWrite(
      this.db,
      context,
      command.lessonId,
      this.clock,
      async (tx, owner, _at, course) => {
        await assertLearningLessonPublication(tx, command.lessonId, course, expected)
        return writeLearningMaterialDownload(tx, owner, command)
      },
    )
  }
  async findAttempt(context: LearningStorageContext, lessonId: string, id: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readLearningAttempt(tx, owner, lessonId, id),
    )
  }
  async attempt(
    context: LearningStorageContext,
    lessonId: string,
    attempt: LearningAttemptView,
    publication: LearningLessonPublication,
  ) {
    const command = structuredClone(attempt),
      expected = LearningLessonPublicationSchema.parse(publication)
    return withLearningLessonWrite(
      this.db,
      context,
      lessonId,
      this.clock,
      async (tx, owner, _at, course) => {
        await assertLearningLessonPublication(tx, lessonId, course, expected)
        return writeLearningAttempt(tx, owner, lessonId, command)
      },
    )
  }
  async attempts(context: LearningStorageContext, lessonId: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readLearningAttempts(tx, owner, lessonId),
    )
  }
  async evidence(context: LearningStorageContext, lessonId: string, beforeId?: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readLearningEvidence(tx, owner, lessonId, beforeId),
    )
  }
  async findEvidence(context: LearningStorageContext, lessonId: string, id: string) {
    return withLearningLessonRead(this.db, context, lessonId, this.clock, (tx, owner) =>
      readLearningEvidenceItem(tx, owner, lessonId, id),
    )
  }
}
