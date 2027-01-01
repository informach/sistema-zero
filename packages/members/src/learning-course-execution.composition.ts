import type { CheckAccessService } from './application/access/check-access.service'
import type { AccessDecisionService } from './application/access-rights/access-decision.service'
import type { KidsProfileRegistry } from './application/gamification/get-gamification.service'
import { AdultCourseNextStepService } from './application/learning/adult-course-next-step.service'
import { CourseHelpService } from './application/learning/course-help.service'
import { CourseToolService } from './application/learning/course-tools'
import { LearnerCertificateService } from './application/learning/learner-certificate.service'
import { LearnerCertificateNameService } from './application/learning/learner-certificate-name.service'
import { LearnerContentDownloadService } from './application/learning/learner-content-download.service'
import { LearnerCourseService } from './application/learning/learner-course.service'
import { LearnerCoursesService } from './application/learning/learner-courses.service'
import type { LearnerLegacyRecordedAccessService } from './application/learning/learner-legacy-recorded-access.service'
import { LearnerParentCatalogService } from './application/learning/learner-parent-catalog.service'
import { LearnerSavedCoursesService } from './application/learning/learner-saved-courses.service'
import type { LearnerSectionProgressionService } from './application/learning/learner-section-progression.service'
import { LearningCourseAuthorization } from './application/learning/learning-course-authorization'
import { LearningOwnIdentityService } from './application/learning/learning-own-identity.service'
import type { ResolveLearnerExecutionService } from './application/learning/resolve-learner-execution.service'
import { ResolveLearningCourseDeliveryActorService } from './application/learning/resolve-learning-course-delivery-actor.service'
import { SchoolLessonAuthorization } from './application/school-access/school-lesson-authorization'
import type { AccessRightsRepository } from './domain/ports/access-rights-repository.port'
import type { CourseRepository } from './domain/ports/course-repository.port'
import type { EntitlementRepository } from './domain/ports/entitlement-repository.port'
import type { LearnerCertificateIdentityAuthority } from './domain/ports/learner-certificate-identity-authority.port'
import type { OwnRegularSessionAuthority } from './domain/ports/own-regular-session-authority.port'
import type { SchoolSeatAuthority } from './domain/ports/school-student-lessons.port'
import type { StaffLearningPreviewAuthority } from './domain/ports/staff-learning-preview-authority.port'
import { DrizzleAdultCourseNextStepRepository } from './infrastructure/persistence/drizzle/adult-course-next-step.repository'
import { CourseToolsRepository } from './infrastructure/persistence/drizzle/course-tools.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleLearningActivityRepository } from './infrastructure/persistence/drizzle/learning-activity.repository'
import { DrizzleLearningCertificateRepository } from './infrastructure/persistence/drizzle/learning-certificate.repository'
import { DrizzleLearningCertificateIssuance } from './infrastructure/persistence/drizzle/learning-certificate-issuance.repository'
import { DrizzleLearningConversationRepository } from './infrastructure/persistence/drizzle/learning-conversation.repository'
import { DrizzleLearningCourseCollectionReader } from './infrastructure/persistence/drizzle/learning-course-collection.reader'
import { DrizzleLearningCourseProgressReader } from './infrastructure/persistence/drizzle/learning-course-progress.reader'
import { DrizzleLearningCourseRatingRepository } from './infrastructure/persistence/drizzle/learning-course-rating.repository'
import { DrizzleLearningCourseStateReader } from './infrastructure/persistence/drizzle/learning-course-state.reader'
import { DrizzleLearningLiveLessonReader } from './infrastructure/persistence/drizzle/learning-live-lesson.reader'
import { DrizzleLearningParentCatalogReader } from './infrastructure/persistence/drizzle/learning-parent-catalog.reader'
import { DrizzleLearningSavedCourseRepository } from './infrastructure/persistence/drizzle/learning-saved-course.repository'

export function createLearningCourseExecution(input: {
  schoolSeats?: SchoolSeatAuthority
  db: Database
  clock: () => Date
  courses: CourseRepository
  familyCourseAccess?: import('./application/access/family-course-access').FamilyCourseAccess
  legacyAccess: Pick<CheckAccessService, 'requireById'>
  recorded: Pick<LearnerLegacyRecordedAccessService, 'read' | 'collection'>
  entitlements: Pick<EntitlementRepository, 'listActiveByUser'>
  decisions: Pick<AccessDecisionService, 'decide'>
  rights: Pick<AccessRightsRepository, 'evidence'>
  /** Lote FC1: o perfil Kids admitido na conta (no lugar do currículo da Jornada). */
  kidsRegistry: KidsProfileRegistry
  preview: StaffLearningPreviewAuthority
  regular: OwnRegularSessionAuthority
  certificateIdentity: LearnerCertificateIdentityAuthority
  learner: Pick<ResolveLearnerExecutionService, 'resolve'>
  sections: LearnerSectionProgressionService
}) {
  const { db, clock } = input,
    authorization = new LearningCourseAuthorization({
      courses: input.courses,
      legacy: input.legacyAccess,
      recorded: input.recorded,
      decisions: input.decisions,
      rights: input.rights,
      preview: input.preview,
      regular: input.regular,
      live: new DrizzleLearningLiveLessonReader(db),
      clock,
    }),
    own = new LearningOwnIdentityService({ regular: input.regular, clock })
  return {
    authorization,
    parentCatalog: new LearnerParentCatalogService({
      own,
      familyCourseAccess: input.familyCourseAccess,
      catalog: new DrizzleLearningParentCatalogReader(db, clock, input.kidsRegistry),
    }),
    collection: new LearnerCoursesService({
      own,
      recorded: input.recorded,
      familyCourseAccess: input.familyCourseAccess,
      entitlements: input.entitlements,
      courses: input.courses,
      facts: new DrizzleLearningCourseCollectionReader(db, clock),
      kidsRegistry: input.kidsRegistry,
      clock,
    }),
    materialActors: new ResolveLearningCourseDeliveryActorService({
      own,
      learner: input.learner,
      clock,
    }),
    courses: new LearnerCourseService({
      toolStore: new CourseToolsRepository(db, clock),
      schoolAuthorization: input.schoolSeats
        ? new SchoolLessonAuthorization({ seats: input.schoolSeats, courses: input.courses, clock })
        : undefined,
      authorization,
      catalogue: input.courses,
      state: new DrizzleLearningCourseStateReader(db, clock),
      ratings: new DrizzleLearningCourseRatingRepository(db, clock),
    }),
    // "Minha lista" (Família 1.8): identidade própria da classificação, sem autorização de curso.
    saved: new LearnerSavedCoursesService({
      own,
      courses: input.courses,
      saved: new DrizzleLearningSavedCourseRepository(db, clock),
    }),
    // O próximo passo do adulto (redesenho do Família pelo perfil Realizador, 12/12/2026).
    tools: new CourseToolService(
      authorization,
      input.courses,
      new CourseToolsRepository(db, clock),
    ),
    nextStep: new AdultCourseNextStepService({
      own,
      courses: input.courses,
      steps: new DrizzleAdultCourseNextStepRepository(db, clock),
    }),
    // A dúvida sobre o curso inteiro (Mesa da família, lote 4): a conversa em Recados.
    help: new CourseHelpService({
      authorization,
      conversations: new DrizzleLearningConversationRepository(db, clock),
    }),
    certificates: new LearnerCertificateService({
      own,
      authorization,
      courses: input.courses,
      certificates: new DrizzleLearningCertificateRepository(db, clock),
      issuance: new DrizzleLearningCertificateIssuance(db, clock),
      names: new LearnerCertificateNameService(input.certificateIdentity, clock),
      clock,
    }),
    downloads: new LearnerContentDownloadService({
      authorization,
      courses: input.courses,
      progress: new DrizzleLearningCourseProgressReader(db, clock),
      sections: input.sections,
      activities: new DrizzleLearningActivityRepository(db, clock),
      clock,
    }),
  }
}
export type LearningCourseExecution = ReturnType<typeof createLearningCourseExecution>
