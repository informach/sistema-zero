import { LessonCreationAccessService } from './application/creations/lesson-creation-access.service'
import { NativeLessonCreationsService } from './application/creations/native-lesson-creations.service'
import type { LearnerSectionProgressionService } from './application/learning/learner-section-progression.service'
import type { LearningLessonExecutionAuthorization } from './application/learning/learning-execution-request'
import { SchoolLearningAdmissionService } from './application/school-access/school-learning-admission.service'
import { SchoolLessonCreationsService } from './application/school-access/school-lesson-creations.service'
import { LearningIdentityUnavailableError } from './domain/learning/learning-identity.errors'
import type { CourseRepository } from './domain/ports/course-repository.port'
import type { SchoolLearningScopeAuthority } from './domain/ports/school-learning-scope-authority.port'
import type { SchoolSeatAuthority } from './domain/ports/school-student-lessons.port'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleLearningLessonCreationsRepository } from './infrastructure/persistence/drizzle/learning-lesson-creations.repository'
import { DrizzleSchoolLearningAdmissionRepository } from './infrastructure/persistence/drizzle/school-learning-admission.repository'
import { schoolLearningExecutionRequest } from './interfaces/http/school-learning-execution-request'

const refuse = async (): Promise<never> => {
  throw new LearningIdentityUnavailableError()
}

/**
 * C1 (Sistema Zero Escola): the school lesson drafts. The access service is composed ONLY with the
 * badge authority: the account, parental and lifecycle authorities refuse, so this instance can
 * never serve an account actor even if a caller forged one past the route schema.
 */
export function createSchoolLessonCreations(input: {
  db: Database
  clock: () => Date
  school: SchoolLearningScopeAuthority
  seats: SchoolSeatAuthority
  courses: Pick<CourseRepository, 'findBlockLessonId'>
  lessons: LearningLessonExecutionAuthorization
  sections: Pick<LearnerSectionProgressionService, 'assertBlockReadOnly'>
}) {
  const { db, clock } = input
  const access = new LessonCreationAccessService({
    actors: { resolve: refuse },
    parent: { read: refuse },
    lifecycle: { read: refuse },
    school: input.school,
    courses: input.courses,
    lessons: input.lessons,
    sections: input.sections,
    clock,
  })
  return new SchoolLessonCreationsService({
    creations: new NativeLessonCreationsService({
      access,
      creations: new DrizzleLearningLessonCreationsRepository(db, clock),
    }),
    admission: new SchoolLearningAdmissionService({
      seats: input.seats,
      store: new DrizzleSchoolLearningAdmissionRepository(db, clock),
    }),
    schoolRequest: (actor) =>
      schoolLearningExecutionRequest({ school: actor.school, authority: input.school, clock }),
  })
}
