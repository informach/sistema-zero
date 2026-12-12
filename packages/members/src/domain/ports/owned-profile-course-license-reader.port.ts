import type { Course } from '../course/course'
import type { LearningCourseLicenseCoverage } from '../learning/learning-course-period'
import type { OwnedProfileCourseLicenseSnapshot } from '../learning/owned-profile-course-license'
import type { CapturedLearningStorage } from './learning-storage-provider.port'

export interface OwnedProfileCourseLicenseReader {
  capture(source: CapturedLearningStorage): Promise<{
    snapshot: OwnedProfileCourseLicenseSnapshot
    validUntil: number
    assertCurrent(): number
  }>
  read(source: CapturedLearningStorage, course: Course): Promise<LearningCourseLicenseCoverage>
}
