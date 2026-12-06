import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { LessonCreationAccessService } from './application/creations/lesson-creation-access.service'
import { NativeLessonCreationsService } from './application/creations/native-lesson-creations.service'
import { SchoolOriginLessonCreationAccess } from './application/creations/school-origin-lesson-creation-access'
import type { LearnerSectionProgressionService } from './application/learning/learner-section-progression.service'
import type { LearningExecutionService } from './application/learning/learning-execution.service'
import type {
  LearningLessonExecutionAuthorization,
  NativeLearningExecutionRequest,
} from './application/learning/learning-execution-request'
import type { PintaLessonSourceService } from './application/learning/pinta-lesson-source.service'
import { SchoolLearningAdmissionService } from './application/school-access/school-learning-admission.service'
import { SchoolLessonCreationsService } from './application/school-access/school-lesson-creations.service'
import { SchoolLessonDeliveryService } from './application/school-access/school-lesson-delivery.service'
import { SchoolOriginLessonCreationsService } from './application/school-access/school-origin-lesson-creations.service'
import { SchoolOriginLessonDeliveryService } from './application/school-access/school-origin-lesson-delivery.service'
import { LearningIdentityUnavailableError } from './domain/learning/learning-identity.errors'
import type { CourseRepository } from './domain/ports/course-repository.port'
import type { CurrentLearningActorAuthority } from './domain/ports/current-learning-actor-authority.port'
import type { SchoolLearningScopeAuthority } from './domain/ports/school-learning-scope-authority.port'
import type { SchoolSeatAuthority } from './domain/ports/school-student-lessons.port'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleLearningGalleryCopyRepository } from './infrastructure/persistence/drizzle/learning-gallery-copy.repository'
import { DrizzleLearningLessonCreationsRepository } from './infrastructure/persistence/drizzle/learning-lesson-creations.repository'
import { DrizzleLearningSubmissionRepository } from './infrastructure/persistence/drizzle/learning-submission.repository'
import { DrizzleSchoolLearningAdmissionRepository } from './infrastructure/persistence/drizzle/school-learning-admission.repository'
import { DrizzleSchoolOriginAdmissionReader } from './infrastructure/persistence/drizzle/school-origin-admission.reader'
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

/**
 * C2b (Sistema Zero Escola): the badge delivers the drawing of the lesson's Pinta block from the
 * canonical object confirmed in C1 (`drafts`), through the canonical submission writer
 * (`execution.submit`, with the explicit admission). Only the badge authority reaches it.
 */
export function createSchoolLessonDeliveries(input: {
  db: Database
  clock: () => Date
  school: SchoolLearningScopeAuthority
  seats: SchoolSeatAuthority
  execution: Pick<LearningExecutionService, 'authorizeLesson' | 'submit'>
  drafts: Pick<SchoolLessonCreationsService, 'download'>
  sections: Pick<LearnerSectionProgressionService, 'assertBlock' | 'assertSubmissionBlock'>
  source: Pick<PintaLessonSourceService, 'load'>
}) {
  const { db, clock } = input
  return new SchoolLessonDeliveryService({
    execution: input.execution,
    admission: new SchoolLearningAdmissionService({
      seats: input.seats,
      store: new DrizzleSchoolLearningAdmissionRepository(db, clock),
    }),
    drafts: input.drafts,
    sections: input.sections,
    submissions: new DrizzleLearningSubmissionRepository(db, clock),
    copies: new DrizzleLearningGalleryCopyRepository(db, clock),
    source: input.source,
    schoolRequest: (actor) =>
      schoolLearningExecutionRequest({ school: actor.school, authority: input.school, clock }),
  })
}

/**
 * C3b (Sistema Zero Escola): os rascunhos da aula em casa do perfil que a família assumiu da escola,
 * pelo mesmo escritor canônico do tablet. A autorização só tem a autoridade da sessão do perfil
 * (`actors`, a fonte atual do Auth): a do crachá, a de responsável e o ciclo de vida da conta
 * recusam. O `SchoolOriginLessonCreationAccess` só deixa passar a origem institucional já admitida
 * (o perfil criado pela família segue no V1) e nunca admite.
 */
export function createSchoolOriginLessonCreations(input: {
  db: Database
  clock: () => Date
  actors: CurrentLearningActorAuthority
  courses: Pick<CourseRepository, 'findBlockLessonId'>
  lessons: LearningLessonExecutionAuthorization
  sections: Pick<LearnerSectionProgressionService, 'assertBlockReadOnly'>
}) {
  const { db, clock } = input
  const access = new SchoolOriginLessonCreationAccess({
    inner: new LessonCreationAccessService({
      actors: input.actors,
      parent: { read: refuse },
      lifecycle: { read: refuse },
      courses: input.courses,
      lessons: input.lessons,
      sections: input.sections,
      clock,
    }),
    admission: new DrizzleSchoolOriginAdmissionReader(db, clock),
  })
  return new SchoolOriginLessonCreationsService({
    creations: new NativeLessonCreationsService({
      access,
      creations: new DrizzleLearningLessonCreationsRepository(db, clock),
    }),
  })
}

/**
 * Revisão do C3b (Sistema Zero Escola): em casa, o perfil que a família assumiu da escola entrega o
 * desenho do bloco do Pinta da aula do objeto canônico confirmado (`drafts`, os rascunhos do C3b),
 * pelo gravador canônico (`execution.submit`). Nunca admite: a admissão (C3 ou crachá) tem de
 * existir antes da reserva da cópia. O perfil criado pela família segue na entrega V1.
 */
export function createSchoolOriginLessonDeliveries(input: {
  db: Database
  clock: () => Date
  execution: Pick<LearningExecutionService, 'authorizeLesson' | 'submit'>
  drafts: Pick<SchoolOriginLessonCreationsService, 'download'>
  sections: Pick<LearnerSectionProgressionService, 'assertBlock' | 'assertSubmissionBlock'>
  source: Pick<PintaLessonSourceService, 'load'>
  /** A sessão do perfil (as claims que o BFF conferiu), resolvida no Auth a cada efeito. */
  resolveRequest: (actor: LearningDeliveryActor) => Promise<NativeLearningExecutionRequest>
}) {
  const { db, clock } = input
  return new SchoolOriginLessonDeliveryService({
    execution: input.execution,
    admission: new DrizzleSchoolOriginAdmissionReader(db, clock),
    drafts: input.drafts,
    sections: input.sections,
    submissions: new DrizzleLearningSubmissionRepository(db, clock),
    copies: new DrizzleLearningGalleryCopyRepository(db, clock),
    source: input.source,
    resolveRequest: input.resolveRequest,
  })
}
