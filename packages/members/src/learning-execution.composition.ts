import type { CheckAccessService } from './application/access/check-access.service'
import type { AccessDecisionService } from './application/access-rights/access-decision.service'
import type { LearnerBandService } from './application/learner-band/learner-band.service'
import { LearnerActivityService } from './application/learning/learner-activity.service'
import type { LearnerLegacyRecordedAccessService } from './application/learning/learner-legacy-recorded-access.service'
import { LearnerLessonStateService } from './application/learning/learner-lesson-state.service'
import { LearnerLessonViewService } from './application/learning/learner-lesson-view.service'
import { LearnerProjectCheckService } from './application/learning/learner-project-check.service'
import { LearnerQuizService } from './application/learning/learner-quiz.service'
import type { LearnerSectionProgressionService } from './application/learning/learner-section-progression.service'
import { LearnerStudioBindingService } from './application/learning/learner-studio-binding.service'
import { LearnerSubmissionService } from './application/learning/learner-submission.service'
import { LearningAdultFamilyAccessService } from './application/learning/learning-adult-family-access.service'
import { LearningExecutionService } from './application/learning/learning-execution.service'
import { LearningLessonAuthorization } from './application/learning/learning-lesson-authorization'
import { LearningOwnIdentityService } from './application/learning/learning-own-identity.service'
import type { SectionProgressionService } from './application/learning/section-progression.service'
import type { SchoolLearningAdmissionService } from './application/school-access/school-learning-admission.service'
import { SchoolLessonAuthorization } from './application/school-access/school-lesson-authorization'
import type { CourseRepository } from './domain/ports/course-repository.port'
import type { LearningEventDeliveryLifecycleSource } from './domain/ports/learning-event-delivery-lifecycle.port'
import type { LearningRepository } from './domain/ports/learning-repository.port'
import type { OwnRegularSessionAuthority } from './domain/ports/own-regular-session-authority.port'
import type { SchoolLessonAssignmentSource } from './domain/ports/school-lesson-assignment.port'
import type { SchoolSeatAuthority } from './domain/ports/school-student-lessons.port'
import type { StaffLearningPreviewAuthority } from './domain/ports/staff-learning-preview-authority.port'
import type { StudioRuntimePolicy } from './domain/studio/runtime-policy'
import { DrizzleCreationSourceModeReader } from './infrastructure/persistence/drizzle/creation-source-control'
import { DrizzleCreationSourceGateReader } from './infrastructure/persistence/drizzle/creation-source-gate'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleFamilyAdultLicenseReader } from './infrastructure/persistence/drizzle/family-adult-license.repository'
import { DrizzleLearningActivityRepository } from './infrastructure/persistence/drizzle/learning-activity.repository'
import { DrizzleLearningCertificateRepository } from './infrastructure/persistence/drizzle/learning-certificate.repository'
import { DrizzleLearningConversationRepository } from './infrastructure/persistence/drizzle/learning-conversation.repository'
import { DrizzleLearningCourseProgressReader } from './infrastructure/persistence/drizzle/learning-course-progress.reader'
import { DrizzleLearningLessonAssetsReader } from './infrastructure/persistence/drizzle/learning-lesson-assets.reader'
import { DrizzleLearningLessonDraftReader } from './infrastructure/persistence/drizzle/learning-lesson-draft.reader'
import { DrizzleLearningLessonStateRepository } from './infrastructure/persistence/drizzle/learning-lesson-state.repository'
import { DrizzleLearningLiveLessonReader } from './infrastructure/persistence/drizzle/learning-live-lesson.reader'
import { DrizzleLearningLiveProjectReader } from './infrastructure/persistence/drizzle/learning-live-project.reader'
import { DrizzleLearningQuizAttemptRepository } from './infrastructure/persistence/drizzle/learning-quiz-attempt.repository'
import { DrizzleLearningSectionFactsReader } from './infrastructure/persistence/drizzle/learning-section-facts.reader'
import { DrizzleLearningSectionProgressRepository } from './infrastructure/persistence/drizzle/learning-section-progress.repository'
import { DrizzleLearningStudioBindingRepository } from './infrastructure/persistence/drizzle/learning-studio-binding.repository'
import { DrizzleLearningSubmissionRepository } from './infrastructure/persistence/drizzle/learning-submission.repository'
import { DrizzleLearningSubmissionDeliveryRepository } from './infrastructure/persistence/drizzle/learning-submission-delivery.repository'
import { DrizzleOwnedProfileCourseLicenseReader } from './infrastructure/persistence/drizzle/owned-profile-course-license.reader'
import { DrizzleSchoolOriginAdmissionReader } from './infrastructure/persistence/drizzle/school-origin-admission.reader'

export function createLearningExecution(input: {
  bands?: Pick<LearnerBandService, 'presentationOf'>
  db: Database
  clock: () => Date
  schoolSeats?: SchoolSeatAuthority
  /** C2: the badge's explicit admission before the first write (reads never admit). */
  schoolAdmission?: Pick<SchoolLearningAdmissionService, 'prepare'>
  /**
   * C2 review: the teacher's assignment, confirmed server to server by the schools service, is
   * the only thing that lifts the sequence lock of a badge lesson. Absent = the lock stays.
   */
  schoolAssignments?: SchoolLessonAssignmentSource
  courses: CourseRepository
  legacyAccess: Pick<CheckAccessService, 'requireById'>
  recorded: Pick<LearnerLegacyRecordedAccessService, 'read'>
  lifecycle: LearningEventDeliveryLifecycleSource
  decisions: Pick<AccessDecisionService, 'decide'>
  preview: StaffLearningPreviewAuthority
  regular: OwnRegularSessionAuthority
  runtimePolicy?: StudioRuntimePolicy
  sections: LearnerSectionProgressionService
  content: Pick<LearningRepository, 'getStructure'>
  projectEvaluator: Pick<SectionProgressionService, 'forStorage' | 'warmProjectCheck'>
}) {
  const { db, clock } = input
  const sections = input.sections
  const facts = new DrizzleLearningSectionFactsReader(db, clock),
    progress = new DrizzleLearningCourseProgressReader(db, clock)
  return new LearningExecutionService({
    schoolAuthorization: input.schoolSeats
      ? new SchoolLessonAuthorization({ seats: input.schoolSeats, courses: input.courses, clock })
      : undefined,
    schoolAdmission: input.schoolAdmission,
    schoolAssignments: input.schoolAssignments,
    // Revisão do C3: o tablet diz se o perfil da família guarda rascunhos pela fonte global.
    creationSource: new DrizzleCreationSourceModeReader(db),
    // Revisão do C3b: em casa, o perfil assumido da escola só recebe o escritor canônico já admitido.
    schoolOriginAdmission: new DrizzleSchoolOriginAdmissionReader(db, clock),
    // Virada, lote V5: a família e o adulto dizem onde guardam os rascunhos da aula pela fonte.
    creationSourceGate: new DrizzleCreationSourceGateReader(db),
    authorization: new LearningLessonAuthorization({
      own: new LearningOwnIdentityService({ regular: input.regular, clock }),
      adultFamily: new LearningAdultFamilyAccessService({
        regular: input.regular,
        licenses: new DrizzleFamilyAdultLicenseReader(db),
        profiles: new DrizzleOwnedProfileCourseLicenseReader(db, clock),
      }),
      courses: input.courses,
      legacy: input.legacyAccess,
      recorded: input.recorded,
      decisions: input.decisions,
      live: new DrizzleLearningLiveLessonReader(db),
      preview: input.preview,
      clock,
    }),
    sections,
    content: input.content,
    conversations: new DrizzleLearningConversationRepository(db, clock),
    submissions: new DrizzleLearningSubmissionRepository(db, clock),
    assets: new DrizzleLearningLessonAssetsReader(db, clock),
    lifecycle: input.lifecycle,
    runtimePolicy: input.runtimePolicy,
    submissionDelivery: new LearnerSubmissionService({
      sections,
      bindings: new DrizzleLearningStudioBindingRepository(db, clock),
      drafts: new DrizzleLearningLessonDraftReader(db, clock),
      submissions: new DrizzleLearningSubmissionRepository(db, clock),
      delivery: new DrizzleLearningSubmissionDeliveryRepository(db, clock),
    }),
    bindings: new LearnerStudioBindingService(
      new DrizzleLearningStudioBindingRepository(db, clock),
      sections,
    ),
    projects: new LearnerProjectCheckService({
      live: new DrizzleLearningLiveProjectReader(db, clock),
      evaluator: input.projectEvaluator,
      content: input.content,
      facts,
      activities: new DrizzleLearningActivityRepository(db, clock),
      sections: new DrizzleLearningSectionProgressRepository(db, clock),
      progress,
      quizzes: new DrizzleLearningQuizAttemptRepository(db, clock),
      submissions: new DrizzleLearningSubmissionRepository(db, clock),
      certificates: new DrizzleLearningCertificateRepository(db, clock),
      drafts: new DrizzleLearningLessonDraftReader(db, clock),
      bindings: new DrizzleLearningStudioBindingRepository(db, clock),
    }),
    projectWarmup: input.projectEvaluator,

    clock,
    progress,
    view: new LearnerLessonViewService({ courses: progress, sections, clock, bands: input.bands }),
    states: new LearnerLessonStateService({
      facts,
      sections,
      states: new DrizzleLearningLessonStateRepository(db, clock),
    }),
    quizzes: new LearnerQuizService({
      sections,
      clock,
      attempts: new DrizzleLearningQuizAttemptRepository(db, clock),
    }),
    activities: new LearnerActivityService({
      activities: new DrizzleLearningActivityRepository(db, clock),
      sections,
      clock,
    }),
  })
}
