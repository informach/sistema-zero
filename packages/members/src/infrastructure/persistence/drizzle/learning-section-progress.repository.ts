import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import {
  type LearningLessonPublication,
  LearningLessonPublicationSchema,
} from '../../../domain/learning/lesson-publication'
import type {
  LearningSectionProgressRepository,
  SaveLearningSectionProgress,
} from '../../../domain/ports/learning-section-progress-repository.port'
import type { Database } from './db'
import {
  assertLearningLessonPublication,
  withLearningLessonRead,
  withLearningLessonWrite,
} from './learning-lesson-context'
import { readSectionProgress, writeSectionProgress } from './section-progress-store'

/** Subject, catalogue, provenance and effect window are qualified in one transaction. */
export class DrizzleLearningSectionProgressRepository implements LearningSectionProgressRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(context: LearningStorageContext, lessonId: string) {
    return withLearningLessonRead(
      this.db,
      context,
      lessonId,
      this.clock,
      async (tx, coordinates) => {
        return readSectionProgress(tx, coordinates, lessonId)
      },
    )
  }
  async save(
    context: LearningStorageContext,
    input: SaveLearningSectionProgress,
    publication: LearningLessonPublication,
  ) {
    const command = structuredClone(input),
      expected = LearningLessonPublicationSchema.parse(publication)
    if (!command.records.length) {
      await withLearningLessonRead(
        this.db,
        context,
        command.lessonId,
        this.clock,
        async (tx, _coordinates, metadata) => {
          await assertLearningLessonPublication(tx, command.lessonId, metadata.course, expected)
        },
      )
      return
    }
    await withLearningLessonWrite(
      this.db,
      context,
      command.lessonId,
      this.clock,
      async (tx, coordinates, _at, course) => {
        await assertLearningLessonPublication(tx, command.lessonId, course, expected)
        await writeSectionProgress(tx, coordinates, command)
      },
    )
  }
}
