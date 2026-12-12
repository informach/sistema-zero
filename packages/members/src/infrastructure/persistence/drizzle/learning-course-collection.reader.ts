import { learningPresentationAudience } from '@sistemazero/core/learning-identity'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { CourseMilestones } from '../../../domain/ports/gamification-repository.port'
import type { LearningCourseCollectionReader } from '../../../domain/ports/learning-course-collection-reader.port'
import type { Database } from './db'
import { DrizzleGamificationRepository } from './gamification.repository'
import { readGamificationProfile } from './gamification-profile-read'
import { readQualifiedLearningCourseProgressCollection } from './learning-course-progress.reader'
import { withLearningStorageRead } from './learning-storage-context'

/** Catálogo, conclusões, continuar e marcos pertencem à mesma RR e ao mesmo sujeito factual. */
export class DrizzleLearningCourseCollectionReader implements LearningCourseCollectionReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(
    context: Parameters<LearningCourseCollectionReader['read']>[0],
    courseIds: readonly string[],
  ) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const courses = await readQualifiedLearningCourseProgressCollection(
        tx,
        identity,
        courseIds,
        undefined,
        learningPresentationAudience(context),
      )
      if (identity.kind === 'adult_account')
        return { courses, milestones: new Map<string, CourseMilestones>() }
      const profile = await readGamificationProfile(tx, identity.profileId, 'kids')
      if (profile && profile.accountId !== identity.creatorAccountSnapshotId)
        throw new LearningConflictError()
      const all = await new DrizzleGamificationRepository(tx, this.clock).listCourseMilestones(
          identity.profileId,
          'kids',
        ),
        milestones = new Map([...all].filter(([id]) => courses.has(id)))
      return { courses, milestones }
    })
  }
}
