import type { Course } from '../course/course'
import type { LearningCourseLicenseCoverage } from '../learning/learning-course-period'
import type { CapturedLearningStorage } from './learning-storage-provider.port'

export interface OwnedProfileCourseLicenseReader {
  read(source: CapturedLearningStorage, course: Course): Promise<LearningCourseLicenseCoverage>
}
