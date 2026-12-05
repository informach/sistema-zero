import { CurrentOwnedLessonService } from './application/creations/current-owned-lesson.service'
import { LessonCreationAccessService } from './application/creations/lesson-creation-access.service'
import type { LearnerSectionProgressionService } from './application/learning/learner-section-progression.service'
import type { LearningLessonExecutionAuthorization } from './application/learning/learning-execution-request'
import type { CourseRepository } from './domain/ports/course-repository.port'
import type { Env } from './infrastructure/config/env'
import { createCurrentLearningActorHttpGateway } from './infrastructure/gateways/current-learning-actor-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from './infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { createOwnParentSessionHttpGateway } from './infrastructure/gateways/own-parent-session-http.gateway'
import { currentOwnedLessonCreationStore } from './infrastructure/persistence/drizzle/creations.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'

export function createCurrentOwnedLesson(input: {
  db: Database
  env: Env
  clock: () => Date
  courses: CourseRepository
  lessons: LearningLessonExecutionAuthorization
  sections: LearnerSectionProgressionService
}) {
  const { db, env, clock } = input,
    source = { baseUrl: env.AUTH_BASE_URL, internalToken: env.AUTH_INTERNAL_TOKEN, clock },
    actors = createCurrentLearningActorHttpGateway(source),
    access = new LessonCreationAccessService({
      actors,
      parent: createOwnParentSessionHttpGateway(source),
      lifecycle: createLearningEventDeliveryLifecycleHttpGateway(source),
      courses: input.courses,
      lessons: input.lessons,
      sections: input.sections,
      clock,
    })
  return {
    internalToken: env.INTERNAL_API_TOKEN,
    service: new CurrentOwnedLessonService({
      actors,
      access,
      clock,
      store: (authority) => currentOwnedLessonCreationStore(db, authority, clock),
    }),
  }
}
