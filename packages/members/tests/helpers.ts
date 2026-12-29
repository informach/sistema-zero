import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  bandTools,
  CREATOR_CAPABILITIES,
  type CreatorCapability,
  learnerToolsView,
  normalizeCapabilities,
} from '@sistemazero/core/creator-tools'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { parentRankingShown } from '@sistemazero/core/parent-controls'
import {
  canonicalHmacMessage,
  SESSION_EXPIRATION_HEADER,
  sha256Hex,
  signHmac,
} from '@sistemazero/core/security'
import { canonicalStaffRecipientDirectorySnapshot } from '@sistemazero/core/staff'
import { CheckAccessService } from '../src/application/access/check-access.service'
import { AccessCheckService } from '../src/application/access-check/access-check.service'
import { CreationCleanupService } from '../src/application/admin/creation-cleanup/creation-cleanup.service'
import { PreflightUserDataPurgeService } from '../src/application/admin/purge-user-data/preflight-user-data-purge.service'
import { PurgeUserDataService } from '../src/application/admin/purge-user-data/purge-user-data.service'
import { ConsumeAiUsageService } from '../src/application/ai-usage/consume-ai-usage.service'
import { GetAiCreditsService } from '../src/application/ai-usage/get-ai-credits.service'
import { GetAiUsageStatsService } from '../src/application/ai-usage/get-ai-usage-stats.service'
import { GetCourseAnalyticsService } from '../src/application/analytics/get-course-analytics.service'
import { BuyAvatarPartService } from '../src/application/avatar/buy-avatar-part.service'
import { EquipAvatarService } from '../src/application/avatar/equip-avatar.service'
import { GetAvatarService } from '../src/application/avatar/get-avatar.service'
import { GetAvatarsByProfilesService } from '../src/application/avatar/get-avatars-by-profiles.service'
import { SetAvatarPhotoService } from '../src/application/avatar/set-avatar-photo.service'
import { CenariosService } from '../src/application/cenarios/cenarios.service'
import { PublicacoesDeCenariosService } from '../src/application/cenarios/publicacoes.service'
import { GetChildrenStatsService } from '../src/application/children-stats/get-children-stats.service'
import {
  CourseAdminService,
  LessonAdminService,
  ModuleAdminService,
} from '../src/application/content-admin/content-admin.service'
import {
  CommitCreationUploadService,
  CompactCreationTombstonesService,
  DeleteCreationService,
  GetCreationDownloadService,
  ListCreationsService,
  ReserveCreationUploadService,
  resetToolOwnershipCacheForTests,
} from '../src/application/creations/creations.service'
import { LessonDraftAccessService } from '../src/application/creations/lesson-draft-access.service'
import { PintaLessonDraftService } from '../src/application/creations/pinta-lesson-draft.service'
import { RealizadorToolGate } from '../src/application/creator-tools/adult-tool-gate'
import type { ToolAccessService } from '../src/application/creator-tools/tool-access.service'
import { AwardGamificationService } from '../src/application/gamification/award-gamification.service'
import { ChallengeAdminService } from '../src/application/gamification/challenge-admin.service'
import { ClaimMissionService } from '../src/application/gamification/claim-mission.service'
import { ClaimUnitChestService } from '../src/application/gamification/claim-unit-chest.service'
import type { RankingBandReader } from '../src/application/gamification/general-ranking-access'
import { GetChallengeService } from '../src/application/gamification/get-challenge.service'
import { GetGamificationService } from '../src/application/gamification/get-gamification.service'
import { GetLeagueService } from '../src/application/gamification/get-league.service'
import { GetMissionsService } from '../src/application/gamification/get-missions.service'
import { GetRankingLeaderboardService } from '../src/application/gamification/get-ranking-leaderboard.service'
import { ListRankingService } from '../src/application/gamification/list-ranking.service'
import { RecordStudioActivityDayService } from '../src/application/gamification/record-studio-activity-day.service'
import { RecordStudioRemixService } from '../src/application/gamification/record-studio-remix.service'
import { SetVacationService } from '../src/application/gamification/set-vacation.service'
import { GetAttachmentDownloadService } from '../src/application/get-attachment-download/get-attachment-download.service'
import { RecordMaterialDownloadService } from '../src/application/get-attachment-download/record-material-download.service'
import { GetCertificateService } from '../src/application/get-certificate/get-certificate.service'
import { GetCourseProgressService } from '../src/application/get-course-progress/get-course-progress.service'
import { GetCourseRatingService } from '../src/application/get-course-rating/get-course-rating.service'
import { GetEbookDownloadService } from '../src/application/get-ebook-download/get-ebook-download.service'
import { GetMemberActivityService } from '../src/application/get-member-activity/get-member-activity.service'
import { GetMemberDetailService } from '../src/application/get-member-detail/get-member-detail.service'
import { GetMyCourseService } from '../src/application/get-my-course/get-my-course.service'
import { GrantEntitlementService } from '../src/application/grant-entitlement/grant-entitlement.service'
import { GrantManualEntitlementService } from '../src/application/grant-manual-entitlement/grant-manual-entitlement.service'
import { InviteGiftInviterService } from '../src/application/grant-manual-entitlement/invite-gift-inviter.service'
import { HelpService } from '../src/application/help/help.service'
import { IssueCertificateService } from '../src/application/issue-certificate/issue-certificate.service'
import { LearnerActivityService } from '../src/application/learning/learner-activity.service'
import { LearnerLessonStateService } from '../src/application/learning/learner-lesson-state.service'
import { LearnerLessonViewService } from '../src/application/learning/learner-lesson-view.service'
import { LearnerProjectCheckService } from '../src/application/learning/learner-project-check.service'
import { LearnerQuizService } from '../src/application/learning/learner-quiz.service'
import { LearnerSavedCoursesService } from '../src/application/learning/learner-saved-courses.service'
import { LearnerSectionProgressionService } from '../src/application/learning/learner-section-progression.service'
import { LearnerStudioBindingService } from '../src/application/learning/learner-studio-binding.service'
import { LearnerSubmissionService } from '../src/application/learning/learner-submission.service'
import { LearningService } from '../src/application/learning/learning.service'
import { LearningExecutionService } from '../src/application/learning/learning-execution.service'
import { LearningImportService } from '../src/application/learning/learning-import.service'
import { LearningOwnIdentityService } from '../src/application/learning/learning-own-identity.service'
import { LessonSectionGate } from '../src/application/learning/lesson-section-gate'
import { PintaLessonDeliveryService } from '../src/application/learning/pinta-lesson-delivery.service'
import { PintaLessonModelAuthoringService } from '../src/application/learning/pinta-lesson-model-authoring.service'
import { PintaLessonModelSourceService } from '../src/application/learning/pinta-lesson-model-source.service'
import { PintaLessonSourceService } from '../src/application/learning/pinta-lesson-source.service'
import { ResolveLearningCourseDeliveryActorService } from '../src/application/learning/resolve-learning-course-delivery-actor.service'
import { ResolveLearningDeliveryActorService } from '../src/application/learning/resolve-learning-delivery-actor.service'
import { SectionProgressionService } from '../src/application/learning/section-progression.service'
import { ListCatalogService } from '../src/application/list-catalog/list-catalog.service'
import { ListMembersService } from '../src/application/list-members/list-members.service'
import { ListMyCoursesService } from '../src/application/list-my-courses/list-my-courses.service'
import { LiveTeacherNotesService } from '../src/application/live-course/teacher-notes.service'
import { ManageEntitlementService } from '../src/application/manage-entitlement/manage-entitlement.service'
import { ParentControlsService } from '../src/application/parent-controls/parent-controls.service'
import { ParentReportPrefsService } from '../src/application/parent-report/report-prefs.service'
import { PensaProjectService } from '../src/application/pensa/project.service'
import { PensaTeamService } from '../src/application/pensa/team.service'
import { GetProfileAllowanceService } from '../src/application/profile-allowance/get-profile-allowance.service'
import { AdultProfileService } from '../src/application/profiles/adult-profile.service'
import { GetPublicProfileService } from '../src/application/profiles/get-public-profile.service'
import { KidsPeerAccessService } from '../src/application/profiles/kids-peer-access.service'
import { GetProfilesOverviewService } from '../src/application/profiles-overview/get-profiles-overview.service'
import { RefundPaymentService } from '../src/application/refund-payment/refund-payment.service'
import { RevokeEntitlementService } from '../src/application/revoke-entitlement/revoke-entitlement.service'
import { BuyRoomItemService } from '../src/application/room/buy-room-item.service'
import { GetRoomService } from '../src/application/room/get-room.service'
import { SaveRoomService } from '../src/application/room/save-room.service'
import { SaveCourseRatingService } from '../src/application/save-course-rating/save-course-rating.service'
import { AuthorizeAuthoringRuntimeService } from '../src/application/studio/authorize-authoring-runtime.service'
import { AuthorizeFreeRuntimeService } from '../src/application/studio/authorize-free-runtime.service'
import { AuthorizePythonAnalysisService } from '../src/application/studio/authorize-python-analysis.service'
import { FreeStudioAccessService } from '../src/application/studio/free-studio-access.service'
import { StudioSubmissionsAdminService } from '../src/application/studio-submissions-admin/studio-submissions-admin.service'
import { GetStudioUnlocksService } from '../src/application/studio-unlocks/get-studio-unlocks.service'
import { SubmitStudioProjectService } from '../src/application/submit-studio-project/submit-studio-project.service'
import { LearnerConversationsService } from '../src/application/teacher-threads/learner-conversations.service'
import { SystemTeamConversationsService } from '../src/application/teacher-threads/system-team-conversations.service'
import { TeacherThreadsService } from '../src/application/teacher-threads/teacher-threads.service'
import { UsageTimeService } from '../src/application/usage-time/usage-time.service'
import {
  RevokeCertificateService,
  ValidateCertificateService,
} from '../src/application/validate-certificate/validate-certificate.service'
import type { ZappyHistoryService } from '../src/application/zappy/zappy-history.service'
import type {
  CourseAudience,
  CourseLevel,
  CourseStatus,
  CourseTrack,
} from '../src/domain/course/course'
import { LessonNotFoundError } from '../src/domain/course/course.errors'
import { EntitlementAggregate } from '../src/domain/entitlement/entitlement.aggregate'
import { localDateSaoPaulo } from '../src/domain/gamification/gamification'
import { LearningIdentityUnavailableError } from '../src/domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../src/domain/learning/learning-storage-window'
import type { AuthGateway } from '../src/domain/ports/auth-gateway.port'
import type { ResolvedOffer } from '../src/domain/ports/catalog-gateway.port'
import type { HubAuthorActivity, HubGateway } from '../src/domain/ports/hub-gateway.port'
import type { LearningLessonDraftReader } from '../src/domain/ports/learning-lesson-draft-reader.port'
import {
  effectiveSelfOnly,
  type RankingSelfOnlyReader,
} from '../src/domain/ports/ranking-self-only.port'
import { StudioPythonProjectCheckUnavailableError } from '../src/domain/studio/python-project-check.errors'
import type { Env } from '../src/infrastructure/config/env'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import { DrizzleGamificationRepository } from '../src/infrastructure/persistence/drizzle/gamification.repository'
import { DrizzlePensaCheckpointsRepository } from '../src/infrastructure/persistence/drizzle/pensa-checkpoints.repository'
import { DrizzlePensaNarrationsRepository } from '../src/infrastructure/persistence/drizzle/pensa-narrations.repository'
import { DrizzlePensaOperationsRepository } from '../src/infrastructure/persistence/drizzle/pensa-operations.repository'
import { DrizzlePensaProjectCommands } from '../src/infrastructure/persistence/drizzle/pensa-project.commands'
import { DrizzlePensaProjectRepository } from '../src/infrastructure/persistence/drizzle/pensa-project.repository'
import { DrizzlePensaRewardsRepository } from '../src/infrastructure/persistence/drizzle/pensa-rewards.repository'
import { DrizzlePensaTeamRepository } from '../src/infrastructure/persistence/drizzle/pensa-team.repository'
import { EncryptedRankingCursorCodec } from '../src/infrastructure/security/ranking-cursor.codec'
import { createLearnerSubjectFactory } from '../src/interfaces/http/learner-subject'
import { createServer } from '../src/interfaces/http/server'
import { InMemoryAdultProfileRepository } from './fakes/adult-profile-in-memory'
import { InMemoryAiUsageRepository } from './fakes/ai-usage-in-memory'
import { CenariosEmMemoria } from './fakes/cenarios-in-memory'
import { PublicacoesEmMemoria } from './fakes/cenarios-publicacoes-in-memory'
import { InMemoryChallengeConfigRepository } from './fakes/challenge-config-in-memory'
import { createCourseExecutionHttpFixture } from './fakes/course-execution-http'
import { InMemoryCreationsRepository } from './fakes/creations-in-memory'
import {
  InMemoryHelpCollectionRepository,
  InMemoryHelpTutorialRepository,
} from './fakes/help-in-memory'
import {
  FakeCatalogGateway,
  InMemoryAnalyticsRepository,
  InMemoryAvatarRepository,
  InMemoryCertificateRepository,
  InMemoryCourseRatingRepository,
  InMemoryCourseRepository,
  InMemoryEntitlementRepository,
  InMemoryGamificationRepository,
  InMemoryPaymentRefundRepository,
  InMemoryProcessedWebhookRepository,
  InMemoryProgressRepository,
  InMemoryQuizAttemptRepository,
  InMemoryRoomRepository,
  InMemoryStudioSubmissionRepository,
  InMemoryStudioUnlockRepository,
  InMemoryTeacherThreadRepository,
  InMemoryVideoPositionRepository,
  silentLogger,
} from './fakes/in-memory'
import { InMemoryInviteGiftInviterRepository } from './fakes/invite-gift-inviters-in-memory'
import { InMemoryKidsJourneySnapshots } from './fakes/kids-journey-in-memory'
import { LearningEventLifecycleFixture } from './fakes/learning-event-lifecycle-fixture'
import { InMemoryLearningRepository } from './fakes/learning-in-memory'
import { InMemoryLearningSavedCourseRepository } from './fakes/learning-saved-courses-in-memory'
import { legacyRankingProtocolFixture } from './fakes/legacy-ranking-protocol-fixture'
import { InMemoryLessonDraftRepository } from './fakes/lesson-draft-in-memory'
import { InMemoryLessonObjectiveReferenceReader } from './fakes/lesson-objective-reference-reader'
import { InMemoryLiveLessonAccess } from './fakes/live-lesson-access-in-memory'
import { InMemoryNativeConversations } from './fakes/native-conversations-in-memory'
import {
  grantingLearnerStorageAuthority,
  InMemoryLearningActivityRepository,
  InMemoryLearningAppearanceReader,
  InMemoryLearningCourseProgressReader,
  InMemoryLearningLessonStateRepository,
  InMemoryLearningPlatformActionRepository,
  InMemoryLearningQuizAttemptRepository,
  InMemoryLearningSectionFactsReader,
  InMemoryLearningSectionProgressRepository,
  InMemoryLearningStudioBindingRepository,
  nativeCoordinates,
} from './fakes/native-learning-in-memory'
import { InMemoryLearningLessonAssetsReader } from './fakes/native-learning-lesson-assets'
import { nativeOwnGamificationFixture } from './fakes/native-own-gamification-fixture'
import { nativeOwnPersonaFixture } from './fakes/native-own-persona-fixture'
import { InMemoryNativeSubmissionDelivery } from './fakes/native-submission-delivery'
import { InMemoryParentControlsRepository } from './fakes/parent-controls-in-memory'
import { InMemoryStudioLessonBindingRepository } from './fakes/studio-lesson-binding-in-memory'
import { InMemoryUsageTimeRepository } from './fakes/usage-time-in-memory'
import { currentLearningActorFixture } from './support/learning-creation-context-fixture'

export const WEBHOOK_SECRET = 'test-gateway-secret-0123456789ab'

const quizFixtureCourses = new WeakMap<object, InMemoryCourseRepository>()

/** Monta o comando da revisão realmente publicada na fixture, como o GET usado pelo navegador. */
export async function quizRevisionForTest(app: object, blockId: string) {
  const courses = quizFixtureCourses.get(app),
    block = courses?.blocks.find((item) => item.id === blockId)
  if (!courses || !block) throw new Error('Quiz da fixture ausente.')
  await courses.findLessonWithContent(block.lessonId)
  if (!block.contentRevision) throw new Error('Revisão do quiz da fixture ausente.')
  return block.contentRevision
}
export const lessonBlockRevisionForTest = quizRevisionForTest

export function buildApp(
  opts: {
    currentRanking?: Pick<
      import('../src/application/gamification/current-ranking.service').CurrentRankingService,
      'monthly' | 'league' | 'publicPosition'
    > | null
    ownGamificationAuthority?: import('../src/domain/ports/current-learning-actor-authority.port').CurrentLearningActorAuthority
    personaAuthority?: import('../src/domain/ports/current-learning-actor-authority.port').CurrentLearningActorAuthority
    learningEventLifecycle?: import('../src/domain/ports/learning-event-delivery-lifecycle.port').LearningEventDeliveryLifecycleSource
    learnerStorageAuthority?: import('../src/domain/ports/learner-storage-authority.port').LearnerStorageAuthority
    guardianAuthority?: import('../src/domain/ports/guardian-authorization.port').GuardianAuthorizationAuthority
    authGateway?: import('../src/domain/ports/auth-gateway.port').AuthGateway
    moradaHouse?: import('../src/application/room/morada-house.service').MoradaHouseService
    now?: Date
    internalToken?: string
    internalFamily?: ConstructorParameters<typeof AccessCheckService>[4]
    /** Virada, lote V6: a fonte global que a lista e a baixa V1 dizem ao cliente. */
    creationSource?: import('../src/domain/ports/creation-source-mode.port').CreationSourceModeReader
    /** Virada, lote V7a: a rota privada dos bytes da importação (sem ela, a rota não existe). */
    creationSourceCutObjects?: import('../src/interfaces/http/routes/creation-source-cut-objects.routes').CreationSourceCutObjectsRoutesDeps
    requireAdmin?: boolean
    /** Limites da quota de IA (default 50/dia + 500/mês — os de produção). */
    aiLimits?: { daily: number; monthly: number }
    /** O leitor do "começaram o curso do presente" (Admin). */
    courseStarts?: import('../src/domain/ports/course-starts.port').CourseStartsReader
    skillsCoverage?: import('../src/domain/learning/skills-coverage').SkillsCoverageReader
    /** Conjuntos de aulas e evidências (lote 18); sem eles, as rotas respondem 424. */
    lessonSets?: Pick<
      import('../src/interfaces/http/routes/lesson-sets.routes').LessonSetsRoutesDeps,
      'admin' | 'catalog' | 'evidence'
    >
    /** Sistema Zero Escola (E4): o conteúdo da atividade da escola; sem ele, as rotas respondem 424. */
    schoolContent?: import('../src/application/school-content/school-content.service').SchoolContentService
    /** Oficinas da escola E-5: a turma do live materializada da agenda da escola. */
    schoolWorkshopsLive?: import('../src/interfaces/http/routes/school-workshops.routes').SchoolWorkshopsRoutesDeps['live']
    /** Oficinas da escola E-3: os cursos que a escola pode escolher. */
    schoolWorkshopContent?: import('../src/application/school-content/school-workshop-content.service').SchoolWorkshopContentService
    /** Sistema Zero Escola (E6): a regra do Zappy da escola nas chaves dos pais (sem ela, só os pais). */
    schoolZappy?: Pick<
      import('../src/application/school-access/school-zappy.service').SchoolZappyService,
      'control'
    > &
      Partial<
        Pick<
          import('../src/application/school-access/school-zappy.service').SchoolZappyService,
          'parentView'
        >
      >
    /** Probe do /readyz (default: pronto). */
    readiness?: () => Promise<{ ready: boolean; checks: Record<string, string> }>
    /** C2: o pedido escolar do crachá (o despachante das rotas nativas) e a projeção do curso. */
    schoolLearningRequest?: import('../src/interfaces/http/learning-execution-request').SchoolLearningRequestFactory
    schoolCourseDetail?: Parameters<typeof createCourseExecutionHttpFixture>[0]['schoolDetail']
    coursePromotion?: Parameters<typeof createServer>[0]['coursePromotion']
    coursePromotionSource?: Parameters<typeof createServer>[0]['coursePromotionSource']
    /** Jornada única (J7): a cópia `-adulto` que mudou para o canônico depois da conversão. */
    journeyCopies?: Parameters<typeof createServer>[0]['members']['journeyCopies']
    profileCapacity?: Parameters<typeof createServer>[0]['profileCapacity']
    kidsProfileAdmission?: Parameters<typeof createServer>[0]['kidsProfileAdmission']
    guardianProgress?: Parameters<typeof createServer>[0]['guardianProgress']
    parentReportAcceptance?: Parameters<typeof createServer>[0]['parentReportAcceptance']
    guardianChildrenStats?: import('../src/application/children-stats/get-guardian-children-stats.service').GetGuardianChildrenStatsService
    guardianChildBands?: import('../src/application/children-stats/get-guardian-child-bands.service').GetGuardianChildBandsService
    courseDownloads?: Parameters<typeof createCourseExecutionHttpFixture>[0]['downloads']
    /** Onde parei e ideia para casa (Mesa da família, lote 4). */
    courseNextStep?: Parameters<typeof createCourseExecutionHttpFixture>[0]['nextStep']
    /** Dúvida sobre o curso e transcrição da aula (Mesa da família, lote 4). */
    courseHelp?: import('../src/interfaces/http/routes/members.routes').MembersRoutesDeps['courseExecution']['help']
    lessonTranscripts?: import('../src/interfaces/http/routes/members.routes').MembersRoutesDeps['lessonTranscripts']
    parentCatalog?: Parameters<typeof createCourseExecutionHttpFixture>[0]['parentCatalog']
    getMemberToolUsage?: Parameters<typeof createServer>[0]['admin']['getMemberToolUsage']
    /** Virada, lote V3b: a conferência prévia da purga (padrão: pode seguir). */
    preflightUserDataPurge?: Parameters<typeof createServer>[0]['admin']['preflightUserDataPurge']
    conversationDirectory?: import('../src/domain/ports/staff-recipient-directory.port').StaffRecipientDirectorySource
    conversationAuthority?: import('../src/domain/ports/staff-conversation-authority.port').StaffConversationAuthority
    conversationProgress?: import('../src/domain/ports/staff-learner-lesson-progress-reader.port').StaffLearnerLessonProgressReader
    conversationReview?: NonNullable<Parameters<typeof createServer>[0]['conversations']>['review']
    zappy?: ZappyHistoryService
    /** Contas já cercadas por exclusão (simula a barreira durável do Postgres). */
    deletedAccountIds?: string[]
    /** O executor dos objetivos que rodam o jogo (o studio-runtime); sem ele, 503. */
    projectExecutor?: import('../src/domain/ports/project-execution-checker.port').ProjectExecutionChecker
    studioAuthoringPolicy?: import('../src/domain/studio/authoring-policy').StudioAuthoringPolicy
    studioRuntimePolicy?: import('../src/domain/studio/runtime-policy').StudioRuntimePolicy
    pythonProjectChecker?: Pick<
      import('../src/application/studio/python-project-checker.service').PythonProjectCheckerService,
      'grade'
    >
    sectionPythonLive?: Pick<
      import('../src/application/live/live-workspace.service').LiveWorkspaceService,
      'forSession'
    >
    learningLiveProject?: import('../src/domain/ports/learning-live-project-reader.port').LearningLiveProjectReader
    pintaLessonSource?: Pick<PintaLessonSourceService, 'load'>
    pintaLessonModelSource?: Pick<PintaLessonModelSourceService, 'load'>
    galleryStudioSource?: Pick<
      import('../src/application/learning/studio-gallery-source.service').StudioGallerySourceService,
      'load'
    >
    /** A leitura causal do Pinta na galeria da aula (o repositório real nos testes de banco). */
    galleryPintaCausal?: import('../src/application/learning/gallery-delivery.service').PintaCausalGallery
    /** Para quem a oficina de cenários está aberta (padrão dos testes: `equipe`). */
    cenariosModo?: import('../src/domain/cenarios/cenarios').ModoDosCenarios
    cenariosLista?: string[]
    /** O Molda de quem não é da equipe (padrão dos testes: tem). */
    cenariosProduto?: import('../src/domain/cenarios/cenarios').AberturaDosCenarios['produto']
    /** As faixas de ferramentas de quem não é da equipe (padrão dos testes: todas). */
    cenariosFaixas?: import('../src/domain/cenarios/cenarios').AberturaDosCenarios['faixas']
  } = {},
) {
  // MP-47 (29/12/2026): os nomes de quem convidou, guardados com a concessão do presente.
  const inviteGiftInviters = new InMemoryInviteGiftInviterRepository()
  // Cache de posse das criações é por processo: cada app de teste começa limpo.
  resetToolOwnershipCacheForTests()
  const clockRef = { now: opts.now ?? new Date('2026-06-02T12:00:00.000Z') }
  const clock = () => clockRef.now

  const courses = new InMemoryCourseRepository()
  const entitlements = new InMemoryEntitlementRepository(() =>
    courses.courses
      .filter((course) => course.audience === 'kids' && course.learner === 'parents')
      .map((course) => course.slug),
  )
  const cenariosRepo = new CenariosEmMemoria()
  const cenariosService = new CenariosService(cenariosRepo, clock, {
    modo: opts.cenariosModo ?? 'equipe',
    lista: new Set(opts.cenariosLista ?? []),
    produto: 'cenariosProduto' in opts ? opts.cenariosProduto : async () => true,
    faixas: opts.cenariosFaixas ?? (async () => ['basic', 'intermediate', 'professional']),
  })
  // O fake de progresso enxerga as aulas p/ espelhar o join das contagens `*Published`.
  const progress = new InMemoryProgressRepository(courses)
  const positions = new InMemoryVideoPositionRepository()
  const quizAttempts = new InMemoryQuizAttemptRepository()
  const studioSubmissions = new InMemoryStudioSubmissionRepository(courses)
  courses.onQuizGateChanged = (blockId) => quizAttempts.deleteByBlockId(blockId)
  const ratings = new InMemoryCourseRatingRepository()
  const certificates = new InMemoryCertificateRepository(
    (courseId) => courses.courses.find((c) => c.id === courseId)?.workloadHours,
  )
  const avatar = new InMemoryAvatarRepository()
  const room = new InMemoryRoomRepository()
  const studioUnlocks = new InMemoryStudioUnlockRepository()
  // Chaves dos pais (lote 2 de Famílias e Escolas): a posse do perfil é semeada no teste. A
  // gamificação lê a chave do ranking (lote 12), como o SQL lê `parent_controls`.
  const parentControlsRepo = new InMemoryParentControlsRepository()
  // gamification recebe avatar/room p/ a compra ATÔMICA (spendCoins concede a posse junto).
  const gamification = new InMemoryGamificationRepository({
    entitlements,
    courses,
    avatar,
    room,
    studioUnlocks,
    parentControls: parentControlsRepo,
  })
  const adultProfileRepository = new InMemoryAdultProfileRepository()
  const adultProfile = new AdultProfileService(
    adultProfileRepository,
    clock,
    avatar,
    opts.authGateway,
  )
  const processed = new InMemoryProcessedWebhookRepository()
  const catalog = new FakeCatalogGateway()
  const creations = new InMemoryCreationsRepository()
  const adultCreations = new InMemoryCreationsRepository('adult', creations.rows)
  // As artes da equipe (Pensa) consultam o índice das criações.
  const pensa = {
    projects: new Map<string, { userId: string; updatedAt: Date; [key: string]: unknown }>(),
    completedProjects: new Set<string>(),
  }
  const teacherThreadsRepo = new InMemoryTeacherThreadRepository(courses)
  const teacherThreads = new TeacherThreadsService(teacherThreadsRepo, clock)
  const nativeConversations = new InMemoryNativeConversations(
    clock,
    (id) => courses.courses.find((course) => course.id === id)?.title ?? null,
    (userId, blockId) => {
      const row = studioSubmissions.submissions.find(
        (row) => row.userId === userId && row.blockId === blockId,
      )
      return row
        ? { accountId: row.accountId ?? null, lessonId: row.lessonId, courseId: row.courseId }
        : null
    },
  )
  const aiUsage = new InMemoryAiUsageRepository()
  const challengeConfig = new InMemoryChallengeConfigRepository()
  const helpCollections = new InMemoryHelpCollectionRepository()
  const helpTutorials = new InMemoryHelpTutorialRepository(helpCollections)
  const help = new HelpService(helpCollections, helpTutorials, clock)
  const adultHelpCollections = new InMemoryHelpCollectionRepository()
  const adultHelpTutorials = new InMemoryHelpTutorialRepository(adultHelpCollections)
  const adultHelp = new HelpService(adultHelpCollections, adultHelpTutorials, clock)
  const consumeAiUsage = new ConsumeAiUsageService({
    aiUsage,
    dailyLimit: opts.aiLimits?.daily ?? 50,
    monthlyLimit: opts.aiLimits?.monthly ?? 500,
    clock,
  })
  const aiCredits = new GetAiCreditsService({
    aiUsage,
    dailyLimit: opts.aiLimits?.daily ?? 50,
    monthlyLimit: opts.aiLimits?.monthly ?? 500,
    clock,
  })

  // Curso ao vivo: as vagas (grants) das oficinas, semeáveis por teste.
  const liveLessonAccess = new InMemoryLiveLessonAccess(courses)
  const kidsJourneySnapshots = new InMemoryKidsJourneySnapshots(gamification)
  const parentControls = new ParentControlsService(
    parentControlsRepo,
    clock,
    opts.guardianAuthority ?? parentControlsRepo.authority(clock),
    opts.schoolZappy,
    // Trilhas por faixa (G1): a faixa pela idade do fake (sem entrada, a da faixa: Construtor).
    { ageBandOf: async (profileId) => gamification.ageBandOf(profileId) },
    // Proteção do menor (07/12): o Zappy nas ferramentas do fake (`kidsTools`, mais abaixo).
    { zappyInTools: async () => kidsTools.includes('ai') },
  )
  // Tempo de uso (lote 4): o relógio do teste anda com `clock`.
  const usageTimeRepo = new InMemoryUsageTimeRepository()
  const usageTime = new UsageTimeService(usageTimeRepo, parentControls, clock)
  // Trilhas por faixa (T8): as ferramentas da criança nos testes (a faixa Faísca por padrão; o teste
  // troca `kidsTools`). O adulto é Realizador.
  const kidsTools: CreatorCapability[] = [...bandTools(new Map(), 'faisca')]
  // Lote FA: o adulto pela regra real do core — a política da faixa (editável no teste por
  // `toolPolicy`) ∪ o que cada adulto já ganhou (`adultGranted`, a tabela adult_journey_grants).
  const toolPolicy = new Map<AgeBand, readonly CreatorCapability[]>()
  const adultGranted = new Map<string, CreatorCapability[]>()
  const realizadorToolsOf = (userId: string) =>
    learnerToolsView({
      band: 'realizador',
      ageBand: 'realizador',
      policy: toolPolicy,
      retained: [],
      legacyJourney: adultGranted.get(userId) ?? [],
    })
  const staffTools = {
    band: 'realizador' as const,
    capabilities: CREATOR_CAPABILITIES,
    upcoming: [],
    catalog: 'all' as const,
  }
  const toolAccessFake: Pick<
    ToolAccessService,
    'capabilitiesOf' | 'ofProfile' | 'ofAdult' | 'ofStaff' | 'forSession'
  > = {
    async forSession(identity, reading, staff) {
      if (staff) return staffTools
      if (identity.kind === 'adult_account') return realizadorToolsOf(identity.accountId)
      return learnerToolsView({
        band: reading.view.band,
        ageBand: reading.ageBand,
        policy: toolPolicy,
        retained: [],
        legacyJourney: [],
      })
    },
    async capabilitiesOf(learner) {
      if (learner.kind === 'staff') return CREATOR_CAPABILITIES
      return learner.kind === 'kids'
        ? [...kidsTools]
        : realizadorToolsOf(learner.userId).capabilities
    },
    ofStaff: () => staffTools,
    async ofProfile() {
      return {
        band: 'faisca',
        capabilities: normalizeCapabilities(kidsTools),
        upcoming: [],
        catalog: 'earned',
      }
    },
    async ofAdult(userId) {
      return realizadorToolsOf(userId)
    },
  }
  // Lote FA: o portão das ferramentas do adulto (a faixa Realizador do fake).
  const adultTools = new RealizadorToolGate(toolAccessFake)
  // O registro dos perfis Kids (a linha da admissão) do fake.
  const kidsRegistry = { owners: (ids: readonly string[]) => kidsJourneySnapshots.listOwners(ids) }
  const checkAccess = new CheckAccessService(
    courses,
    entitlements,
    kidsRegistry,
    clock,
    liveLessonAccess,
  )
  const awardGamification = new AwardGamificationService(gamification, clock, silentLogger)
  const accessCheck = new AccessCheckService(entitlements, clock, parentControls)
  // Decisão 5: o estorno do fluxo antigo sobre o mesmo falso das matrículas.
  const refundPayment = new RefundPaymentService({
    refunds: new InMemoryPaymentRefundRepository(entitlements),
    graceDays: 3,
    clock,
    logger: silentLogger,
  })
  const grant = new GrantEntitlementService({
    catalog,
    entitlements,
    graceDays: 3,
    newId: () => randomUUID(),
    logger: silentLogger,
    refunds: refundPayment,
  })
  const revoke = new RevokeEntitlementService({ entitlements, clock, logger: silentLogger })

  // Fake do hub: registra as notificações de mudança de acesso (grant) p/ asserção.
  // `showcaseByAuthors` é configurável por teste (default null = hub indisponível).
  const hubShowcaseByAuthors: {
    items: { authorId: string; title: string; playId: string | null; createdAt: string }[] | null
  } = { items: null }
  // Play-check do REMIX, semeável por teste: playId → {visible, authorId}. Ausente
  // do mapa → null (hub indisponível — o service NÃO grava o marco, fail-closed).
  const hubPlays = new Map<
    string,
    { visible: boolean; authorId: string | null; audience?: 'adult' | 'kids' }
  >()
  // Jogos publicados por PERFIL (perfil público kids), semeável por teste. Ausente do
  // mapa → null (hub indisponível → o service degrada p/ `games: []`).
  const hubGamesByAuthor = new Map<
    string,
    { title: string; playId: string | null; coverUrl: string | null; publishedAt: string }[]
  >()
  // Participação Clube/Mural por autor (ficha admin), semeável por teste.
  // `items: null` (default) = hub indisponível → cartões clube/mural viram null.
  const hubActivityByAuthors: { items: HubAuthorActivity[] | null } = { items: null }
  const adultCommunityAvailability = { value: true }
  const hub: HubGateway = {
    async canUseAdultShowcase() {
      return adultCommunityAvailability.value
    },
    async listShowcaseByAuthor(profileId, limit) {
      const items = hubGamesByAuthor.get(profileId)
      return items ? items.slice(0, limit) : null
    },
    async checkPlay(playId, audience = 'kids') {
      const play = hubPlays.get(playId)
      if (!play) return null
      return (play.audience ?? 'kids') === audience ? play : { visible: false, authorId: null }
    },
  }

  // Fake do auth (nomes/flag-público das crianças) p/ a liga kids — semeável por teste
  // via `authProfiles`. Ausente do mapa → perfil sem nome (a liga cai em "Colega").
  const authProfiles = new Map<string, { firstName: string; public: boolean }>()
  const authGateway: AuthGateway = {
    getAdultPublicIdentities: opts.authGateway?.getAdultPublicIdentities,
    async getAccountIdentities() {
      return []
    },
    async getProfileNames(ids) {
      const out = new Map<string, string>()
      for (const id of ids) {
        const p = authProfiles.get(id)
        if (p) out.set(id, p.firstName)
      }
      return out
    },
    async getProfileIdentities(ids) {
      const out = new Map<string, { firstName: string; public: boolean }>()
      for (const id of ids) {
        const p = authProfiles.get(id)
        if (p) out.set(id, { ...p })
      }
      return out
    },
  }

  const avatarsByProfiles = new GetAvatarsByProfilesService(avatar, gamification, clock)
  // Trilhas por faixa (G1): as faixas do fake (`gamification.learnerBands`, sem entrada Construtor,
  // e `learnerAgeBands`, sem entrada a mesma).
  const rankingBands: RankingBandReader = {
    bandsOf: async (userId, audience) =>
      audience === 'adult'
        ? { band: 'realizador', ageBand: 'realizador' }
        : { band: gamification.bandOf(userId), ageBand: gamification.ageBandOf(userId) },
  }
  const ranking = new ListRankingService(gamification, avatarsByProfiles, clock)
  // "Só para mim" (Arquiteto): os perfis aqui dentro aparecem sem nome nem foto para os colegas.
  // `rankingShownIds`: quem escolheu aparecer (`leagueSelfOnly: false`). O adulto sem escolha não
  // aparece (16/12/2026): a regra é a do leitor real (`effectiveSelfOnly`).
  const rankingSelfOnlyIds = new Set<string>()
  const rankingShownIds = new Set<string>()
  const rankingSelfOnly: RankingSelfOnlyReader = {
    selfOnly: async (ids, subjectKind) =>
      effectiveSelfOnly(
        ids,
        new Map([
          ...[...rankingShownIds].map((id) => [id, false] as const),
          ...[...rankingSelfOnlyIds].map((id) => [id, true] as const),
        ]),
        subjectKind,
      ),
  }
  const getRankingLeaderboard = new GetRankingLeaderboardService(
    gamification,
    ranking,
    clock,
    authGateway,
    new EncryptedRankingCursorCodec(WEBHOOK_SECRET),
    adultProfileRepository,
    accessCheck,
    parentControls,
    rankingBands,
    rankingSelfOnly,
  )

  const legacyLeagueRules = new GetLeagueService(
    gamification,
    clock,
    avatarsByProfiles,
    authGateway,
    adultProfileRepository,
    accessCheck,
    parentControls,
    rankingBands,
    rankingSelfOnly,
  )
  const rankingFixtureRoles = new Map<string, string>()
  const env = {
    NODE_ENV: 'test',
    MAX_REQUEST_BODY_BYTES: 64 * 1024,
    MAX_STUDIO_BODY_BYTES: 2 * 1024 * 1024,
  } as unknown as Env

  const learningRepository = new InMemoryLearningRepository()
  const studioBindings = new InMemoryStudioLessonBindingRepository()
  const preferencesRepository = new InMemoryLearningPreferencesRepository()
  // Etapa 2 da A1+A2: as rotas de aula resolvem o sujeito pelo Auth. O dublê padrão atesta o aluno
  // da sessão (janela de 2 s no relógio do teste); a negação é exercida pelos testes que a pedem.
  const learner = new ResolveLearnerExecutionService(
    opts.learnerStorageAuthority ?? grantingLearnerStorageAuthority(clock),
  )
  const sectionProgression = new SectionProgressionService(
    learningRepository,
    progress,
    quizAttempts,
    studioSubmissions,
    clock,
    certificates,
    creations,
    async (courseId) => (await courses.findCourseById(courseId))?.modality ?? 'recorded',
    awardGamification,
    opts.projectExecutor,
    async (courseId) => (await courses.findCourseById(courseId))?.audience ?? 'kids',
    opts.pythonProjectChecker
      ? {
          checker: opts.pythonProjectChecker,
          bindings: studioBindings,
          live: opts.sectionPythonLive,
        }
      : undefined,
    new InMemoryLessonObjectiveReferenceReader(courses),
  )
  const learnerSectionFacts = new InMemoryLearningSectionFactsReader({
    learning: learningRepository,
    courses,
    progress,
    quizzes: quizAttempts,
    submissions: studioSubmissions,
    certificates,
    positions,
    drafts: creations,
  })
  const learnerSectionProgress = new InMemoryLearningSectionProgressRepository(
    learningRepository,
    courses,
    gamification,
    clock,
  )
  const learnerSections = new LearnerSectionProgressionService({
    facts: learnerSectionFacts,
    sections: learnerSectionProgress,
    actions: new InMemoryLearningPlatformActionRepository(learningRepository, clock),
    appearance: new InMemoryLearningAppearanceReader(avatar, room),
    preferences: preferencesRepository,
    clock,
  })
  const sectionGate = new LessonSectionGate(learnerSections, sectionProgression, learningRepository)
  const learnerTestToken = opts.internalToken ?? LEARNING_TEST_INTERNAL_TOKEN
  const learnerSubject = createLearnerSubjectFactory({
    internalToken: learnerTestToken,
    learner,
    clock,
  })
  const learnerDraftReader: LearningLessonDraftReader = {
    read: async (context, _lessonId, tool, ids) => {
      const states = await creations.getDraftStates(
        nativeCoordinates(context).userId,
        tool,
        [...ids],
        context.kind === 'learner_profile' ? 'kids' : 'adult',
      )
      return Promise.all(
        states.map(async (state) => {
          const creation = await creations.get(
            nativeCoordinates(context).userId,
            tool,
            state.itemId,
            context.kind === 'learner_profile' ? 'kids' : 'adult',
          )
          if (!creation) throw new Error('Rascunho confirmado da fixture ausente.')
          return { ...state, formatVersion: creation.formatVersion }
        }),
      )
    },
  }
  // The isolated HTTP harness supplies commercial/Auth doubles; the real composition and SQL
  // authorization are qualified in the native execution integration cases, never by this double.
  const lifecycleFixture = new LearningEventLifecycleFixture(clock)
  const learningExecution = new LearningExecutionService({
    lifecycle: opts.learningEventLifecycle ?? lifecycleFixture,
    assets: new InMemoryLearningLessonAssetsReader(courses, studioSubmissions, studioBindings),
    runtimePolicy: opts.studioRuntimePolicy,
    authorization: {
      async lesson(actor, storage, lessonId, _action, expectedCourseSlug) {
        const lesson = await courses.findLessonWithContent(lessonId)
        if (!lesson?.isPublished) throw new LessonNotFoundError()
        if (
          expectedCourseSlug !== undefined &&
          (await courses.findCourseById(lesson.courseId))?.slug !== expectedCourseSlug
        )
          throw new LessonNotFoundError()
        const { course, entitlement } = await checkAccess.requireById(
          actor.accountId,
          lesson.courseId,
          actor.privileged,
          actor.userId,
          { lessonId },
        )
        const context = await storage.resolve(),
          window = captureLearningStorageWindow(context, clock),
          source = entitlement.toSnapshot()
        lifecycleFixture.observe(context)
        return {
          context: {
            ...context,
            executionWindow: {
              checkedAt: window.started.toISOString(),
              validUntil: new Date(window.deadline).toISOString(),
            },
          },
          lesson,
          course,
          privileged: actor.privileged,
          assertCurrent: window.assertCurrent,
          commerceAccessSource: {
            entitlementId: source.id,
            sourceKind: source.sourceKind,
            sourceId: source.sourceId,
            subscriptionId: source.subscriptionId,
          },
        }
      },
    },
    sections: learnerSections,
    content: learningRepository,
    submissionDelivery: new LearnerSubmissionService({
      sections: learnerSections,
      bindings: new InMemoryLearningStudioBindingRepository(courses, studioBindings),
      drafts: learnerDraftReader,
      submissions: {
        find: (context, _lessonId, blockId) =>
          studioSubmissions.getOne(nativeCoordinates(context).userId, blockId),
      },
      delivery: new InMemoryNativeSubmissionDelivery(
        studioSubmissions,
        courses,
        clock,
        async (context, command) => {
          const lesson = await courses.findLesson(command.lessonId),
            course = lesson && (await courses.findCourseById(lesson.courseId))
          if (!lesson || !course) throw new Error('Aula da fixture ausente.')
          nativeConversations.registerSubmissionContext(
            context,
            { audience: course.audience, scopeKey: 'profile' },
            command.blockId,
            { courseId: course.id, lessonId: lesson.id, title: lesson.title },
          )
          if (!command.message) return
          await nativeConversations.learner.post(
            context,
            { audience: course.audience, scopeKey: 'profile' },
            {
              id: command.id,
              target: {
                kind: 'context',
                contextType: 'studio_submission',
                contextRef: command.blockId,
              },
              body: command.message,
              spoken: command.messageSpoken === true,
              authorName: null,
              helpContext: null,
            },
            { courseId: course.id, lessonId: lesson.id, title: lesson.title },
          )
        },
        gamification,
      ),
    }),
    submissions: {
      find: (context, _lessonId, blockId) =>
        studioSubmissions.getOne(nativeCoordinates(context).userId, blockId),
    },
    bindings: new LearnerStudioBindingService(
      new InMemoryLearningStudioBindingRepository(courses, studioBindings),
      learnerSections,
    ),
    projects: new LearnerProjectCheckService({
      live: opts.learningLiveProject ?? {
        read: async () => {
          throw new StudioPythonProjectCheckUnavailableError()
        },
      },
      evaluator: sectionProgression,
      content: learningRepository,
      facts: learnerSectionFacts,
      activities: new InMemoryLearningActivityRepository(learningRepository),
      sections: learnerSectionProgress,
      progress: new InMemoryLearningCourseProgressReader(courses, progress, positions),
      quizzes: {
        summarize: async (context, lessonId) => {
          const lesson = await courses.findLessonWithContent(lessonId)
          return quizAttempts.summarizeByBlockIds(
            nativeCoordinates(context).userId,
            lesson?.blocks.map((block) => block.id) ?? [],
          )
        },
      },
      submissions: {
        summarize: async (context, lessonId) => {
          const lesson = await courses.findLessonWithContent(lessonId)
          return studioSubmissions.summarizeByBlockIds(
            nativeCoordinates(context).userId,
            lesson?.blocks.map((block) => block.id) ?? [],
          )
        },
      },
      certificates: {
        find: (context, courseId) =>
          certificates.findByUserAndCourse(nativeCoordinates(context).userId, courseId),
      },
      drafts: learnerDraftReader,
      bindings: new InMemoryLearningStudioBindingRepository(courses, studioBindings),
    }),
    projectWarmup: sectionProgression,
    conversations: nativeConversations.learner,
    clock,
    progress: new InMemoryLearningCourseProgressReader(courses, progress, positions),
    view: new LearnerLessonViewService({
      courses: new InMemoryLearningCourseProgressReader(courses, progress, positions),
      sections: learnerSections,
      clock,
    }),
    states: new LearnerLessonStateService({
      states: new InMemoryLearningLessonStateRepository(
        courses,
        progress,
        positions,
        clock,
        gamification,
      ),
      facts: learnerSectionFacts,
      sections: learnerSections,
    }),
    quizzes: new LearnerQuizService({
      attempts: new InMemoryLearningQuizAttemptRepository(
        courses,
        quizAttempts,
        clock,
        gamification,
      ),
      sections: learnerSections,
      clock,
    }),
    activities: new LearnerActivityService({
      activities: new InMemoryLearningActivityRepository(learningRepository),
      sections: learnerSections,
      clock,
    }),
  })
  const learning = new LearningService(
    learningRepository,
    courses,
    checkAccess,
    progress,
    clock,
    teacherThreads,
    sectionProgression,
    sectionGate,
  )
  const drafts = new InMemoryLessonDraftRepository(
    courses,
    learningRepository,
    opts.studioAuthoringPolicy,
  )
  const lessonDraftAccess = new LessonDraftAccessService(
    courses,
    checkAccess,
    progress,
    sectionProgression,
    () => clock().getTime(),
  )
  const submitStudio = new SubmitStudioProjectService(
    checkAccess,
    courses,
    progress,
    studioSubmissions,
    awardGamification,
    teacherThreads,
    silentLogger,
    () => randomUUID(),
    clock,
    sectionProgression,
    studioBindings,
    creations,
  )
  const authorizeAuthoringRuntime = new AuthorizeAuthoringRuntimeService(
    drafts,
    opts.studioRuntimePolicy,
  )
  const getStudioUnlocks = new GetStudioUnlocksService(gamification, studioUnlocks, silentLogger)
  const authorizeFreeRuntime = new AuthorizeFreeRuntimeService(
    new FreeStudioAccessService(accessCheck, getStudioUnlocks, toolAccessFake),
    opts.studioRuntimePolicy,
    opts.studioAuthoringPolicy,
    () => clock().getTime(),
  )
  const galleryCopies = new InMemoryGalleryCopyRepository()
  const gallery = new GalleryDeliveryService(
    courses,
    checkAccess,
    progress,
    sectionProgression,
    creations,
    studioSubmissions,
    submitStudio,
    galleryCopies,
    opts.galleryStudioSource,
    opts.galleryPintaCausal,
  )
  const getMissions = new GetMissionsService(
    gamification,
    accessCheck,
    clock,
    new ListMyCoursesService(
      entitlements,
      courses,
      progress,
      positions,
      gamification,
      clock,
      kidsRegistry,
    ),
    liveLessonAccess,
    hub,
  )
  // Synthetic Auth protocol source: SQL/real-Auth acceptance is a separate probe.
  const conversationAuthority = opts.conversationAuthority ?? {
    async read(request: import('@sistemazero/core/staff').StaffConversationRequest) {
      return {
        state: 'resolved' as const,
        request,
        role: 'staff' as const,
        userVersion: 1,
        checkedAt: clock().toISOString(),
        validUntil: new Date(clock().getTime() + 2000).toISOString(),
      }
    },
  }
  const conversationDirectory = opts.conversationDirectory ?? {
    async read(request: import('@sistemazero/core/staff').StaffRecipientDirectoryRequest) {
      const operator = await conversationAuthority.read({ actor: request.actor, action: 'read' })
      if (operator.state !== 'resolved') throw new Error('Equipe indisponível na fixture.')
      // Absence is factual in this fixture. Tests that initiate a child conversation provide explicit directory facts.
      const records =
          request.query.kind === 'select'
            ? request.query.profileIds.map((profileId) => ({ profileId, profile: null }))
            : [],
        page = { total: 0, nextCursor: null }
      return {
        source: 'staff-recipient-directory-v1' as const,
        request,
        operator,
        records,
        page,
        snapshotHash: sha256Hex(canonicalStaffRecipientDirectorySnapshot({ records, page })),
      }
    },
  }
  // Dublês de transporte do protocolo de arquivos. Autoridade/origem nativas são provadas no SQL e no probe Auth.
  const protocolOwner = (actor: LearningDeliveryActor) =>
    actor.kind === 'learner_profile'
      ? {
          userId: actor.actor.profileId,
          accountId: actor.actor.userId,
          subjectKind: 'learner_profile' as const,
          privileged: false,
        }
      : {
          userId: actor.accountId,
          accountId: actor.accountId,
          subjectKind: 'adult_account' as const,
          privileged: false,
        }
  // Atalho do harness em memória (sem o Auth): o par de ids decide o tipo, como no fake.
  const legacyOwner = (actor: { userId: string; accountId: string; privileged: boolean }) => ({
    ...actor,
    subjectKind:
      actor.userId === actor.accountId ? ('adult_account' as const) : ('learner_profile' as const),
  })
  const pintaProtocolFixture = new PintaLessonDeliveryService(
    courses,
    checkAccess,
    progress,
    sectionProgression,
    creations,
    studioSubmissions,
    submitStudio,
    galleryCopies,
    opts.pintaLessonSource ?? new PintaLessonSourceService(),
  )
  const courseHttpServices = {
    listMyCourses: new ListMyCoursesService(
      entitlements,
      courses,
      progress,
      positions,
      gamification,
      clock,
      kidsRegistry,
    ),
    getMyCourse: new GetMyCourseService(
      checkAccess,
      courses,
      progress,
      positions,
      ratings,
      gamification,
    ),

    resolveAttachment: new GetAttachmentDownloadService(checkAccess, courses, progress),
    recordMaterialDownload: new RecordMaterialDownloadService(
      new GetAttachmentDownloadService(checkAccess, courses, progress),
      courses,
      learningRepository,
      sectionProgression,
      clock,
    ),
    resolveEbook: new GetEbookDownloadService(checkAccess, courses, progress, sectionGate),

    getProgress: new GetCourseProgressService(checkAccess, courses, progress),

    getCourseRating: new GetCourseRatingService(checkAccess, ratings),
    saveCourseRating: new SaveCourseRatingService(checkAccess, ratings, awardGamification, clock),

    getCertificate: new GetCertificateService(
      checkAccess,
      courses,
      progress,
      certificates,
      sectionGate,
    ),
    issueCertificate: new IssueCertificateService(
      checkAccess,
      courses,
      progress,
      certificates,
      awardGamification,
      clock,
      learningRepository,
      sectionProgression,
      opts.authGateway,
    ),
  }
  // Fontes sintéticas declaradas desta fixture HTTP; o probe separado usa Auth e SQL reais.
  const courseHttpOwn = new LearningOwnIdentityService({
    clock,
    regular: {
      read: async (request) => ({
        state: 'resolved',
        request,
        accountId: request.actor.userId,
        role: 'customer',
        userVersion: 1,
        checkedAt: clock().toISOString(),
        validUntil: new Date(clock().getTime() + 2000).toISOString(),
      }),
    },
  })
  const savedCourses = new InMemoryLearningSavedCourseRepository(courses, clock)
  const courseHttpExecution = createCourseExecutionHttpFixture({
    // Catálogo desta fixture em memória; a fronteira Auth/SQL é exercitada no probe nativo.
    parentCatalog: opts.parentCatalog ?? {
      async list(request, audience) {
        const own = await courseHttpOwn.resolve(request)
        if (own.context.kind !== 'adult_account')
          throw new Error('Catálogo parental exige conta própria.')
        const items = await new ListCatalogService(
          courses,
          entitlements,
          gamification,
          clock,
          kidsRegistry,
        ).execute(own.context.accountId, false, audience, own.context.accountId, 'parents')
        own.assertCurrent()
        return { courses: items }
      },
    },
    downloads: opts.courseDownloads,
    schoolDetail: opts.schoolCourseDetail,
    nextStep: opts.courseNextStep,
    saved: new LearnerSavedCoursesService({ own: courseHttpOwn, courses, saved: savedCourses }),
    legacy: courseHttpServices,
    courses,
    certificates,
    clock,
    materialActors: new ResolveLearningCourseDeliveryActorService({
      own: courseHttpOwn,
      learner,
      clock,
    }),
  })
  // O cron conserva seu serviço V1; as rotas parentais usam autoridade atual separada.
  const legacyChildrenStats = new GetChildrenStatsService(
    gamification,
    courses,
    progress,
    studioSubmissions,
    learningRepository,
    clock,
    kidsRegistry,
    hub,
  )
  const app = createServer({
    conversations: {
      learner: new LearnerConversationsService(nativeConversations.learner, clock),
      team: new SystemTeamConversationsService({
        authority: conversationAuthority,
        directory: conversationDirectory,
        targets: nativeConversations.targets,
        conversations: nativeConversations.staff,
        inbox: nativeConversations.inbox,
        reads: nativeConversations.reads,
        progress: opts.conversationProgress ?? {
          observations: async () => ({ history: [], hasMore: false }),
          saveObservation: async () => ({ history: [], hasMore: false }),
          read: async () => {
            throw new Error('Leitura privada de progresso não configurada na fixture.')
          },
          report: async () => {
            throw new Error('Relatório privado não configurado na fixture.')
          },
          evidence: async () => {
            throw new Error('Evidência privada não configurada na fixture.')
          },
          pintaEvidence: async () => {
            throw new Error('Desenho privado não configurado na fixture.')
          },
        },
        clock,
      }),
      review: opts.conversationReview ?? {
        current: async () => {
          throw new Error('Entrega privada não configurada na fixture.')
        },
        previous: async () => {
          throw new Error('Versão anterior privada não configurada na fixture.')
        },
        restore: async () => {
          throw new Error('Restauração privada não configurada na fixture.')
        },
        markReviewed: async () => {
          throw new Error('Revisão privada não configurada na fixture.')
        },
        pinta: async () => {
          throw new Error('Documento privado não configurado na fixture.')
        },
        async gallery() {
          throw new Error('Private gallery review source not configured in this fixture.')
        },
      },
      learnerSubject,
      internalToken: learnerTestToken,
      requireAdminEnabled: opts.requireAdmin ?? false,
    },
    guardianProgress: opts.guardianProgress,
    parentReportAcceptance: opts.parentReportAcceptance,
    profileCapacity: opts.profileCapacity,
    kidsProfileAdmission: opts.kidsProfileAdmission,
    pythonAnalysis: new AuthorizePythonAnalysisService({
      authoring: authorizeAuthoringRuntime,
      free: authorizeFreeRuntime,
    }),
    learning: {
      execution: learningExecution,
      gallery: {
        prepare: (request, ...args) => gallery.prepare(legacyOwner(request.actor), ...args),
        commit: (actor, ...args) => gallery.commit(protocolOwner(actor), ...args),
      },
      pintaDelivery: {
        prepare: (request, ...args) =>
          pintaProtocolFixture.prepare(legacyOwner(request.actor), ...args),
        commit: (actor, ...args) => pintaProtocolFixture.commit(protocolOwner(actor), ...args),
      },
      preferences: new LearningPreferencesService(preferencesRepository),
      learner,
      learnerSubject,
      clock,

      learning,
      imports: new LearningImportService(drafts, courses),
      drafts,
      pintaModels: new PintaLessonModelAuthoringService(
        drafts,
        opts.pintaLessonModelSource ?? new PintaLessonModelSourceService(),
      ),
      authorizeStudioRuntime: authorizeAuthoringRuntime,
      internalToken: learnerTestToken,
      requireAdminEnabled: true,
    },
    env,
    logger: silentLogger,
    accountDeletionFence: {
      isFenced: async (accountId: string) => opts.deletedAccountIds?.includes(accountId) ?? false,
    },
    readiness: opts.readiness ?? (async () => ({ ready: true, checks: { db: 'ok' } })),
    coursePromotion: opts.coursePromotion,
    coursePromotionSource: opts.coursePromotionSource,
    ...(opts.creationSourceCutObjects
      ? { creationSourceCutObjects: opts.creationSourceCutObjects }
      : {}),
    members: {
      ...(opts.creationSource ? { creationSource: opts.creationSource } : {}),
      journeyCopies: opts.journeyCopies,
      learnerSubject,
      schoolLearningRequest: opts.schoolLearningRequest,
      execution: learningExecution,
      adultTools,
      listCatalog: new ListCatalogService(courses, entitlements, gamification, clock, kidsRegistry),
      accessCheck: new AccessCheckService(entitlements, clock, parentControls),
      ...courseHttpServices,
      courseExecution: opts.courseHelp
        ? { ...courseHttpExecution, help: opts.courseHelp }
        : courseHttpExecution,
      ...(opts.lessonTranscripts ? { lessonTranscripts: opts.lessonTranscripts } : {}),

      authorizeFreeRuntime,
      teacherThreads,
      profileAllowance: new GetProfileAllowanceService(
        entitlements,
        clock,
        { defaultMaxProfiles: 1 },
        undefined,
        courses,
      ),
      consumeAiUsage,
      aiCredits,
      parentControls,
      usageTime,
      zappy: opts.zappy,

      getGamification: new GetGamificationService(
        gamification,
        clock,
        kidsRegistry,
        parentControls,
        accessCheck,
      ),
      getChallenge: new GetChallengeService(gamification, challengeConfig, clock),
      getStudioUnlocks,
      getMissions,
      claimMission: new ClaimMissionService(
        gamification,
        accessCheck,
        clock,
        liveLessonAccess,
        getMissions,
      ),
      claimUnitChest: new ClaimUnitChestService(checkAccess, courses, progress, awardGamification),
      recordRemix: new RecordStudioRemixService(accessCheck, hub, awardGamification, adultTools),
      recordStudioActivity: new RecordStudioActivityDayService(
        accessCheck,
        awardGamification,
        adultTools,
      ),
      setVacation: new SetVacationService(gamification, clock),
      getLeague: legacyLeagueRules,
      currentRanking:
        opts.currentRanking === null
          ? undefined
          : (opts.currentRanking ??
            legacyRankingProtocolFixture({
              league: legacyLeagueRules,
              ranking: getRankingLeaderboard,
              roleOf: (id) => rankingFixtureRoles.get(id) ?? 'customer',
            })),
      getRankingLeaderboard,
      kidsPeerAccess: new KidsPeerAccessService({
        actors: {
          resolve: async (actor) =>
            currentLearningActorFixture(
              actor.kind === 'adult_account'
                ? {
                    kind: 'adult_account',
                    accountId: actor.accountId,
                    role: 'customer',
                    clock,
                    deliveryActor: actor,
                    authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
                  }
                : {
                    kind: 'learner_profile',
                    profileId: actor.actor.profileId,
                    creatorAccountSnapshotId:
                      kidsJourneySnapshots.owners.get(actor.actor.profileId) ?? actor.actor.userId,
                    authorizerAccountId: actor.actor.userId,
                    familyId: '90000000-0000-4000-8000-000000000077',
                    financialOriginAccountId: actor.actor.userId,
                    clock,
                    deliveryActor: actor,
                    authCreatedAtUTC6: '2026-01-01T00:00:00.000002Z',
                  },
            ),
        },
        ages: {
          read: async (ids) => ({
            today: localDateSaoPaulo(clock()),
            bands: ids.map((profileId) => ({ profileId, band: gamification.ageBandOf(profileId) })),
          }),
        },
        identities: authGateway,
      }),
      guardianChildrenStats: opts.guardianChildrenStats,
      guardianChildBands: opts.guardianChildBands,
      parentReportPrefs: new ParentReportPrefsService({
        identity: {
          resolve: async () => {
            throw new LearningIdentityUnavailableError()
          },
        },
        preferences: {
          readOwn: async () => {
            throw new LearningIdentityUnavailableError()
          },
          writeOwn: async () => {
            throw new LearningIdentityUnavailableError()
          },
        },
      }),
      ownGamification: nativeOwnGamificationFixture({
        clock,
        gamification,
        kids: kidsRegistry,
        parents: parentControls,
        courses,
        entitlements,
        access: accessCheck,
        courseAccess: checkAccess,
        progress: new InMemoryLearningCourseProgressReader(courses, progress, positions),
        live: liveLessonAccess,
        community: hub,
        creators: kidsJourneySnapshots.owners,
        authority: opts.ownGamificationAuthority,
        tools: toolAccessFake,
      }),
      persona: nativeOwnPersonaFixture({
        avatar,
        room,
        coins: gamification,
        rewards: awardGamification,
        clock,
        morada: opts.moradaHouse,
        creators: kidsJourneySnapshots.owners,
        authority: opts.personaAuthority,
      }),
      getAvatar: new GetAvatarService(avatar, gamification),
      buyAvatarPart: new BuyAvatarPartService(avatar, gamification, awardGamification, clock),
      equipAvatar: new EquipAvatarService(avatar, clock),
      setAvatarPhoto: new SetAvatarPhotoService(avatar, clock),
      getAvatarsByProfiles: avatarsByProfiles,
      getPublicProfile: new GetPublicProfileService(
        gamification,
        avatar,
        room,
        hub,
        clock,
        kidsRegistry,
        adultProfileRepository,
        opts.moradaHouse,
        opts.authGateway,
        async (viewerId) =>
          parentRankingShown(
            await parentControls.forChild(viewerId),
            gamification.ageBandOf(viewerId),
          ),
        rankingSelfOnly,
      ),
      moradaHouse: opts.moradaHouse,
      getRoom: new GetRoomService(room, gamification, opts.moradaHouse),
      saveRoom: new SaveRoomService(room, clock, undefined, opts.moradaHouse),
      buyRoomItem: new BuyRoomItemService(
        room,
        gamification,
        awardGamification,
        clock,
        opts.moradaHouse,
      ),
      internalToken: opts.internalToken,
    },
    pensa: (() => {
      // Other-domain tests do not exercise Pensa persistence. Native Pensa tests
      // use a real disposable database in their own fixture, rather than a second rule engine.
      const repo = new DrizzlePensaProjectRepository(
        createDbConnection('postgres://postgres@127.0.0.1:1/pensa_unconfigured_test').db,
        clock,
      )
      const limits = { dailyLimit: 20, monthlyLimit: 200 }
      const commands = new DrizzlePensaProjectCommands(repo, limits)
      const projects = new PensaProjectService(commands)
      const team = new PensaTeamService(
        new DrizzlePensaTeamRepository({
          projects: commands,
          authGateway,
          avatars: avatarsByProfiles,
          accessCheck,
          kidsRegistry,
          tools: toolAccessFake,
          studioUnlocks: new GetStudioUnlocksService(gamification, studioUnlocks, silentLogger),
          creations,
          creationDownload: new GetCreationDownloadService(creations),
          adultCreations,
          adultCreationDownload: new GetCreationDownloadService(adultCreations),
          adultProfiles: adultProfileRepository,
        }),
      )
      return {
        adultTools,
        store: repo,
        projects,
        team,
        operations: new DrizzlePensaOperationsRepository(commands, limits),
        checkpoints: new DrizzlePensaCheckpointsRepository(repo),
        narrations: new DrizzlePensaNarrationsRepository(repo),
        rewards: new DrizzlePensaRewardsRepository(
          repo.db,
          (tx) =>
            new AwardGamificationService(
              {
                award: (input) =>
                  new DrizzleGamificationRepository(repo.db).awardInTransaction(tx, input),
              },
              clock,
              silentLogger,
            ),
        ),
        accessCheck,
        tools: toolAccessFake,
        credits: aiCredits,
        parentControls,
        internalToken: opts.internalToken,
      }
    })(),
    adultProfiles: { service: adultProfile, internalToken: opts.internalToken },
    adultCreatorState: {
      tools: toolAccessFake,
      profiles: adultProfile,
      internalToken: opts.internalToken,
    },
    cenarios: {
      cenarios: cenariosService,
      publicacoes: new PublicacoesDeCenariosService(
        new PublicacoesEmMemoria(cenariosRepo),
        cenariosRepo,
        cenariosService,
        clock,
      ),
      internalToken: opts.internalToken,
    },
    creations: {
      pintaLessonSeal: {
        kids: new PintaLessonDraftService(
          creations,
          new LessonDraftAccessService(courses, checkAccess, progress, sectionProgression),
          new CommitCreationUploadService(creations, clock),
        ),
        adult: new PintaLessonDraftService(
          adultCreations,
          new LessonDraftAccessService(courses, checkAccess, progress, sectionProgression),
          new CommitCreationUploadService(adultCreations, clock),
        ),
      },
      adult: {
        list: new ListCreationsService(adultCreations),
        reserveUpload: new ReserveCreationUploadService(
          adultCreations,
          new AccessCheckService(entitlements, clock, parentControls),
          clock,
          new LessonDraftAccessService(courses, checkAccess, progress, sectionProgression, () =>
            clock().getTime(),
          ),
          adultTools,
        ),
        commitUpload: new CommitCreationUploadService(adultCreations, clock),
        getDownload: new GetCreationDownloadService(adultCreations),
        remove: new DeleteCreationService(adultCreations, clock),
      },
      list: new ListCreationsService(creations),
      reserveUpload: new ReserveCreationUploadService(
        creations,
        new AccessCheckService(entitlements, clock, parentControls),
        clock,
        lessonDraftAccess,
      ),
      commitUpload: new CommitCreationUploadService(creations, clock),
      getDownload: new GetCreationDownloadService(creations),
      remove: new DeleteCreationService(creations, clock),
      compactTombstones: new CompactCreationTombstonesService(creations, clock),
      internalToken: opts.internalToken,
      ...(opts.creationSource ? { source: opts.creationSource } : {}),
    },
    webhooks: {
      grant,
      grantManual: new GrantManualEntitlementService({
        catalog,
        courses,
        entitlements,
        newId: () => randomUUID(),
        clock,
        logger: silentLogger,
      }),
      inviteGiftInviters: new InviteGiftInviterService({
        repository: inviteGiftInviters,
        clock,
      }),
      revoke,
      refund: refundPayment,
      processed,
      hub,
      award: awardGamification,
      teacherThreads,
      webhookSecret: WEBHOOK_SECRET,
      toleranceSeconds: 300,
      now: clock,
      logger: silentLogger,
    },
    admin: {
      requireAdminEnabled: opts.requireAdmin ?? false,
      internalToken: opts.internalToken,
      listMembers: new ListMembersService(entitlements, clock),
      getMemberDetail: new GetMemberDetailService(entitlements, courses, progress, positions),
      getMemberToolUsage: opts.getMemberToolUsage ?? {
        execute: async () => {
          throw new LearningIdentityUnavailableError()
        },
      },
      profilesOverview: new GetProfilesOverviewService(
        gamification,
        studioSubmissions,
        clock,
        // A faixa do retrato no fake (`gamification.learnerBands`): só quem tem entrada tem retrato.
        async (ids) =>
          new Map(
            ids
              .filter((id) => gamification.learnerBands.has(id))
              .map((id) => [id, gamification.learnerBands.get(id) ?? null]),
          ),
      ),
      getMemberActivity: new GetMemberActivityService(
        progress,
        positions,
        quizAttempts,
        studioSubmissions,
      ),
      ...(opts.courseStarts ? { courseStarts: opts.courseStarts } : {}),
      ...(opts.skillsCoverage ? { skillsCoverage: opts.skillsCoverage } : {}),
      getGamification: new GetGamificationService(gamification, clock, kidsRegistry),
      ranking,
      analytics: new GetCourseAnalyticsService(new InMemoryAnalyticsRepository(courses, progress)),
      aiUsageStats: new GetAiUsageStatsService(aiUsage, clock),
      grantManual: new GrantManualEntitlementService({
        catalog,
        courses,
        entitlements,
        newId: () => randomUUID(),
        clock,
        logger: silentLogger,
      }),
      manageEntitlement: new ManageEntitlementService(entitlements, clock),
      teacherThreads,
      challengeAdmin: new ChallengeAdminService(challengeConfig, clock),
      revokeCertificate: new RevokeCertificateService(certificates, clock),
      // Purga: o fake do banco do membro guarda dados em arrays soltos; aqui só
      // garantimos que a rota responde (a purga real é coberta no Drizzle/DB).
      purgeUserData: new PurgeUserDataService({
        purgeForUser: async () => {},
        isFenced: async () => false,
      }),
      preflightUserDataPurge:
        opts.preflightUserDataPurge ??
        new PreflightUserDataPurgeService({ preflightForUser: async () => {} }),
      creationCleanup: new CreationCleanupService({
        claimDue: async () => null,
        complete: async () => false,
        fail: async () => false,
      }),
      hub,
    },
    lessonSets: {
      requireAdminEnabled: opts.requireAdmin ?? false,
      internalToken: opts.internalToken,
      ...opts.lessonSets,
    },
    schoolWorkshops: { internalToken: opts.internalToken, live: opts.schoolWorkshopsLive },
    schoolContent: {
      internalToken: opts.internalToken,
      service: opts.schoolContent,
      workshops: opts.schoolWorkshopContent,
    },
    content: {
      requireAdminEnabled: opts.requireAdmin ?? false,
      internalToken: opts.internalToken,
      studioAuthoringPolicy: opts.studioAuthoringPolicy,
      // O fake InMemoryCourseRepository implementa CourseRepository E ContentAdminRepository.
      courses: new CourseAdminService(courses, courses),
      modules: new ModuleAdminService(courses, courses),
      lessons: new LessonAdminService(courses, courses, learning),
      studioSubmissions: new StudioSubmissionsAdminService(studioSubmissions, clock),
    },
    internal: {
      authGateway: opts.authGateway,
      purgeUserData: new PurgeUserDataService({
        purgeForUser: async () => {},
        isFenced: async () => false,
      }),
      accessCheck: new AccessCheckService(
        entitlements,
        clock,
        parentControls,
        undefined,
        opts.internalFamily,
      ),
      profileAllowance: new GetProfileAllowanceService(
        entitlements,
        clock,
        { defaultMaxProfiles: 1 },
        undefined,
        courses,
      ),
      showcase: {
        execute: async (actor, lessonId, blockId) => {
          // Dublê explícito do protocolo Auth somente para o transporte HTTP isolado.
          const resolver = new ResolveLearningDeliveryActorService({
            learner,
            clock,
            regular: {
              read: async (request) => ({
                state: 'resolved',
                request,
                accountId: request.actor.userId,
                role: 'customer',
                userVersion: 1,
                checkedAt: clock().toISOString(),
                validUntil: new Date(clock().getTime() + 2000).toISOString(),
              }),
            },
          })
          return learningExecution.showcaseSource(await resolver.resolve(actor), {
            actor,
            lessonId,
            blockId,
          })
        },
      },
      validateCertificate: new ValidateCertificateService(certificates, courses),
      internalToken: opts.internalToken,
    },
    adultHelp: {
      help: adultHelp,
      internalToken: opts.internalToken,
      requireAdminEnabled: opts.requireAdmin ?? false,
    },
    help: {
      help,
      internalToken: opts.internalToken,
      requireAdminEnabled: opts.requireAdmin ?? false,
    },
    liveCourse: {
      teacherNotes: new LiveTeacherNotesService(courses, learningRepository, liveLessonAccess),
      internalToken: opts.internalToken,
      requireAdminEnabled: opts.requireAdmin ?? false,
    },
  })

  // Com token próprio configurado, o teste controla o x-internal-token (inclusive a ausência).
  withLearnerTestHeaders(
    app,
    opts.internalToken === undefined ? learnerTestToken : null,
    clock,
    (profileId, accountId) => kidsJourneySnapshots.admitSession(profileId, accountId),
    (headers) => {
      const id = headers.get('x-auth-user-id')
      if (id) rankingFixtureRoles.set(id, headers.get('x-auth-user-role') ?? 'customer')
    },
  )
  quizFixtureCourses.set(app, courses)
  return {
    inviteGiftInviters,
    kidsTools,
    toolPolicy,
    adultGranted,
    legacyChildrenStats,
    learningExecution,
    learnerSections,
    learnerSectionProgress,
    sectionGate,
    parentControlsRepo,
    usageTimeRepo,
    checkAccess,
    sectionProgression,
    cenariosRepo,
    kidsJourneySnapshots,
    kidsRegistry,
    adultTools,
    adultProfile,
    adultProfileRepository,
    adultCommunityAvailability,
    adultHelp,
    learning,
    gallery,
    galleryCopies,
    drafts,
    studioBindings,
    learningRepository,
    liveLessonAccess,
    app,
    entitlements,
    courses,
    progress,
    positions,
    quizAttempts,
    studioSubmissions,
    submitStudio,
    teacherThreadsRepo,
    nativeConversations,
    ratings,
    savedCourses,
    certificates,
    gamification,
    rankingSelfOnlyIds,
    rankingShownIds,
    avatar,
    studioUnlocks,
    room,
    pensa,
    creations,
    processed,
    catalog,
    clockRef,
    hubShowcaseByAuthors,
    hubGamesByAuthor,
    hubActivityByAuthors,
    hubPlays,
    authProfiles,
    aiUsage,
    challengeConfig,
    help,
    helpCollections,
    helpTutorials,
  }
}

/** Curso de exemplo: 1 módulo, 2 aulas (a 1ª composta com 4 blocos + 1 anexo). */
export function seedSampleCourse(
  courses: InMemoryCourseRepository,
  slug = 'curso-demo',
  status: CourseStatus = 'published',
  audience: CourseAudience = 'adult',
  // Conveniência de teste: trava sequencial DESLIGADA por padrão (navegação livre,
  // como o comportamento legado). Em produção o default da coluna é LIGADO; os
  // testes da trava passam `true` explicitamente.
  sequentialLock = false,
  level: CourseLevel = 'iniciante',
  track: CourseTrack = '2d',
) {
  const now = new Date('2026-06-01T00:00:00.000Z')
  const courseId = randomUUID()
  const moduleId = randomUUID()
  const lesson1 = randomUUID()
  const lesson2 = randomUUID()
  const ebookBlockId = randomUUID()
  courses.courses.push({
    id: courseId,
    version: 0,
    slug,
    title: 'Curso Demo',
    subtitle: null,
    description: null,
    coverImageUrl: null,
    status,
    audience,
    sequentialLock,
    videoBeforeActivity: false,
    workloadHours: 1,
    level,
    track,
    modality: 'recorded',
    learner: 'child',
    metadata: null,
    createdAt: now,
    updatedAt: now,
  })
  courses.modules.push({ id: moduleId, courseId, title: 'Módulo 1', summary: null, sortOrder: 0 })
  courses.lessons.push({
    id: lesson1,
    moduleId,
    courseId,
    slug: 'aula-1',
    title: 'Aula composta',
    sortOrder: 0,
    estimatedMinutes: 5,
    isPublished: true,
  })
  courses.lessons.push({
    id: lesson2,
    moduleId,
    courseId,
    slug: 'aula-2',
    title: 'Aula 2',
    sortOrder: 1,
    estimatedMinutes: 7,
    isPublished: true,
  })
  const ebookAttachmentId = randomUUID()
  courses.blocks.push(
    {
      id: randomUUID(),
      lessonId: lesson1,
      kind: 'rich_text',
      sortOrder: 0,
      content: { kind: 'rich_text', markdown: '# Olá' },
    },
    {
      id: randomUUID(),
      lessonId: lesson1,
      kind: 'video',
      sortOrder: 1,
      content: { kind: 'video', provider: 'youtube', src: 'https://y/1' },
    },
    {
      id: randomUUID(),
      lessonId: lesson1,
      kind: 'embed',
      sortOrder: 2,
      content: { kind: 'embed', embedType: 'three_js', html: '<canvas></canvas>' },
    },
    {
      id: ebookBlockId,
      lessonId: lesson1,
      kind: 'ebook',
      sortOrder: 3,
      content: { kind: 'ebook', attachmentId: ebookAttachmentId, title: 'Guia' },
    },
  )
  courses.attachments.push({
    id: ebookAttachmentId,
    lessonId: lesson1,
    label: 'Guia',
    url: 'r2priv:admin/attachments/ebook-demo.pdf',
    fileType: 'application/pdf',
    sizeBytes: null,
    zappyStudentNotebook: false,
    sortOrder: 0,
  })
  return { courseId, slug, moduleId, lessonIds: [lesson1, lesson2] as const, ebookBlockId }
}

/**
 * Concede uma matrícula diretamente (sem passar pelo webhook). Vitalícia por
 * padrão; passe `expiresAt`/`subscriptionId` para semear uma assinatura.
 */
export function grantLifetime(
  entitlements: InMemoryEntitlementRepository,
  opts: {
    userId: string
    courseRef: string
    now?: Date
    expiresAt?: Date | null
    subscriptionId?: string
    key?: string
  },
): EntitlementAggregate {
  const now = opts.now ?? new Date('2026-06-01T00:00:00.000Z')
  const subscriptionId = opts.subscriptionId ?? null
  const e = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: opts.userId,
    productId: randomUUID(),
    productKind: 'course',
    accessType: 'course',
    courseRef: opts.courseRef,
    offerId: randomUUID(),
    snapshot: {
      offerId: 'o',
      offerSlug: 'o',
      productId: 'p',
      sku: 's',
      name: 'Curso Demo',
      kind: 'course',
      accessType: 'course',
      courseRef: opts.courseRef,
      fulfillment: { accessType: 'course', courseRef: opts.courseRef },
      resolvedAt: now.toISOString(),
    },
    sourceKind: subscriptionId ? 'subscription' : 'manual',
    sourceId: subscriptionId ?? 'seed',
    subscriptionId,
    grantedAt: now,
    expiresAt: opts.expiresAt ?? null,
    idempotencyKey: opts.key ?? `manual:${opts.userId}:${opts.courseRef}`,
  })
  entitlements.seed(e)
  return e
}

/**
 * Concede um PRODUTO que NÃO é curso (Pensa/Pinta/Estúdio/Clube/Mural):
 * `accessType:'community'` com `courseRef` = o PRÓPRIO sku (é assim que o seed do
 * catálogo os modela). `productKind` distingue ferramenta (`tool`) de comunidade.
 */
export function grantCommunityProduct(
  entitlements: InMemoryEntitlementRepository,
  opts: {
    userId: string
    sku: string
    name?: string
    productKind?: 'tool' | 'community'
    now?: Date
  },
): EntitlementAggregate {
  const now = opts.now ?? new Date('2026-06-01T00:00:00.000Z')
  const kind = opts.productKind ?? 'tool'
  const name = opts.name ?? opts.sku
  const e = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: opts.userId,
    productId: randomUUID(),
    productKind: kind,
    accessType: 'community',
    courseRef: opts.sku,
    offerId: randomUUID(),
    snapshot: {
      offerId: 'o',
      offerSlug: 'o',
      productId: 'p',
      sku: opts.sku,
      name,
      kind,
      accessType: 'community',
      courseRef: opts.sku,
      fulfillment: { accessType: 'community', courseRef: opts.sku },
      resolvedAt: now.toISOString(),
    },
    sourceKind: 'manual',
    sourceId: 'seed',
    subscriptionId: null,
    grantedAt: now,
    expiresAt: null,
    idempotencyKey: `manual:${opts.userId}:${opts.sku}`,
  })
  entitlements.seed(e)
  return e
}

/**
 * Concede uma CHAVE-MESTRA (`accessType:'all_courses'`) diretamente — cobre todos
 * os cursos publicados, atuais e futuros. Vitalícia por padrão.
 */
export function grantAllCourses(
  entitlements: InMemoryEntitlementRepository,
  opts: { userId: string; now?: Date; expiresAt?: Date | null; subscriptionId?: string },
): EntitlementAggregate {
  const now = opts.now ?? new Date('2026-06-01T00:00:00.000Z')
  const subscriptionId = opts.subscriptionId ?? null
  const e = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: opts.userId,
    productId: randomUUID(),
    productKind: 'course',
    accessType: 'all_courses',
    courseRef: null,
    offerId: randomUUID(),
    snapshot: {
      offerId: 'o',
      offerSlug: 'o',
      productId: 'p',
      sku: 's',
      name: 'Acesso Total',
      kind: 'course',
      accessType: 'all_courses',
      courseRef: null,
      fulfillment: { accessType: 'all_courses' },
      resolvedAt: now.toISOString(),
    },
    sourceKind: subscriptionId ? 'subscription' : 'manual',
    sourceId: subscriptionId ?? 'seed',
    subscriptionId,
    grantedAt: now,
    expiresAt: opts.expiresAt ?? null,
    idempotencyKey: `manual:${opts.userId}:all-courses-${randomUUID()}`,
  })
  entitlements.seed(e)
  return e
}

/**
 * Concede uma CHAVE-MESTRA KIDS (`accessType:'all_kids_courses'`) — cobre todos os
 * cursos `kids` publicados, atuais e futuros (e SÓ os kids). Vitalícia por padrão.
 */
export function grantAllKidsCourses(
  entitlements: InMemoryEntitlementRepository,
  opts: { userId: string; now?: Date; expiresAt?: Date | null; subscriptionId?: string },
): EntitlementAggregate {
  const now = opts.now ?? new Date('2026-06-01T00:00:00.000Z')
  const subscriptionId = opts.subscriptionId ?? null
  const e = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: opts.userId,
    productId: randomUUID(),
    productKind: 'course',
    accessType: 'all_kids_courses',
    courseRef: null,
    offerId: randomUUID(),
    snapshot: {
      offerId: 'o',
      offerSlug: 'o',
      productId: 'p',
      sku: 's',
      name: 'Todos os cursos kids',
      kind: 'course',
      accessType: 'all_kids_courses',
      courseRef: null,
      fulfillment: { accessType: 'all_kids_courses' },
      resolvedAt: now.toISOString(),
    },
    sourceKind: subscriptionId ? 'subscription' : 'manual',
    sourceId: subscriptionId ?? 'seed',
    subscriptionId,
    grantedAt: now,
    expiresAt: opts.expiresAt ?? null,
    idempotencyKey: `manual:${opts.userId}:all-kids-courses-${randomUUID()}`,
  })
  entitlements.seed(e)
  return e
}

/**
 * Concede um acesso de COMUNIDADE (`accessType:'community'`) — o `courseRef` guarda
 * a CHAVE da comunidade (casa com `communities[]` do espaço no hub). Vitalício por padrão.
 */
export function grantCommunity(
  entitlements: InMemoryEntitlementRepository,
  opts: { userId: string; communityKey: string; now?: Date; expiresAt?: Date | null },
): EntitlementAggregate {
  const now = opts.now ?? new Date('2026-06-01T00:00:00.000Z')
  const e = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: opts.userId,
    productId: randomUUID(),
    productKind: 'community',
    accessType: 'community',
    courseRef: opts.communityKey,
    offerId: randomUUID(),
    snapshot: {
      offerId: 'o',
      offerSlug: 'o',
      productId: 'p',
      sku: 's',
      name: 'Comunidade',
      kind: 'community',
      accessType: 'community',
      courseRef: opts.communityKey,
      fulfillment: { accessType: 'community', courseRef: opts.communityKey },
      resolvedAt: now.toISOString(),
    },
    sourceKind: 'manual',
    sourceId: 'seed',
    subscriptionId: null,
    grantedAt: now,
    expiresAt: opts.expiresAt ?? null,
    idempotencyKey: `manual:${opts.userId}:community-${randomUUID()}`,
  })
  entitlements.seed(e)
  return e
}

/** Oferta resolvida (catálogo) cujo item entrega a chave-mestra (`all_courses`). */
export function offerWithAllCourses(offerSlug: string): ResolvedOffer {
  return {
    offerId: randomUUID(),
    offerSlug,
    items: [
      {
        productId: randomUUID(),
        sku: 'acesso-total',
        name: 'Acesso Total',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'all_courses' },
      },
    ],
  }
}

/** Oferta resolvida (catálogo) que concede acesso ao curso `courseRef`. */
export function offerWithCourse(offerSlug: string, courseRef: string): ResolvedOffer {
  return {
    offerId: randomUUID(),
    offerSlug,
    items: [
      {
        productId: randomUUID(),
        sku: 'curso-demo',
        name: 'Curso Demo',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'course', courseRef },
      },
    ],
  }
}

/** Oferta de curso que também entrega o Mural completo. */
export function offerWithMural(offerSlug: string, courseRef: string): ResolvedOffer {
  const offer = offerWithCourse(offerSlug, courseRef)
  offer.items.push({
    productId: randomUUID(),
    sku: 'mural-dos-criadores',
    name: 'Mural dos Criadores',
    kind: 'community',
    isPrimary: false,
    fulfillment: { accessType: 'community', courseRef: 'mural-dos-criadores' },
  })
  return offer
}

/** Headers assinados (HMAC resign do gateway) para um webhook de entrada.
 *  Mensagem canônica: "POST.<path>.<corpo>" (método+path = anti replay cross-endpoint). */
export function signedWebhookHeaders(
  path: string,
  rawBody: string,
  deliveryId?: string,
): Record<string, string> {
  const ts = Math.floor(Date.now() / 1000)
  const sig = signHmac(
    WEBHOOK_SECRET,
    canonicalHmacMessage({ method: 'POST', path, deliveryId, body: rawBody }),
    ts,
  )
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-signature': `t=${ts},v1=${sig}`,
  }
  if (deliveryId) headers['x-delivery-id'] = deliveryId
  return headers
}

import { GalleryDeliveryService } from '../src/application/learning/gallery-delivery.service'
import { ResolveLearnerExecutionService } from '../src/application/learning/resolve-learner-execution.service'
import { LearningPreferencesService } from '../src/application/profile-preferences/learning-preferences.service'
import { InMemoryGalleryCopyRepository } from './fakes/gallery-copy'
import { InMemoryLearningPreferencesRepository } from './fakes/learning-preferences-in-memory'

/** Token interno das rotas de aula nos testes HTTP (o contexto atestado exige origem configurada). */
export const LEARNING_TEST_INTERNAL_TOKEN = 'members-learning-test'
/** Sessão de estudo padrão das fixtures antigas que já declaravam `x-auth-kids-context: student`. */
export const LEARNING_TEST_KIDS_SESSION_ID = '00000000-0000-4000-8000-0000000051d1'

/**
 * Encanamento de teste: completa, SÓ quando ausentes, os cabeçalhos que o gateway real sempre
 * injeta (token interno, status da conta, SID do estudo Kids). Os testes que exercem a recusa
 * mandam o cabeçalho explícito (inclusive vazio), e ele é preservado.
 *
 * `admit` (lote FC1): o gateway só emite sessão de estudo de um perfil que o Auth criou, e a
 * criação admite o perfil no members. A fixture faz o mesmo com o perfil da sessão de estudo
 * (sem sobrescrever um dono já conhecido nem o perfil marcado como não admitido).
 */
export function withLearnerTestHeaders(
  app: { handle(request: Request): Promise<Response> },
  token: string | null,
  clock: () => Date = () => new Date(),
  admit?: (profileId: string, accountId: string) => void,
  observe?: (headers: Headers) => void,
) {
  const handle = app.handle.bind(app)
  app.handle = (request: Request) => {
    if (!request.headers.has('x-auth-user-id')) return handle(request)
    const headers = new Headers(request.headers)
    if (token && !headers.has('x-internal-token')) headers.set('x-internal-token', token)
    if (!headers.has('x-auth-user-status')) headers.set('x-auth-user-status', 'active')
    // O Gateway sempre marca a sessão de perfil Kids como student; fixtures antigas só mandavam a conta.
    if (
      headers.has('x-auth-account-id') &&
      !headers.has('x-auth-kids-context') &&
      headers.get('x-auth-account-id') !== headers.get('x-auth-user-id')
    )
      headers.set('x-auth-kids-context', 'student')
    if (headers.get('x-auth-kids-context') === 'student' && !headers.has('x-auth-kids-session-id'))
      headers.set('x-auth-kids-session-id', LEARNING_TEST_KIDS_SESSION_ID)
    const profileId = headers.get('x-auth-user-id'),
      accountId = headers.get('x-auth-account-id')
    if (admit && headers.get('x-auth-kids-context') === 'student' && profileId && accountId)
      admit(profileId, accountId)
    if (!headers.has(SESSION_EXPIRATION_HEADER))
      headers.set(SESSION_EXPIRATION_HEADER, new Date(clock().getTime() + 3600000).toISOString())
    if (!headers.has('x-auth-kids-context') && !headers.has('x-auth-regular-session-id'))
      headers.set('x-auth-regular-session-id', '00000000-0000-4000-8000-0000000051d2')
    if (headers.get('x-auth-kids-context') === 'parent' && !headers.has('x-auth-kids-session-id'))
      headers.set('x-auth-kids-session-id', LEARNING_TEST_KIDS_SESSION_ID)
    observe?.(headers)
    return handle(new Request(request, { headers }))
  }
}
