import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { GuardianActionAuthorization } from '../../../domain/guardians/guardian-action-authorization'
import type { GuardianCourseProgressReader } from '../../../domain/ports/guardian-course-progress-reader.port'
import type { Database } from './db'
import { withGuardianLearningRead } from './guardian-learning-read'
import { readQualifiedLearningCourseProgress } from './learning-course-progress.reader'

export class DrizzleGuardianCourseProgressReader implements GuardianCourseProgressReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  read(authorization: GuardianActionAuthorization, courseInput: string) {
    const courseId = IdentityUuidSchema.parse(courseInput)
    return withGuardianLearningRead(this.db, authorization, this.clock, (tx, identity) =>
      readQualifiedLearningCourseProgress(tx, identity, courseId),
    )
  }
}
