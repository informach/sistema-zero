import { CanonicalLessonCreationAccess } from './application/creations/canonical-lesson-creation-access'
import { CanonicalLessonCreationsService } from './application/creations/canonical-lesson-creations.service'
import { LessonCreationAccessService } from './application/creations/lesson-creation-access.service'
import { NativeLessonCreationsService } from './application/creations/native-lesson-creations.service'
import type { LearnerSectionProgressionService } from './application/learning/learner-section-progression.service'
import type { LearningLessonExecutionAuthorization } from './application/learning/learning-execution-request'
import type { CourseRepository } from './domain/ports/course-repository.port'
import type { CurrentLearningActorAuthority } from './domain/ports/current-learning-actor-authority.port'
import { DrizzleCreationSourceGateReader } from './infrastructure/persistence/drizzle/creation-source-gate'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleLearningLessonCreationsRepository } from './infrastructure/persistence/drizzle/learning-lesson-creations.repository'
import { DrizzleSchoolOriginAdmissionReader } from './infrastructure/persistence/drizzle/school-origin-admission.reader'

/**
 * Virada, lote V5: os rascunhos da aula no armazenamento canônico para todo sujeito de uma sessão
 * de conta, pelo mesmo escritor do crachá (C1) e da casa da escola (C3b). A autorização só tem a
 * autoridade da sessão (`actors`, a fonte atual do Auth): o crachá não entra. O perfil da escola
 * segue a regra do C3b; a família e o adulto ficam escuros antes da V7 (só `canonical`).
 */
export function createCanonicalLessonCreations(input: {
  db: Database
  clock: () => Date
  actors: CurrentLearningActorAuthority
  courses: Pick<CourseRepository, 'findBlockLessonId'>
  lessons: LearningLessonExecutionAuthorization
  sections: Pick<LearnerSectionProgressionService, 'assertBlockReadOnly'>
}) {
  const { db, clock } = input
  const access = new CanonicalLessonCreationAccess({
    inner: new LessonCreationAccessService({
      actors: input.actors,
      courses: input.courses,
      lessons: input.lessons,
      sections: input.sections,
      clock,
    }),
    admission: new DrizzleSchoolOriginAdmissionReader(db, clock),
    source: new DrizzleCreationSourceGateReader(db),
  })
  return new CanonicalLessonCreationsService({
    creations: new NativeLessonCreationsService({
      access,
      creations: new DrizzleLearningLessonCreationsRepository(db, clock),
    }),
  })
}
