import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { learningPresentationAudience } from '@sistemazero/core/learning-identity'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { LearningCourseStateReader } from '../../../domain/ports/learning-course-state-reader.port'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { DrizzleGamificationRepository } from './gamification.repository'
import { readGamificationProfile } from './gamification-profile-read'
import { readQualifiedLearningCourseProgress } from './learning-course-progress.reader'
import { readQualifiedLearningCourseRating } from './learning-course-rating.repository'
import { withLearningStorageRead } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'

/** O currículo, a opinião e os fatos de estudo são projetados no mesmo snapshot do sujeito. */
export class DrizzleLearningCourseStateReader implements LearningCourseStateReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(context: LearningStorageContext, courseInput: string) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      const state = await readQualifiedLearningCourseProgress(
          tx,
          identity,
          courseId,
          undefined,
          learningPresentationAudience(context),
        ),
        owner = learningSubjectCoordinates(identity),
        catalogue = new DrizzleCourseRepository(tx),
        rating = await readQualifiedLearningCourseRating(tx, identity, courseId),
        materialLessonIds = await catalogue.listMaterialLessonIds(courseId),
        hasCertificate = (await catalogue.findPublishedCertificateBlock(courseId)) !== null
      if (identity.kind === 'adult_account')
        return {
          ...state,
          rating,
          materialLessonIds,
          hasCertificate,
          showcaseLessonIds: [],
          claimedUnitIds: null,
          milestones: null,
        }
      const profile = await readGamificationProfile(tx, owner.userId, 'kids')
      if (profile && profile.accountId !== owner.accountId) throw new LearningConflictError()
      const gamification = new DrizzleGamificationRepository(tx),
        [claimedUnitIds, milestones, showcaseLessonIds] = await Promise.all([
          gamification.listClaimedUnits(
            owner.userId,
            'kids',
            state.modules.map((module) => module.id),
          ),
          gamification.listCourseMilestones(owner.userId, 'kids'),
          catalogue.listShowcaseLessonIds(courseId),
        ])
      return {
        ...state,
        rating,
        materialLessonIds,
        hasCertificate,
        showcaseLessonIds,
        claimedUnitIds,
        milestones: milestones.get(courseId) ?? null,
      }
    })
  }
}
