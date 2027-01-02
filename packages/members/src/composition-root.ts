import { randomUUID } from 'node:crypto'
import { ADULT_AGE_BAND } from '@sistemazero/core/age-bands'
import { createLogger, type Logger, serializeError } from '@sistemazero/core/logging'
import { hostedPlayRuleMode } from '@sistemazero/core/multiplayer/hosted-play'
import {
  type ProfileRevocation,
  sendProfileRevocation,
} from '@sistemazero/core/multiplayer/profile-revocation'
import { pilotoMural } from '@sistemazero/core/mural/triagem'
import { parentRankingShown } from '@sistemazero/core/parent-controls'
import { CheckAccessService } from './application/access/check-access.service'
import { AccessCheckService } from './application/access-check/access-check.service'
import { ProfileScopedAccessService } from './application/access-check/profile-scoped-access.service'
import { AdultRemovalPeerService } from './application/account-removal/adult-removal-peer.service'
import { LearnerRemovalPeerService } from './application/account-removal/learner-removal-peer.service'
import { CreationCleanupService } from './application/admin/creation-cleanup/creation-cleanup.service'
import { PreflightUserDataPurgeService } from './application/admin/purge-user-data/preflight-user-data-purge.service'
import { PurgeUserDataService } from './application/admin/purge-user-data/purge-user-data.service'
import { ConsumeAiUsageService } from './application/ai-usage/consume-ai-usage.service'
import { GetAiCreditsService } from './application/ai-usage/get-ai-credits.service'
import { GetAiUsageStatsService } from './application/ai-usage/get-ai-usage-stats.service'
import { StudioAiAccountService } from './application/ai-usage/studio-ai-account.service'
import { StudioAiUsageService } from './application/ai-usage/studio-ai-usage.service'
import { GetCourseAnalyticsService } from './application/analytics/get-course-analytics.service'
import { ArquipelagoCourseActivityService } from './application/arquipelago/arquipelago-course-activity.service'
import { ArquipelagoObjectivesService } from './application/arquipelago/arquipelago-objectives.service'
import { ArquipelagoReadsService } from './application/arquipelago/arquipelago-reads.service'
import { ArquipelagoRoomService } from './application/arquipelago/arquipelago-room.service'
import { ArquipelagoRuntimeService } from './application/arquipelago/arquipelago-runtime.service'
import { BuyAvatarPartService } from './application/avatar/buy-avatar-part.service'
import { EquipAvatarService } from './application/avatar/equip-avatar.service'
import { GetAvatarService } from './application/avatar/get-avatar.service'
import { GetAvatarsByProfilesService } from './application/avatar/get-avatars-by-profiles.service'
import { SetAvatarPhotoService } from './application/avatar/set-avatar-photo.service'
import { CenariosService } from './application/cenarios/cenarios.service'
import { criarConferenciaDoMolda } from './application/cenarios/molda-dos-cenarios'
import { PublicacoesDeCenariosService } from './application/cenarios/publicacoes.service'
import { SendChallengeLifecycleService } from './application/challenge-lifecycle/send-challenge-lifecycle.service'
import { GetGuardianChildBandsService } from './application/children-stats/get-guardian-child-bands.service'
import { GetGuardianChildrenStatsService } from './application/children-stats/get-guardian-children-stats.service'
import { ClassRankingService } from './application/class-ranking/class-ranking.service'
import {
  CourseAdminService,
  LessonAdminService,
  ModuleAdminService,
} from './application/content-admin/content-admin.service'
import { CoursePromotionProcessor } from './application/course-publication/course-promotion.processor'
import {
  CoursePromotionService,
  CoursePromotionSourceService,
} from './application/course-publication/course-promotion.service'
import { CoursePublicationService } from './application/course-publication/course-publication.service'
import { CoursePublicationWorker } from './application/course-publication/course-publication.worker'
import { CreationDropsService } from './application/creations/creation-drops.service'
import { CreationExportsService } from './application/creations/creation-exports.service'
import {
  CommitCreationUploadService,
  CompactCreationTombstonesService,
  DeleteCreationService,
  GetCreationDownloadService,
  ListCreationsService,
  ReserveCreationUploadService,
} from './application/creations/creations.service'
import { FreeToolAccessService } from './application/creations/free-tool-access.service'
import { LessonDraftAccessService } from './application/creations/lesson-draft-access.service'
import { PensaIdeaMarksService } from './application/creations/pensa-idea-marks.service'
import { PintaLessonDraftService } from './application/creations/pinta-lesson-draft.service'
import { StudentTestRunsService } from './application/creations/student-test-runs.service'
import { StudioGameMarksService } from './application/creations/studio-game-marks.service'
import { onToolOwnershipInvalidated } from './application/creations/tool-ownership-cache'
import { AdminBandScoreboardService } from './application/gamification/admin-band-scoreboard.service'
import { AdminLearnerScorecardService } from './application/gamification/admin-learner-scorecard.service'
import { AwardGamificationService } from './application/gamification/award-gamification.service'
import { ChallengeAdminService } from './application/gamification/challenge-admin.service'
import { ClaimMissionService } from './application/gamification/claim-mission.service'
import { ClaimUnitChestService } from './application/gamification/claim-unit-chest.service'
import type { RankingBandReader } from './application/gamification/general-ranking-access'
import { GetChallengeService } from './application/gamification/get-challenge.service'
import { GetGamificationService } from './application/gamification/get-gamification.service'
import { GetLeagueService } from './application/gamification/get-league.service'
import { GetMissionsService } from './application/gamification/get-missions.service'
import { GetRankingLeaderboardService } from './application/gamification/get-ranking-leaderboard.service'
import { ListRankingService } from './application/gamification/list-ranking.service'
import { LiveRewardsService } from './application/gamification/live-rewards.service'
import { RecordStudioActivityDayService } from './application/gamification/record-studio-activity-day.service'
import { RecordStudioRemixService } from './application/gamification/record-studio-remix.service'
import { SetVacationService } from './application/gamification/set-vacation.service'
import { GetAttachmentDownloadService } from './application/get-attachment-download/get-attachment-download.service'
import { RecordMaterialDownloadService } from './application/get-attachment-download/record-material-download.service'
import { GetCertificateService } from './application/get-certificate/get-certificate.service'
import { GetCourseProgressService } from './application/get-course-progress/get-course-progress.service'
import { GetCourseRatingService } from './application/get-course-rating/get-course-rating.service'
import { GetEbookDownloadService } from './application/get-ebook-download/get-ebook-download.service'
import { GetMemberActivityService } from './application/get-member-activity/get-member-activity.service'
import { GetMemberDetailService } from './application/get-member-detail/get-member-detail.service'
import { GetMyCourseService } from './application/get-my-course/get-my-course.service'
import { GrantEntitlementService } from './application/grant-entitlement/grant-entitlement.service'
import { GrantManualEntitlementService } from './application/grant-manual-entitlement/grant-manual-entitlement.service'
import { InviteGiftInviterService } from './application/grant-manual-entitlement/invite-gift-inviter.service'
import { GetGuardianCourseProgressService } from './application/guardians/get-guardian-course-progress.service'
import { GetGuardianDashboardService } from './application/guardians/get-guardian-dashboard.service'
import { GetGuardianGamesService } from './application/guardians/get-guardian-games.service'
import { GetGuardianLessonNotesService } from './application/guardians/get-guardian-lesson-notes.service'
import { GuardianCreationsService } from './application/guardians/guardian-creations.service'
import { GuardianPensaIdeasService } from './application/guardians/guardian-pensa-ideas.service'
import { GuardianStudioGamesService } from './application/guardians/guardian-studio-games.service'
import { PedidosMuralDoResponsavelService } from './application/guardians/pedidos-mural-do-responsavel.service'
import { HelpService } from './application/help/help.service'
import { IssueCertificateService } from './application/issue-certificate/issue-certificate.service'
import { LearningJourneyCourseAuthority } from './application/journey-executions/journey-course-authority'
import { KidsProfileAdmissionService } from './application/kids-journey/kids-profile-admission.service'
import { ProfileCapacityService } from './application/kids-journey/profile-capacity.service'
import { ApplyShowcasePublicationService } from './application/learning/apply-showcase-publication.service'
import { LearnerSectionProgressionService } from './application/learning/learner-section-progression.service'
import { LearningService } from './application/learning/learning.service'
import { LearningImportService } from './application/learning/learning-import.service'
import { LearningOwnIdentityService } from './application/learning/learning-own-identity.service'
import { LessonInvestigationsService } from './application/learning/lesson-learner-investigations.service'
import { LessonLearnerNotesService } from './application/learning/lesson-learner-notes.service'
import { LessonSectionGate } from './application/learning/lesson-section-gate'
import { LessonTranscriptsService } from './application/learning/lesson-transcripts.service'
import { PintaLessonModelAuthoringService } from './application/learning/pinta-lesson-model-authoring.service'
import { PintaLessonModelSourceService } from './application/learning/pinta-lesson-model-source.service'
import { PintaLessonSourceService } from './application/learning/pinta-lesson-source.service'
import { checkStop, planReminders } from './application/learning/plan-reminder'
import { SectionProgressionService } from './application/learning/section-progression.service'
import { LessonCurriculumRefsService } from './application/lesson-curriculum/lesson-curriculum-refs.service'
import { LessonEvidenceService } from './application/lesson-sets/lesson-evidence.service'
import { LessonSetAdminService } from './application/lesson-sets/lesson-set-admin.service'
import { LessonSetCatalogService } from './application/lesson-sets/lesson-set-catalog.service'
import { ListCatalogService } from './application/list-catalog/list-catalog.service'
import { ListMembersService } from './application/list-members/list-members.service'
import { ListMyCoursesService } from './application/list-my-courses/list-my-courses.service'
import { LiveService } from './application/live/live.service'
import { LiveHomeCopyService } from './application/live/live-home-copy.service'
import { LiveHomeCopyRetirementService } from './application/live/live-home-copy-retirement.service'
import { LiveMaterialsService } from './application/live/live-materials.service'
import { LivePublicationService } from './application/live/live-publication.service'
import { LiveWorkspaceService } from './application/live/live-workspace.service'
import { MyClassService } from './application/live/my-class.service'
import { LiveTeacherNotesService } from './application/live-course/teacher-notes.service'
import { ManageEntitlementService } from './application/manage-entitlement/manage-entitlement.service'
import { PedidosMuralService } from './application/mural/pedidos-mural.service'
import { ParentControlsService } from './application/parent-controls/parent-controls.service'
import { AuthorizeParentReportAcceptanceService } from './application/parent-report/authorize-parent-report-acceptance.service'
import { ParentReportSnapshotReader } from './application/parent-report/parent-report-snapshot.reader'
import { ParentReportPrefsService } from './application/parent-report/report-prefs.service'
import { SendCurrentParentReportsService } from './application/parent-report/send-current-parent-reports.service'
import { PensaBoardService } from './application/pensa/board.service'
import { GetPensaFunnelService } from './application/pensa/pensa-funnel.service'
import { PensaProjectService } from './application/pensa/project.service'
import { PensaTeamService } from './application/pensa/team.service'
import { FamilyProfileAllocationsService } from './application/profile-admission/family-profile-allocations.service'
import { FamilyProfileSourcesService } from './application/profile-admission/family-profile-sources.service'
import { GetProfileAllowanceService } from './application/profile-allowance/get-profile-allowance.service'
import { ProfileMergePeerService } from './application/profile-merge/profile-merge-peer.service'
import { AdultProfileService } from './application/profiles/adult-profile.service'
import { GetPublicProfileService } from './application/profiles/get-public-profile.service'
import { KidsPeerAccessService } from './application/profiles/kids-peer-access.service'
import { GetProfilesOverviewService } from './application/profiles-overview/get-profiles-overview.service'
import { RefundPaymentService } from './application/refund-payment/refund-payment.service'
import { SendAccessEndedMessagesService } from './application/renewal-reminder/send-access-ended-messages.service'
import { SendCourseRemindersService } from './application/renewal-reminder/send-course-reminders.service'
import { SendRenewalRemindersService } from './application/renewal-reminder/send-renewal-reminders.service'
import { RevokeEntitlementService } from './application/revoke-entitlement/revoke-entitlement.service'
import { BuyMoradaPieceService } from './application/room/buy-morada-piece.service'
import { BuyRoomItemService } from './application/room/buy-room-item.service'
import { GetRoomService } from './application/room/get-room.service'
import { MoradaHouseService } from './application/room/morada-house.service'
import { SaveRoomService } from './application/room/save-room.service'
import { SaveCourseRatingService } from './application/save-course-rating/save-course-rating.service'
import { SchoolAccessService } from './application/school-access/school-access.service'
import { SchoolLearningAdmissionService } from './application/school-access/school-learning-admission.service'
import { SchoolSeatAccess } from './application/school-access/school-student.service'
import { SchoolStudentActivityService } from './application/school-access/school-student-activity.service'
import { SchoolWallRuntimeService } from './application/school-access/school-wall-runtime.service'
import { SchoolWallSourceService } from './application/school-access/school-wall-source.service'
import { SchoolZappyService } from './application/school-access/school-zappy.service'
import { SchoolContentService } from './application/school-content/school-content.service'
import { SchoolWorkshopContentService } from './application/school-content/school-workshop-content.service'
import { SchoolTeachingService } from './application/school-teaching/school-teaching.service'
import { AuthorizeAuthoringRuntimeService } from './application/studio/authorize-authoring-runtime.service'
import { AuthorizeFreeRuntimeService } from './application/studio/authorize-free-runtime.service'
import { AuthorizeLivePublicationRuntimeService } from './application/studio/authorize-live-publication-runtime.service'
import { AuthorizeLiveRuntimeService } from './application/studio/authorize-live-runtime.service'
import { AuthorizeMultiplayerRoomRuntimeService } from './application/studio/authorize-multiplayer-room-runtime.service'
import { AuthorizePublicRuntimeService } from './application/studio/authorize-public-runtime.service'
import { AuthorizePythonAnalysisService } from './application/studio/authorize-python-analysis.service'
import { FreeStudioAccessService } from './application/studio/free-studio-access.service'
import { HostedPlayService } from './application/studio/hosted-play.service'
import { HostingRightsService } from './application/studio/hosting-rights.service'
import { PythonObjectiveNamespaceService } from './application/studio/python-objective-namespace.service'
import { PythonObjectiveSourceAnalysisService } from './application/studio/python-objective-source-analysis.service'
import { PythonProjectCheckerService } from './application/studio/python-project-checker.service'
import { StudioStudentTestsService } from './application/studio/studio-student-tests.service'
import { StudioPythonBuilderPolicy } from './application/studio-pro/python-builder-policy'
import { StudioBuilderService } from './application/studio-pro/studio-builder.service'
import { createStudioBuilderCoordinator } from './application/studio-pro/studio-builder-coordinator'
import { StudioSubmissionsAdminService } from './application/studio-submissions-admin/studio-submissions-admin.service'
import { GetStudioUnlocksService } from './application/studio-unlocks/get-studio-unlocks.service'
import { TeacherThreadsService } from './application/teacher-threads/teacher-threads.service'
import { UsageTimeService } from './application/usage-time/usage-time.service'
import {
  RevokeCertificateService,
  ValidateCertificateService,
} from './application/validate-certificate/validate-certificate.service'
import { ZappyHistoryService } from './application/zappy/zappy-history.service'
import { ZappyKnowledgeService } from './application/zappy/zappy-knowledge.service'
import { createCanonicalLessonCreations } from './canonical-lesson-creations.composition'
import { createCurrentRanking } from './current-ranking.composition'
import { readPublicationSource } from './domain/course-publication/jobs'
import { NativeOwnGamificationUnavailableError } from './domain/gamification/native-own-gamification.errors'
import type { LiveRewardsPort } from './domain/ports/live-rewards.port'
import { createStudioRuntimeHosts } from './domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from './domain/studio/runtime-policy'
import type { Env } from './infrastructure/config/env'
import { loadStudioAuthoringPolicy } from './infrastructure/config/studio-authoring-policy'
import { createAdminPublicationMediaClient } from './infrastructure/course-publication/admin-media.client'
import { createAdminCourseTransferClient } from './infrastructure/course-publication/admin-transfer.client'
import {
  createCoursePromotionPeerClient,
  createCoursePromotionSourceClient,
} from './infrastructure/course-publication/promotion-peer.client'
import { createAdultRemovalPurposeHttpGateway } from './infrastructure/gateways/adult-removal-purpose-http.gateway'
import { createAuthHttpGateway } from './infrastructure/gateways/auth-http.gateway'
import { createCatalogHttpGateway } from './infrastructure/gateways/catalog-http.gateway'
import { createConsentHttpGateway } from './infrastructure/gateways/consent-http.gateway'
import { createCurrentLearningActorHttpGateway } from './infrastructure/gateways/current-learning-actor-http.gateway'
import { createFamilyAuthorityHttpGateway } from './infrastructure/gateways/family-authority-http.gateway'
import { FunnelChallengeAnalyticsGateway } from './infrastructure/gateways/funnel-challenge-analytics.gateway'
import { createGatewayMessagingClient } from './infrastructure/gateways/gateway-messaging-client'
import { createGuardianAuthorizationHttpGateway } from './infrastructure/gateways/guardian-authorization-http.gateway'
import { createHubHttpGateway, noopHubGateway } from './infrastructure/gateways/hub-http.gateway'
import { createHubSubjectReportHttpGateway } from './infrastructure/gateways/hub-subject-report-http.gateway'
import { createLearnerRemovalPurposeHttpGateway } from './infrastructure/gateways/learner-removal-purpose-http.gateway'
import { HttpLessonCaptionsReader } from './infrastructure/gateways/lesson-captions-http.reader'
import { LiveProfileOwnershipGateway } from './infrastructure/gateways/live-profile-ownership.gateway'
import { createMultiplayerSubjectPurgeHttpGateway } from './infrastructure/gateways/multiplayer-subject-purge-http.gateway'
import { OpenRouterOAuthGateway } from './infrastructure/gateways/openrouter-oauth'
import { createParentReportAcceptanceHttpGateway } from './infrastructure/gateways/parent-report-acceptance-http.gateway'
import { createParentReportDeliveryHttpGateway } from './infrastructure/gateways/parent-report-delivery-http.gateway'
import { createParentReportGamesGateway } from './infrastructure/gateways/parent-report-games.gateway'
import { createProfileAgeBandsHttpGateway } from './infrastructure/gateways/profile-age-bands-http.gateway'
import { createProfileCommercialOriginGateway } from './infrastructure/gateways/profile-commercial-origin.gateway'
import { createProfileMergePurposeHttpGateway } from './infrastructure/gateways/profile-merge-purpose-http.gateway'
import { R2ProfileMergeObjectCopier } from './infrastructure/gateways/r2-profile-merge-objects'
import { createSchoolClassSessionHttpGateway } from './infrastructure/gateways/school-class-session-http.gateway'
import { createSchoolLearningScopeHttpGateway } from './infrastructure/gateways/school-learning-scope-http.gateway'
import { createSchoolLessonAssignmentHttpGateway } from './infrastructure/gateways/school-lesson-assignment-http.gateway'
import { createSchoolRecipientHttpGateway } from './infrastructure/gateways/school-recipient-http.gateway'
import { createSchoolWorkshopAuthorityHttpGateway } from './infrastructure/gateways/school-workshop-authority-http.gateway'
import { createStudioBuilderExecutorDelivery } from './infrastructure/gateways/studio-builder-executor.gateway'
import { createStudioRuntimeChecker } from './infrastructure/gateways/studio-runtime-checker'
import type { CloudflareSfuMediaProvider } from './infrastructure/live/cloudflare-sfu.provider'
import { createLiveMediaInfrastructure } from './infrastructure/live/create-live-media'
import {
  DrizzleLiveHomeCreationIndex,
  R2LiveHomeProjectStorage,
} from './infrastructure/live/live-home-projects'
import { OwnRecordingProvider } from './infrastructure/live/own-recording.provider'
import { createVimeoVideoDeleter } from './infrastructure/live/vimeo-video-deleter'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { DrizzleAccessRightsRepository } from './infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleActivityAttemptObjectsRepository } from './infrastructure/persistence/drizzle/activity-attempt-objects.repository'
import { DrizzleActivityAttemptRepository } from './infrastructure/persistence/drizzle/activity-attempts.repository'
import { DrizzleActivityDemoPrivateRepository } from './infrastructure/persistence/drizzle/activity-demo-private.repository'
import { DrizzleActivityLibraryRepository } from './infrastructure/persistence/drizzle/activity-library.repository'
import { familyPackageIntervalsOn } from './infrastructure/persistence/drizzle/adult-family-package'
import { DrizzleAdultProfileRepository } from './infrastructure/persistence/drizzle/adult-profile.repository'
import { DrizzleAdultRemovalPeerRepository } from './infrastructure/persistence/drizzle/adult-removal-peer.repository'
import { DrizzleAiUsageRepository } from './infrastructure/persistence/drizzle/ai-usage.repository'
import { DrizzleAnalyticsRepository } from './infrastructure/persistence/drizzle/analytics.repository'
import { ArquipelagoAvatarRepository } from './infrastructure/persistence/drizzle/arquipelago-avatar.repository'
import { ArquipelagoCoinsRepository } from './infrastructure/persistence/drizzle/arquipelago-coins.repository'
import { ArquipelagoCourseActivityRepository } from './infrastructure/persistence/drizzle/arquipelago-course-activity.repository'
import { ArquipelagoInventoryRepository } from './infrastructure/persistence/drizzle/arquipelago-inventory.repository'
import { DrizzleAvatarRepository } from './infrastructure/persistence/drizzle/avatar.repository'
import { DrizzleCanonicalCreationTombstonesRepository } from './infrastructure/persistence/drizzle/canonical-creation-tombstones.repository'
import { DrizzleCanonicalPrecopyOrphansRepository } from './infrastructure/persistence/drizzle/canonical-precopy-orphans.repository'
import { DrizzleCenariosRepository } from './infrastructure/persistence/drizzle/cenarios.repository'
import { DrizzlePublicacoesDeCenariosRepository } from './infrastructure/persistence/drizzle/cenarios-publicacoes.repository'
import { DrizzleCertificateRepository } from './infrastructure/persistence/drizzle/certificate.repository'
import { DrizzleChallengeConfigRepository } from './infrastructure/persistence/drizzle/challenge-config.repository'
import { DrizzleChallengeLifecycleRepository } from './infrastructure/persistence/drizzle/challenge-lifecycle.repository'
import { DrizzleClassRankingReader } from './infrastructure/persistence/drizzle/class-ranking.reader'
import { DrizzleContentAdminRepository } from './infrastructure/persistence/drizzle/content-admin.repository'
import { DrizzleCourseRepository } from './infrastructure/persistence/drizzle/course.repository'
import { DrizzleCourseEquivalenceRepository } from './infrastructure/persistence/drizzle/course-equivalence.repository'
import { DrizzleCoursePublicationRepository } from './infrastructure/persistence/drizzle/course-publication.repository'
import { DrizzleCourseRatingRepository } from './infrastructure/persistence/drizzle/course-rating.repository'
import {
  DrizzleCourseRemindersRepository,
  DrizzleCourseStartsRepository,
} from './infrastructure/persistence/drizzle/course-reminders.repository'
import { DrizzleCreationCleanupRepository } from './infrastructure/persistence/drizzle/creation-cleanup.repository'
import { DrizzleCreationExportRepository } from './infrastructure/persistence/drizzle/creation-export.repository'
import { DrizzleCreationHistoryImportRepository } from './infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceModeReader } from './infrastructure/persistence/drizzle/creation-source-control'
import { DrizzleCreationSourceGateReader } from './infrastructure/persistence/drizzle/creation-source-gate'
import { DrizzleCreationsRepository } from './infrastructure/persistence/drizzle/creations.repository'
import { createDbConnection, type DbConnection } from './infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from './infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleFamilyProfileAllocationsRepository } from './infrastructure/persistence/drizzle/family-profile-allocations.repository'
import { DrizzleFamilyProfileSourcesReader } from './infrastructure/persistence/drizzle/family-profile-sources.reader'
import { createFamilyTrial } from './infrastructure/persistence/drizzle/family-trial'
import { DrizzleFreeToolAccessReader } from './infrastructure/persistence/drizzle/free-tool-access.reader'
import { DrizzleGamificationRepository } from './infrastructure/persistence/drizzle/gamification.repository'
import { DrizzleGuardianCourseProgressReader } from './infrastructure/persistence/drizzle/guardian-course-progress.reader'
import {
  DrizzleGuardianCreationDropRepository,
  DrizzleGuardianCreationsReader,
  DrizzleStudioGameMarksRepository,
} from './infrastructure/persistence/drizzle/guardian-creations.repository'
import { DrizzleGuardianDashboardReader } from './infrastructure/persistence/drizzle/guardian-dashboard.reader'
import {
  DrizzleHelpCollectionRepository,
  DrizzleHelpTutorialRepository,
} from './infrastructure/persistence/drizzle/help.repository'
import { DrizzleInstitutionalFamilyAdmissionRepository } from './infrastructure/persistence/drizzle/institutional-family-admission'
import { DrizzleInviteGiftInviterRepository } from './infrastructure/persistence/drizzle/invite-gift-inviter.repository'
import { DrizzleKidsJourneyRepository } from './infrastructure/persistence/drizzle/kids-journey.repository'
import { DrizzleLearnerBandSnapshotRepository } from './infrastructure/persistence/drizzle/learner-band.repository'
import { DrizzleLearnerRemovalPeerRepository } from './infrastructure/persistence/drizzle/learner-removal-peer.repository'
import { DrizzleLearningRepository } from './infrastructure/persistence/drizzle/learning.repository'
import { DrizzleLessonCurriculumRefsRepository } from './infrastructure/persistence/drizzle/lesson-curriculum-refs.repository'
import { DrizzleLessonDraftRepository } from './infrastructure/persistence/drizzle/lesson-draft.repository'
import { DrizzleLessonEvidenceRepository } from './infrastructure/persistence/drizzle/lesson-evidence.repository'
import { DrizzleLessonLearnerDrawingRepository } from './infrastructure/persistence/drizzle/lesson-learner-drawing.repository'
import { DrizzleLessonInvestigationRepository } from './infrastructure/persistence/drizzle/lesson-learner-investigation.repository'
import { DrizzleLessonLearnerNoteRepository } from './infrastructure/persistence/drizzle/lesson-learner-note.repository'
import { DrizzleLessonObjectiveReferenceReader } from './infrastructure/persistence/drizzle/lesson-objective-reference.reader'
import { DrizzleLessonSetRepository } from './infrastructure/persistence/drizzle/lesson-set.repository'
import { DrizzleLiveRepository } from './infrastructure/persistence/drizzle/live.repository'
import { DrizzleLiveBenefitsRepository } from './infrastructure/persistence/drizzle/live-benefits.repository'
import { DrizzleLiveClassmatesReader } from './infrastructure/persistence/drizzle/live-classmates.reader'
import { DrizzleLiveCourseRepository } from './infrastructure/persistence/drizzle/live-course.repository'
import { DrizzleLiveHomeCopyRetirementRepository } from './infrastructure/persistence/drizzle/live-home-copy-retirement.repository'
import { DrizzleLiveLessonAccessRepository } from './infrastructure/persistence/drizzle/live-lesson-access.repository'
import { DrizzleLiveMaterialsRepository } from './infrastructure/persistence/drizzle/live-materials.repository'
import { readLiveQualificationMatrix } from './infrastructure/persistence/drizzle/live-qualification.reader'
import { DrizzleLiveWorkspaceRepository } from './infrastructure/persistence/drizzle/live-workspace.repository'
import { DrizzleMoradaHouseRepository } from './infrastructure/persistence/drizzle/morada-house.repository'
import { DrizzleParentReportRepository } from './infrastructure/persistence/drizzle/parent-report.repository'
import { DrizzleParentReportFactsReader } from './infrastructure/persistence/drizzle/parent-report-facts.reader'
import { DrizzlePaymentRefundRepository } from './infrastructure/persistence/drizzle/payment-refund.repository'
import { DrizzlePedidoMuralRepository } from './infrastructure/persistence/drizzle/pedido-mural.repository'
import { DrizzlePensaBoardRepository } from './infrastructure/persistence/drizzle/pensa-board.repository'
import { DrizzlePensaCheckpointsRepository } from './infrastructure/persistence/drizzle/pensa-checkpoints.repository'
import { DrizzlePensaFunnelRepository } from './infrastructure/persistence/drizzle/pensa-funnel.repository'
import { DrizzlePensaIdeasGuardianReader } from './infrastructure/persistence/drizzle/pensa-ideas-guardian.reader'
import { DrizzlePensaNarrationsRepository } from './infrastructure/persistence/drizzle/pensa-narrations.repository'
import { DrizzlePensaOperationsRepository } from './infrastructure/persistence/drizzle/pensa-operations.repository'
import { DrizzlePensaProjectCommands } from './infrastructure/persistence/drizzle/pensa-project.commands'
import { DrizzlePensaProjectRepository } from './infrastructure/persistence/drizzle/pensa-project.repository'
import { DrizzlePensaRewardsRepository } from './infrastructure/persistence/drizzle/pensa-rewards.repository'
import { DrizzlePensaTeamRepository } from './infrastructure/persistence/drizzle/pensa-team.repository'
import { DrizzlePintaCausalRepository } from './infrastructure/persistence/drizzle/pinta-causal-units.repository'
import { reminderQueue } from './infrastructure/persistence/drizzle/plan-reminders.repository'
import { DrizzleProcessedWebhookRepository } from './infrastructure/persistence/drizzle/processed-webhook.repository'
import { DrizzleProfileCapacityRepository } from './infrastructure/persistence/drizzle/profile-capacity.repository'
import { DrizzleProfileMergeRepository } from './infrastructure/persistence/drizzle/profile-merge.repository'
import { DrizzleProgressRepository } from './infrastructure/persistence/drizzle/progress.repository'
import { DrizzleQuizAttemptRepository } from './infrastructure/persistence/drizzle/quiz-attempt.repository'
import { DrizzleRankingSelfOnlyReader } from './infrastructure/persistence/drizzle/ranking-self-only.reader'
import { DrizzleRenewalReminderRepository } from './infrastructure/persistence/drizzle/renewal-reminder.repository'
import { DrizzleRoomRepository } from './infrastructure/persistence/drizzle/room.repository'
import { DrizzleSchoolAccessRepository } from './infrastructure/persistence/drizzle/school-access.repository'
import { DrizzleSchoolContentRepository } from './infrastructure/persistence/drizzle/school-content.repository'
import { DrizzleSchoolLearningAdmissionRepository } from './infrastructure/persistence/drizzle/school-learning-admission.repository'
import { DrizzleSchoolProvisionalWorkReader } from './infrastructure/persistence/drizzle/school-provisional-work.reader'
import { DrizzleSchoolTeachingReader } from './infrastructure/persistence/drizzle/school-teaching.reader'
import { DrizzleSchoolWallSourceReader } from './infrastructure/persistence/drizzle/school-wall-source.reader'
import { withSessionAdvisoryLock } from './infrastructure/persistence/drizzle/session-advisory-lock'
import { DrizzleShowcasePublicationRepository } from './infrastructure/persistence/drizzle/showcase-publication-delivery.repository'
import { DrizzleSkillsCoverageRepository } from './infrastructure/persistence/drizzle/skills-coverage.repository'
import { DrizzleStudentTestRunsRepository } from './infrastructure/persistence/drizzle/student-test-runs.repository'
import { DrizzleStudioAiAccountRepository } from './infrastructure/persistence/drizzle/studio-ai-account.repository'
import { DrizzleStudioAiUsageRepository } from './infrastructure/persistence/drizzle/studio-ai-usage.repository'
import { DrizzleStudioBuilderRepository } from './infrastructure/persistence/drizzle/studio-builder.repository'
import { DrizzleStudioLessonBindingRepository } from './infrastructure/persistence/drizzle/studio-lesson-binding.repository'
import { DrizzleStudioSubmissionRepository } from './infrastructure/persistence/drizzle/studio-submission.repository'
import { DrizzleStudioUnlockRepository } from './infrastructure/persistence/drizzle/studio-unlock.repository'
import { DrizzleTeacherThreadRepository } from './infrastructure/persistence/drizzle/teacher-thread.repository'
import { DrizzleUserDataPurgeRepository } from './infrastructure/persistence/drizzle/user-data-purge.repository'
import { DrizzleVideoPositionRepository } from './infrastructure/persistence/drizzle/video-position.repository'
import { DrizzleZappyRepository } from './infrastructure/persistence/drizzle/zappy.repository'
import { DrizzleZappyKnowledgeRepository } from './infrastructure/persistence/drizzle/zappy-knowledge.repository'
import { EncryptedRankingCursorCodec } from './infrastructure/security/ranking-cursor.codec'
import { studioAiVaultConfig } from './infrastructure/security/studio-ai-vault-config'
import { parsePublicationSource } from './interfaces/http/course-publication-source.dtos'
import { parsePublishedLessonBlock } from './interfaces/http/lesson-draft.dtos'
import { createSchoolLearningExecutionRequest } from './interfaces/http/school-learning-execution-request'
import { createServer } from './interfaces/http/server'
import { createLiveAuthorities } from './live-authorities.composition'
import { multiplayerSessionProof } from './multiplayer-session-proof.composition'
import { createNativeFreeCreations } from './native-free-creations.composition'
import { createNativeOwnGamification } from './native-own-gamification.composition'
import { createNativeOwnPersona } from './native-own-persona.composition'
import {
  createSchoolLessonCreations,
  createSchoolLessonDeliveries,
  createSchoolOriginLessonCreations,
  createSchoolOriginLessonDeliveries,
} from './school-lesson-creations.composition'
import { createSubjectToolUsage } from './subject-tool-usage.composition'

/** O prazo da faixa de quem vê o ranking, a liga e o perfil público (depois, o retrato guardado). */
const RANKING_BAND_TIMEOUT_MS = 1500
export interface Application {
  logger: Logger
  start(): Promise<void>
  stop(): Promise<void>
}

/**
 * Chave do advisory lock do ciclo de limpeza/retenção ('members' em ASCII int8;
 * string + cast ::bigint — o driver não tipa BigInt como parâmetro). O espaço de
 * advisory locks é GLOBAL ao banco compartilhado do monorepo — precisa ser única
 * entre os serviços (a do payments é 8103081227979411315).
 */
const RETENTION_ADVISORY_LOCK_KEY = '30792292938117747'

/**
 * Chave do advisory lock do REPORT semanal dos pais (retenção+1 — única no banco
 * compartilhado: payments 8103081227979411315, retenção 30792292938117747, hub
 * 51020304050607081, auth 1635430504). Só UMA réplica envia por ciclo.
 */
const PARENT_REPORT_ADVISORY_LOCK_KEY = '30792292938117748'

/**
 * Chave do advisory lock do LEMBRETE de renovação (report+1 — única no banco
 * compartilhado). Só UMA réplica envia por ciclo. Lock de SESSÃO (o ciclo faz HTTP).
 */
const RENEWAL_REMINDER_ADVISORY_LOCK_KEY = '30792292938117749'

/**
 * Atraso do ciclo de boot (retenção + `expireLapsed`, depois vencimentos e fim do acesso). O
 * intervalo de 6 h sozinho nunca roda quando o deploy é mais frequente que ele, e os avisos de
 * fim do acesso só olham para trás `ACCESS_ENDED_WINDOW_MS` (72 h). Alguns segundos depois do
 * `listen`, para não competir com a subida nem com o seed da jornada.
 */
const BOOT_CYCLE_DELAY_MS = 15_000

/**
 * Raiz de composição (injeção de dependências). ÚNICO lugar que instancia adapters
 * concretos e os pluga nos ports.
 */
export async function createApplication(env: Env): Promise<Application> {
  // Verify before opening connections: malformed deployment policy fails startup.
  const studioAuthoringPolicy = await loadStudioAuthoringPolicy(env)
  if (env.STUDIO_RUNTIME_HOSTS_JSON && !studioAuthoringPolicy)
    throw new Error('Os hosts de execução precisam de um catálogo aprovado.')
  const studioRuntimePolicy = studioAuthoringPolicy
    ? await createStudioRuntimePolicy(
        studioAuthoringPolicy.describe(),
        createStudioRuntimeHosts(
          studioAuthoringPolicy.describe().catalog,
          JSON.parse(env.STUDIO_RUNTIME_HOSTS_JSON ?? '[]'),
        ),
      )
    : undefined
  // Espelho Sentry: TODO log de nível ERROR vira evento/issue (a convenção do
  // package é "log ERROR = sinal alertável"). Sem DSN o capture é no-op.
  const logger = withSentryMirror(
    createLogger({
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
      pretty: env.NODE_ENV !== 'production',
    }),
  )

  const connection: DbConnection = createDbConnection(env.DATABASE_URL, {
    max: env.DATABASE_POOL_MAX,
    ssl: env.DATABASE_SSL,
  })
  const db = connection.db
  const publicationConfigured = Boolean(
    env.COURSE_PUBLICATION_ENVIRONMENT &&
      env.COURSE_PUBLICATION_ADMIN_URL &&
      env.COURSE_PUBLICATION_MEDIA_TOKEN,
  )
  const publicationRepository = new DrizzleCoursePublicationRepository(db, {
    parseBlock: parsePublishedLessonBlock,
    policy: studioAuthoringPolicy,
  })
  const productionPeer =
    env.COURSE_PUBLICATION_PRODUCTION_ADMIN_URL && env.COURSE_PUBLICATION_PEER_TOKEN
      ? createCoursePromotionPeerClient({
          url: env.COURSE_PUBLICATION_PRODUCTION_ADMIN_URL,
          token: env.COURSE_PUBLICATION_PEER_TOKEN,
          throughAdmin: true,
        })
      : undefined
  const sourcePeer =
    env.COURSE_PUBLICATION_STAGING_ADMIN_URL && env.COURSE_PUBLICATION_SOURCE_TOKEN
      ? createCoursePromotionSourceClient({
          url: env.COURSE_PUBLICATION_STAGING_ADMIN_URL,
          token: env.COURSE_PUBLICATION_SOURCE_TOKEN,
          throughAdmin: true,
          decodeSource: (value) => readPublicationSource(parsePublicationSource(value)),
        })
      : undefined
  const publicationService = publicationConfigured
    ? new CoursePublicationService(
        publicationRepository,
        env.COURSE_PUBLICATION_ENVIRONMENT!,
        productionPeer,
      )
    : undefined
  const publicationMedia =
    env.COURSE_PUBLICATION_ADMIN_URL &&
    env.COURSE_PUBLICATION_MEDIA_TOKEN &&
    env.COURSE_PUBLICATION_ENVIRONMENT
      ? createAdminPublicationMediaClient({
          url: env.COURSE_PUBLICATION_ADMIN_URL,
          token: env.COURSE_PUBLICATION_MEDIA_TOKEN,
          environment: env.COURSE_PUBLICATION_ENVIRONMENT,
        })
      : undefined
  const transferMedia =
    sourcePeer && env.COURSE_PUBLICATION_ADMIN_URL && env.COURSE_PUBLICATION_MEDIA_TOKEN
      ? createAdminCourseTransferClient({
          url: env.COURSE_PUBLICATION_ADMIN_URL,
          token: env.COURSE_PUBLICATION_MEDIA_TOKEN,
        })
      : undefined
  const promotionProcessor =
    publicationMedia && transferMedia && sourcePeer
      ? new CoursePromotionProcessor(
          publicationRepository,
          publicationMedia,
          transferMedia,
          sourcePeer,
        )
      : undefined
  const publicationWorker = publicationMedia
    ? new CoursePublicationWorker(
        publicationRepository,
        publicationMedia,
        (jobId, error) =>
          logger.error('course_publication.failed', { jobId, error: serializeError(error) }),
        promotionProcessor,
      )
    : undefined
  const clock = () => new Date()
  // Multiplayer (5.5c): o aviso imediato ao Multiplayer, sem travar nem falhar quem grava.
  const multiplayerNotice = (notice: ProfileRevocation) => {
    void sendProfileRevocation(
      { url: env.MULTIPLAYER_REVOCATION_URL, token: env.MULTIPLAYER_REVOCATION_TOKEN },
      notice,
    ).then((sent) => {
      if (!sent && env.MULTIPLAYER_REVOCATION_URL)
        logger.warn('multiplayer.revocation_failed', { reason: notice.reason })
    })
  }
  // Adapters
  const learningRepository = new DrizzleLearningRepository(db, studioAuthoringPolicy)
  const courses = new DrizzleCourseRepository(db)
  const content = new DrizzleContentAdminRepository(db, studioAuthoringPolicy)
  const entitlements = new DrizzleEntitlementRepository(db)
  const progress = new DrizzleProgressRepository(db)
  const positions = new DrizzleVideoPositionRepository(db)
  const quizAttempts = new DrizzleQuizAttemptRepository(db)
  const studioSubmissions = new DrizzleStudioSubmissionRepository(db)
  const ratings = new DrizzleCourseRatingRepository(db)
  const gamificationRepo = new DrizzleGamificationRepository(db)
  const challengeConfigRepo = new DrizzleChallengeConfigRepository(db)
  const certificates = new DrizzleCertificateRepository(db)
  const processed = new DrizzleProcessedWebhookRepository(db)
  const catalog = createCatalogHttpGateway({
    baseUrl: env.CATALOG_BASE_URL,
    timeoutMs: env.CATALOG_REQUEST_TIMEOUT_MS,
    internalToken: env.CATALOG_INTERNAL_TOKEN,
    logger,
  })
  // Notificador do hub (comunidade) no grant — best-effort. Sem HUB_BASE_URL (dev/local
  // ou hub não configurado) cai no no-op; o TTL do micro-cache do hub cobre.
  const hub = env.HUB_BASE_URL
    ? createHubHttpGateway({
        baseUrl: env.HUB_BASE_URL,
        hmacSecret: env.GATEWAY_HMAC_SECRET,
        timeoutMs: env.HUB_REQUEST_TIMEOUT_MS,
        logger,
      })
    : noopHubGateway
  // O executor dos objetivos que RODAM o jogo (etapa 3 dos objetivos, 18/10/2026).
  const projectExecutor =
    env.STUDIO_PRO_RUNTIME_URL && env.STUDIO_PRO_RUNTIME_TOKEN
      ? createStudioRuntimeChecker({
          runtimeUrl: env.STUDIO_PRO_RUNTIME_URL,
          runtimeToken: env.STUDIO_PRO_RUNTIME_TOKEN,
          logger,
        })
      : undefined

  // Casos de uso do aluno
  // Curso AO VIVO (14/10/2026): a aula abre pela vaga na turma (grants das oficinas).
  const liveLessonAccess = new DrizzleLiveLessonAccessRepository(db)
  const kidsJourneyRepo = new DrizzleKidsJourneyRepository(db)
  // O registro dos perfis Kids (a linha da admissão): quem lê o perfil confere que ele foi admitido.
  const kidsRegistry = { owners: (ids: readonly string[]) => kidsJourneyRepo.listOwners(ids) }
  // Trilhas por faixa (T4): a faixa efetiva e a varredura dos retratos (learner-band.composition.ts).
  const learnerBands = createLearnerBands({ db, sql: connection.sql, env, clock, logger })
  // Trilhas por faixa (T8): as ferramentas por faixa (política, guardado e a Jornada antiga).
  const toolAccessRepository = new DrizzleToolAccessRepository(db)
  const toolAccess = new ToolAccessService({
    policy: toolAccessRepository,
    learners: toolAccessRepository,
    bands: learnerBands.service,
    logger,
  })
  // Lote FA: o portão das ferramentas do adulto (a faixa Realizador ∪ o que a conta já ganhou).
  const adultTools = new RealizadorToolGate(toolAccess)
  // Sistema Zero Escola, lote E6: as vagas e as licenças da escola (contrato, Biblioteca Escolar e
  // Jornada do professor).
  const schoolAccessRepository = new DrizzleSchoolAccessRepository(db)
  const schoolSeats = new SchoolSeatAccess({ grants: new DrizzleAccessRightsRepository(db), clock })
  // A regra do Zappy da escola: o estado da turma vem do serviço das escolas pela borda (HMAC do
  // consumidor `members`). Sem a borda configurada, a criança com vaga fica com o Zappy desligado
  // (`indisponivel`); quem não tem vaga não é afetado.
  const schoolZappy = new SchoolZappyService({
    seats: schoolAccessRepository,
    classes:
      env.GATEWAY_URL && env.MEMBERS_HMAC_SECRET
        ? createSchoolClassSessionHttpGateway({
            gatewayUrl: env.GATEWAY_URL,
            hmacSecret: env.MEMBERS_HMAC_SECRET,
          })
        : undefined,
    clock,
    logger,
  })
  const profileScopedAccess = new ProfileScopedAccessService({
    origin: createProfileCommercialOriginGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
    }),
    inventory: new DrizzleAccessRightsRepository(db),
    courses,
    clock,
  })
  const familyCourseAccess = createFamilyCourseAccess(
    familyCommerceAuthority({ env, clock }),
    createHubAccessReader(db, clock),
    clock,
  )
  const checkAccess = new CheckAccessService(
    courses,
    entitlements,
    // Lote FC1: o perfil Kids admitido na conta (no lugar do currículo da Jornada).
    kidsRegistry,
    clock,
    liveLessonAccess,
    // Jornada única (J4c): a compra da cópia `-adulto` vale no curso canônico.
    new DrizzleCourseEquivalenceRepository(db),
    // E6: a Jornada do professor no app Escola (fonte `institution_link` vigente).
    schoolAccessRepository,
    profileScopedAccess,
    familyCourseAccess,
  )
  // S2S: resolução de acesso em lote (consumido pela comunidade @sistemazero/hub).
  // Lote 17: a chave dos pais do Clube (`profileId` no access-check). O `parentControls` nasce
  // mais abaixo (depende do `authGateway`); a leitura só acontece por requisição, depois do boot.
  const accessCheck = new AccessCheckService(
    entitlements,
    clock,
    {
      forChild: (profileId) => parentControls.forChild(profileId),
    },
    profileScopedAccess,
    {
      authority: familyCommerceAuthority({ env, clock }),
      reader: createHubAccessReader(db, clock),
    },
  )
  const cenariosRepo = new DrizzleCenariosRepository(db)
  const cenariosService = new CenariosService(cenariosRepo, clock, {
    staging: process.env.RAILWAY_ENVIRONMENT_NAME === 'staging',
    modo: env.CENARIOS_MODO,
    regioes: env.CENARIOS_REGIOES,
    lista: new Set(
      (env.CENARIOS_LISTA ?? '')
        .split(',')
        .map((id) => id.trim().toLowerCase())
        .filter(Boolean),
    ),
    ...criarConferenciaDoMolda({ accessCheck, ferramentas: toolAccess }),
    ...(env.CENARIOS_COTA_DA_CONTA_MB
      ? { cotaDaContaBytes: env.CENARIOS_COTA_DA_CONTA_MB * 1024 ** 2 }
      : {}),
  })
  const publicacoesDeCenarios = new PublicacoesDeCenariosService(
    new DrizzlePublicacoesDeCenariosRepository(db),
    cenariosRepo,
    cenariosService,
    clock,
  )
  const kidsProfileAdmission = new KidsProfileAdmissionService(
    kidsJourneyRepo,
    // C3: o perfil que a família assumiu da escola (origem institucional, conta criadora nula).
    new DrizzleInstitutionalFamilyAdmissionRepository(db, clock),
  )
  const profileCapacity = new ProfileCapacityService(
    new DrizzleProfileCapacityRepository(db, clock),
  )
  const studioUnlockRepo = new DrizzleStudioUnlockRepository(db, clock)
  const getStudioUnlocks = new GetStudioUnlocksService(gamificationRepo, studioUnlockRepo, logger, {
    bands: learnerBands.service,
    grants: studioUnlockRepo,
    adult: {
      actors: createCurrentLearningActorHttpGateway({
        baseUrl: env.AUTH_BASE_URL,
        internalToken: env.AUTH_INTERNAL_TOKEN,
        clock,
      }),
      clock,
    },
  })
  const multiplayerProof = multiplayerSessionProof(env, clock)
  const stagingPreview =
    process.env.RAILWAY_ENVIRONMENT_NAME === 'staging' ? multiplayerProof : undefined
  const freeStudioAccess = new FreeStudioAccessService(
    accessCheck,
    getStudioUnlocks,
    toolAccess,
    stagingPreview,
  )
  const authorizeFreeRuntime = new AuthorizeFreeRuntimeService(
    freeStudioAccess,
    studioRuntimePolicy,
    studioAuthoringPolicy,
  )
  // "Meus testes" no Pro: os testes da criança no executor do "Verificar projeto".
  const studioStudentTests = new StudioStudentTestsService(
    freeStudioAccess,
    projectExecutor ?? null,
  )
  const liveBenefits = new DrizzleLiveBenefitsRepository(db)
  // S2S: teto de perfis kids da conta (consumido pelo `auth` ao criar perfil).
  const profileAllowance = new GetProfileAllowanceService(
    entitlements,
    clock,
    {
      defaultMaxProfiles: env.DEFAULT_KIDS_MAX_PROFILES,
    },
    liveBenefits,
    courses,
  )
  // Quota de IA por conta (o BFF consome 1 crédito antes de cada ida ao LLM).
  const aiUsageRepo = new DrizzleAiUsageRepository(db)
  const studioAiSecrets = studioAiVaultConfig(env)
  const studioAiAccountsRepo = new DrizzleStudioAiAccountRepository(db)
  const studioAiAccount = new StudioAiAccountService({
    accounts: studioAiAccountsRepo,
    oauth: new OpenRouterOAuthGateway(),
    ...studioAiSecrets,
  })
  const studioAiUsageRepo = new DrizzleStudioAiUsageRepository(db)
  const studioBuilderRepository = new DrizzleStudioBuilderRepository(
    db,
    env.STUDIO_PYTHON_RUNTIME_URL ? new URL(env.STUDIO_PYTHON_RUNTIME_URL).origin : undefined,
    clock,
  )
  const pythonBuilderPolicy = new StudioPythonBuilderPolicy(
    authorizeFreeRuntime,
    Boolean(env.STUDIO_PYTHON_RUNTIME_URL && env.STUDIO_PYTHON_RUNTIME_TOKEN),
  )
  const studioBuilder = new StudioBuilderService(
    studioBuilderRepository,
    clock,
    Boolean(env.STUDIO_BUILDER_EXECUTOR_URL && env.STUDIO_BUILDER_EXECUTOR_SECRET),
    Boolean(env.ADULT_STUDIO_BUILDER_EXECUTOR_URL && env.STUDIO_BUILDER_EXECUTOR_SECRET),
    (...args) => pythonBuilderPolicy.execute(...args),
    async (actor, signal) => {
      signal.throwIfAborted()
      await freeStudioAccess.execute(
        { ...actor, audience: actor.audience ?? 'kids', readOnly: false },
        'existing-pro',
        'javascript',
      )
      signal.throwIfAborted()
    },
  )
  const studioAiUsage = new StudioAiUsageService({
    repository: studioAiUsageRepo,
    vault: studioAiSecrets.vault,
    clock,
    limits: {
      dailyLimit: env.AI_LIMIT_DAILY,
      monthlyLimit: env.AI_LIMIT_MONTHLY,
      dailyMicroUsd: env.STUDIO_AI_DAILY_MICRO_USD,
      monthlyMicroUsd: env.STUDIO_AI_MONTHLY_MICRO_USD,
      maxConcurrent: env.STUDIO_AI_MAX_CONCURRENT,
      externalDailyRuns: env.STUDIO_AI_EXTERNAL_DAILY_RUNS,
      priceCaps: {
        prompt: env.STUDIO_AI_MAX_PROMPT_PRICE,
        completion: env.STUDIO_AI_MAX_COMPLETION_PRICE,
        request: 0,
      },
    },
  })
  const studioBuilderCoordinator = createStudioBuilderCoordinator({
    pending: (now, limit) => studioBuilderRepository.pendingExecutions(now, limit),
    reconcile: async (job) =>
      (
        await studioBuilder.execute(job.actor, {
          operation: 'get',
          id: job.id,
          projectId: job.projectId,
        })
      )?.job ?? null,
    finish: async (job) => {
      await studioAiUsage.finish(job.actor, job.id)
    },
    deliver: createStudioBuilderExecutorDelivery({
      kidsUrl: env.STUDIO_BUILDER_EXECUTOR_URL,
      adultUrl: env.ADULT_STUDIO_BUILDER_EXECUTOR_URL,
      secret: env.STUDIO_BUILDER_EXECUTOR_SECRET,
    }),
    report: (error) =>
      logger.error('studio.builder_delivery_failed', {
        error: error instanceof Error ? error.name : 'Error',
      }),
  })
  const consumeAiUsage = new ConsumeAiUsageService({
    aiUsage: aiUsageRepo,
    dailyLimit: env.AI_LIMIT_DAILY,
    monthlyLimit: env.AI_LIMIT_MONTHLY,
    clock,
  })
  // Leitura do saldo (medidor da criança + painel dos pais). MESMO repo e MESMAS
  // envs do consume: os tetos vivem num lugar só.
  const aiCredits = new GetAiCreditsService({
    studioAccounts: studioAiAccountsRepo,
    aiUsage: aiUsageRepo,
    dailyLimit: env.AI_LIMIT_DAILY,
    monthlyLimit: env.AI_LIMIT_MONTHLY,
    clock,
  })
  const aiUsageStats = new GetAiUsageStatsService(aiUsageRepo, clock, studioAiUsageRepo)
  const pensaFunnel = new GetPensaFunnelService(new DrizzlePensaFunnelRepository(db), clock)
  const zappy = new ZappyHistoryService(new DrizzleZappyRepository(db), clock)
  // Preferência própria e relatório por guarda atual. A leitura não concede licença;
  // o job precisa também da URL pública e da fronteira qualificada de mensageria.
  const parentReports = new DrizzleParentReportRepository(db, clock)
  const parentReportAuthority = createParentReportDeliveryHttpGateway({
    baseUrl: env.AUTH_BASE_URL,
    internalToken: env.AUTH_INTERNAL_TOKEN,
    clock,
  })
  const parentReportFacts = new ParentReportSnapshotReader(
    new DrizzleParentReportFactsReader(db),
    createParentReportGamesGateway({
      hubUrl: env.HUB_BASE_URL,
      hmacSecret: env.MEMBERS_HMAC_SECRET,
      clock,
    }),
  )
  const parentReportAcceptanceSource =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN && env.KIDS_COMMUNITY_URL
      ? new AuthorizeParentReportAcceptanceService({
          authority: parentReportAuthority,
          facts: parentReportFacts,
          kidsUrl: env.KIDS_COMMUNITY_URL,
          familiaUrl: env.COMMUNITY_URL,
          clock,
        })
      : undefined
  // Mesa da família: o envio só existe com estes quatro; sem eles, a tela não promete um dia.
  const parentReportSends = Boolean(
    parentReportAcceptanceSource &&
      env.GATEWAY_URL &&
      env.MEMBERS_HMAC_SECRET &&
      env.KIDS_COMMUNITY_URL,
  )
  const parentReportPrefs = new ParentReportPrefsService({
    identity: new LearningOwnIdentityService({
      regular: createOwnRegularSessionHttpGateway({
        baseUrl: env.AUTH_BASE_URL,
        internalToken: env.AUTH_INTERNAL_TOKEN,
        clock,
      }),
      clock,
    }),
    preferences: parentReports,
    ...(parentReportSends
      ? { schedule: { dow: env.PARENT_REPORT_DOW, hour: env.PARENT_REPORT_HOUR, clock } }
      : {}),
  })
  // Auth S2S (nomes/flag-público das crianças) — reusado pelo report dos pais E pela
  // liga kids (rosto+nome dos colegas). `null` (dev/local sem envs) → ambos degradam.
  const authGateway =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? createAuthHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          timeoutMs: env.AUTH_REQUEST_TIMEOUT_MS,
          logger,
        })
      : null
  const parentReportSender =
    parentReportSends &&
    parentReportAcceptanceSource &&
    env.GATEWAY_URL &&
    env.MEMBERS_HMAC_SECRET &&
    env.KIDS_COMMUNITY_URL
      ? new SendCurrentParentReportsService({
          authority: parentReportAuthority,
          facts: parentReportFacts,
          acceptance: createParentReportAcceptanceHttpGateway({
            gatewayUrl: env.GATEWAY_URL,
            hmacSecret: env.MEMBERS_HMAC_SECRET,
            clock,
          }),
          clock,
          logger,
          options: {
            dow: env.PARENT_REPORT_DOW,
            hour: env.PARENT_REPORT_HOUR,
            batchLimit: env.PARENT_REPORT_BATCH_LIMIT,
            kidsUrl: env.KIDS_COMMUNITY_URL,
            familiaUrl: env.COMMUNITY_URL,
          },
        })
      : null

  const challengeAnalytics =
    env.FUNNEL_URL && env.FUNNEL_INTERNAL_TOKEN
      ? new FunnelChallengeAnalyticsGateway(
          env.FUNNEL_URL,
          env.FUNNEL_INTERNAL_TOKEN,
          env.AUTH_REQUEST_TIMEOUT_MS,
        )
      : undefined

  // Lembrete de RENOVAÇÃO (anual à vista): mesmo quarteto do report dos pais +
  // FUNNEL_URL (o link /renovar vive no funil). Sem as envs = no-op (dev).
  const renewalReminderSender =
    authGateway &&
    env.GATEWAY_URL &&
    env.MEMBERS_HMAC_SECRET &&
    env.FUNNEL_URL &&
    env.KIDS_COMMUNITY_URL
      ? new SendRenewalRemindersService(
          new DrizzleRenewalReminderRepository(db),
          authGateway,
          createGatewayMessagingClient({
            gatewayUrl: env.GATEWAY_URL,
            consumerId: 'members',
            hmacSecret: env.MEMBERS_HMAC_SECRET,
          }),
          clock,
          logger,
          {
            daysBefore: env.RENEWAL_REMINDER_DAYS_BEFORE,
            batchLimit: env.RENEWAL_REMINDER_BATCH_LIMIT,
            funnelUrl: env.FUNNEL_URL,
            kidsUrl: env.KIDS_COMMUNITY_URL,
            adultUrl: env.COMMUNITY_URL,
          },
          challengeAnalytics,
        )
      : null
  const challengeLifecycleSender =
    authGateway &&
    env.GATEWAY_URL &&
    env.MEMBERS_HMAC_SECRET &&
    env.FUNNEL_URL &&
    env.KIDS_COMMUNITY_URL
      ? new SendChallengeLifecycleService(
          new DrizzleChallengeLifecycleRepository(db, logger),
          authGateway,
          createGatewayMessagingClient({
            gatewayUrl: env.GATEWAY_URL,
            consumerId: 'members',
            hmacSecret: env.MEMBERS_HMAC_SECRET,
          }),
          clock,
          logger,
          {
            batchLimit: env.RENEWAL_REMINDER_BATCH_LIMIT,
            funnelUrl: env.FUNNEL_URL,
            kidsUrl: env.KIDS_COMMUNITY_URL,
            adultUrl: env.COMMUNITY_URL,
          },
          challengeAnalytics,
        )
      : null
  // Fim do acesso (20/10/2026): presente de 7 dias (2 dias antes e no dia) e assinatura da
  // Comunidade que venceu (Kids e adulta). Mesmo quarteto + FUNNEL_URL; roda no mesmo ciclo.
  const accessEndedSender =
    authGateway && env.GATEWAY_URL && env.MEMBERS_HMAC_SECRET && env.FUNNEL_URL
      ? new SendAccessEndedMessagesService(
          new DrizzleRenewalReminderRepository(db),
          authGateway,
          createGatewayMessagingClient({
            gatewayUrl: env.GATEWAY_URL,
            consumerId: 'members',
            hmacSecret: env.MEMBERS_HMAC_SECRET,
          }),
          clock,
          logger,
          {
            funnelUrl: env.FUNNEL_URL,
            batchLimit: env.RENEWAL_REMINDER_BATCH_LIMIT,
            kidsAppUrl: env.KIDS_COMMUNITY_URL,
            adultAppUrl: env.COMMUNITY_URL,
          },
        )
      : null
  // Lembretes do curso (25/11/2026): não começou (2 dias), parou (7 dias) e concluiu (apresenta a
  // Comunidade). Mesmo quarteto + FUNNEL_URL; roda no mesmo ciclo e trava dos avisos acima.
  const courseRemindersSender =
    authGateway && env.GATEWAY_URL && env.MEMBERS_HMAC_SECRET && env.FUNNEL_URL
      ? new SendCourseRemindersService(
          new DrizzleCourseRemindersRepository(db),
          authGateway,
          createGatewayMessagingClient({
            gatewayUrl: env.GATEWAY_URL,
            consumerId: 'members',
            hmacSecret: env.MEMBERS_HMAC_SECRET,
          }),
          clock,
          logger,
          {
            funnelUrl: env.FUNNEL_URL,
            kidsAppUrl: env.KIDS_COMMUNITY_URL,
            adultAppUrl: env.COMMUNITY_URL,
          },
        )
      : null
  const listMyCourses = new ListMyCoursesService(
    entitlements,
    courses,
    progress,
    positions,
    gamificationRepo,
    clock,
    kidsRegistry,
  )
  const listCatalog = new ListCatalogService(
    courses,
    entitlements,
    gamificationRepo,
    clock,
    kidsRegistry,
    familyCourseAccess,
  )
  const getMyCourse = new GetMyCourseService(
    checkAccess,
    courses,
    progress,
    positions,
    ratings,
    gamificationRepo,
  )
  // "Como fazer": coleções e tutoriais da biblioteca de ajuda do Kids. O Zappy pesquisa os
  // tutoriais publicados pelo MESMO serviço (é a mesma linha que o admin publica).
  const help = new HelpService(
    new DrizzleHelpCollectionRepository(db),
    new DrizzleHelpTutorialRepository(db),
    clock,
  )
  const adultHelp = new HelpService(
    new DrizzleHelpCollectionRepository(db, 'adult'),
    new DrizzleHelpTutorialRepository(db, 'adult'),
    clock,
  )

  let liveMedia: CloudflareSfuMediaProvider | undefined
  let liveRecording: OwnRecordingProvider | undefined
  let stopLiveRecording: (() => Promise<void>) | undefined
  const liveRepository = new DrizzleLiveRepository(db)
  const liveAuthorities = createLiveAuthorities(env, clock)
  const liveMaterials = new LiveMaterialsService(new DrizzleLiveMaterialsRepository(db), clock)
  const liveConfigurationComplete = Boolean(
    env.LIVE_SFU_APP_ID &&
      env.LIVE_SFU_APP_SECRET &&
      env.LIVE_TURN_KEY_ID &&
      env.LIVE_TURN_API_TOKEN &&
      env.LIVE_SUPERVISOR_URL &&
      env.LIVE_SUPERVISOR_TOKEN &&
      env.LIVE_RECORDER_URL &&
      env.LIVE_RECORDER_TOKEN,
  )
  if (env.LIVE_MEDIA_READY && !liveConfigurationComplete)
    throw new Error('LIVE_MEDIA_READY exige SFU, TURN, supervisor e gravador configurados.')
  // As recompensas dos encontros dependem da gamificação, montada mais abaixo: o LiveService
  // recebe um delegado que passa a valer quando ela existe (antes disso, nada a premiar).
  let liveRewardsImpl: LiveRewardsPort | undefined
  // As chaves dos pais nas oficinas: o serviço de controles é montado mais abaixo.
  let liveParentControls: ParentControlsService | undefined
  const liveService = new LiveService(
    liveRepository,
    clock,
    new LiveProfileOwnershipGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      timeoutMs: env.AUTH_REQUEST_TIMEOUT_MS,
    }),
    {
      ...liveAuthorities,
      mediaReady: env.LIVE_MEDIA_READY,
      publicIdentities: authGateway ?? undefined,
      onIdentityError: () => logger.warn('live.public_identity_unavailable'),
      async onPermissionsChanged(occurrenceId) {
        // Media revocation must be prompt and is awaited. The recorder is NOT: a slow or
        // unreachable recorder must not hold a teacher's command or a child's join (the
        // recording loop retries it with its own backoff).
        void liveRecording
          ?.syncOccurrence(occurrenceId)
          .catch(() => logger.warn('live_recording.sync_deferred', { occurrenceId }))
        await liveMedia?.reconcile(occurrenceId)
      },
      // Cohorts of LIVE courses: the course, its published lessons, parts and Studio blocks.
      courses: new DrizzleLiveCourseRepository(db),
      recordingBucket: env.LIVE_RECORDING_BUCKET,
      // Chapters of a published recording come from the segment timeline of the recorder.
      async recordingTimeline(occurrenceId) {
        return (await liveRecording?.timeline(occurrenceId)) ?? null
      },
      liveRewards: {
        encounterAttended: (input) =>
          liveRewardsImpl?.encounterAttended(input) ?? Promise.resolve(),
      },
      onRewardsError(error) {
        logger.warn('live.rewards_failed', { error: serializeError(error) })
      },
      qualification: {
        forCourse: (courseId) => readLiveQualificationMatrix(db, courseId),
      },
      parentControls: {
        liveControls: async (learnerId) => {
          if (!liveParentControls) throw new Error('Controles dos pais ainda não montados.')
          return liveParentControls.liveControls(learnerId)
        },
      },
      // Oficinas da escola E-5: só entra na turma da escola quem tem a vaga da escola.
      schoolSeats: schoolAccessRepository,
      // E-6: quem vem do app Escola conduz só com a delegação de agora no serviço das escolas.
      ...(env.GATEWAY_URL && env.MEMBERS_HMAC_SECRET
        ? {
            schoolAuthority: createSchoolWorkshopAuthorityHttpGateway({
              gatewayUrl: env.GATEWAY_URL,
              hmacSecret: env.MEMBERS_HMAC_SECRET,
            }),
          }
        : {}),
    },
  )
  if (liveConfigurationComplete) {
    liveMedia = createLiveMediaInfrastructure({
      db,
      live: liveService,
      config: {
        appId: env.LIVE_SFU_APP_ID!,
        appSecret: env.LIVE_SFU_APP_SECRET!,
        turnKeyId: env.LIVE_TURN_KEY_ID!,
        turnApiToken: env.LIVE_TURN_API_TOKEN!,
        supervisorUrl: env.LIVE_SUPERVISOR_URL!,
        supervisorToken: env.LIVE_SUPERVISOR_TOKEN!,
      },
    })
    liveRecording = new OwnRecordingProvider(db, liveRepository, liveService, {
      url: env.LIVE_RECORDER_URL!,
      token: env.LIVE_RECORDER_TOKEN!,
      ...(env.VIMEO_ACCESS_TOKEN ? { vimeo: createVimeoVideoDeleter(env.VIMEO_ACCESS_TOKEN) } : {}),
    })
  }
  const liveWorkspaceRepository = new DrizzleLiveWorkspaceRepository(db)
  const liveHomeStorage =
    env.R2_ACCOUNT_ID &&
    env.R2_ACCESS_KEY_ID &&
    env.R2_SECRET_ACCESS_KEY &&
    env.R2_UGC_BUCKET &&
    env.R2_PRIVATE_BUCKET
      ? new R2LiveHomeProjectStorage({
          accountId: env.R2_ACCOUNT_ID,
          accessKeyId: env.R2_ACCESS_KEY_ID,
          secretAccessKey: env.R2_SECRET_ACCESS_KEY,
          creationsBucket: env.R2_UGC_BUCKET,
          copiesBucket: env.R2_PRIVATE_BUCKET,
        })
      : undefined
  // Item 10: as cópias das vagas que saíram ou foram apagadas saem do bucket privado.
  const liveHomeCopyRetirement = liveHomeStorage
    ? new LiveHomeCopyRetirementService(
        new DrizzleLiveHomeCopyRetirementRepository(db, clock),
        liveHomeStorage,
      )
    : undefined
  // Item 10: o projeto de casa que a família traz para a oficina (lê no R2, guarda a cópia).
  const liveHomeCopies = new LiveHomeCopyService({
    repository: liveRepository,
    courses: new DrizzleLiveCourseRepository(db),
    workspaces: liveWorkspaceRepository,
    parentAuthority: liveAuthorities.parentAuthority,
    index: new DrizzleLiveHomeCreationIndex(db),
    storage: liveHomeStorage,
    clock,
    id: randomUUID,
  })
  const liveWorkspace = new LiveWorkspaceService(
    liveWorkspaceRepository,
    liveService,
    clock,
    {
      // Without a configured recorder nothing can be recording: help is never blocked by it.
      async confirmPaused(occurrenceId) {
        await liveRecording?.confirmPaused(occurrenceId)
      },
    },
    {
      async canContinue(accountId) {
        return (await accessCheck.execute(accountId, [])).communities.includes('estudio-completo')
      },
    },
    undefined,
    undefined,
    liveHomeCopies,
  )
  const livePublication = new LivePublicationService(liveWorkspace, env.INTERNAL_API_TOKEN, clock)
  const zappyKnowledge = new ZappyKnowledgeService(
    new DrizzleZappyKnowledgeRepository(db),
    listMyCourses,
    getMyCourse,
    clock,
    help,
    adultHelp,
  )
  const teacherThreads = new TeacherThreadsService(new DrizzleTeacherThreadRepository(db), clock)

  const avatarRepo = new DrizzleAvatarRepository(db)
  const roomRepo = new DrizzleRoomRepository(db)
  const preferencesRepository = new DrizzleLearningPreferencesRepository(db, clock)
  const preferences = new LearningPreferencesService(preferencesRepository)
  const learner = new ResolveLearnerExecutionService(
    createLearnerStorageHttpGateway({
      baseUrl: env.AUTH_BASE_URL ?? 'http://localhost:3002',
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
  )
  const guardianAuthority =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? createGuardianAuthorizationHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
        })
      : undefined
  const guardianProgress = new GetGuardianCourseProgressService({
    authority: guardianAuthority,
    reader: new DrizzleGuardianCourseProgressReader(db, clock, {
      access: profileScopedAccess,
      entitlements,
    }),
    clock,
  })
  // O que a criança conta na aula (11/12/2026): a aula grava e lê; o responsável lê os recentes.
  const lessonLearnerNotes = new DrizzleLessonLearnerNoteRepository(db)
  // E o desenho como resposta (Explorador): o arquivo no bucket, a chave na linha.
  const lessonLearnerDrawings = new DrizzleLessonLearnerDrawingRepository(db)
  // E o diário de testes do Inventor: um registro por teste, pelo id da tela.
  const lessonInvestigations = new DrizzleLessonInvestigationRepository(db)
  const guardianLessonNotes = new GetGuardianLessonNotesService({
    authority: guardianAuthority,
    notes: lessonLearnerNotes,
    drawings: lessonLearnerDrawings,
    investigations: lessonInvestigations,
    clock,
  })
  // Mural do Explorador (11/12/2026): a criança pede para mostrar um jogo; o responsável decide.
  const pedidosMural = new DrizzlePedidoMuralRepository(db)
  // O Meu acervo do Construtor (11/12/2026): as imagens que a criança baixou do Pinta.
  const creationExports = new DrizzleCreationExportRepository(db, clock)
  // Criações na área do responsável (16/12/2026): a lista e a baixa pela fonte viva, e os envios.
  const guardianCreationDrops = new DrizzleGuardianCreationDropRepository(db, clock)
  const guardianCreationsReader = new DrizzleGuardianCreationsReader(db)
  const guardianCreations = new GuardianCreationsService({
    authority: guardianAuthority,
    creations: guardianCreationsReader,
    drops: guardianCreationDrops,
    clock,
  })
  // Os jogos do Estúdio na área do responsável (galeria do Estúdio da Faísca, 18/12/2026).
  const studioGameMarks = new DrizzleStudioGameMarksRepository(db, clock)
  const guardianStudioGames = new GuardianStudioGamesService({
    authority: guardianAuthority,
    creations: guardianCreationsReader,
    marks: studioGameMarks,
    clock,
  })
  // Os desenhos do Pinta (galeria do Pinta da Faísca, 19/12/2026): a mesma tabela, `tool: pinta`.
  const pintaDrawingMarks = new DrizzleStudioGameMarksRepository(db, clock, 'pinta')
  const guardianPintaDrawings = new GuardianStudioGamesService({
    authority: guardianAuthority,
    creations: guardianCreationsReader,
    marks: pintaDrawingMarks,
    clock,
    tool: 'pinta',
  })
  // Os modelos do Molda e as ideias do Pensa (galerias da Faísca, 19/12/2026): a mesma tabela, com
  // `tool: molda` e `tool: pensa`. As ideias moram em `pensa_boards`, com leitor próprio.
  const moldaModelMarks = new DrizzleStudioGameMarksRepository(db, clock, 'molda')
  const guardianMoldaModels = new GuardianStudioGamesService({
    authority: guardianAuthority,
    creations: guardianCreationsReader,
    marks: moldaModelMarks,
    clock,
    tool: 'molda',
  })
  // A família lê o inventário e pede a troca. A música continua sob a autoria da criança.
  const sonoraSongMarks = new DrizzleStudioGameMarksRepository(db, clock, 'sonora')
  const guardianSonoraSongs = new GuardianStudioGamesService({
    authority: guardianAuthority,
    creations: guardianCreationsReader,
    marks: sonoraSongMarks,
    clock,
    tool: 'sonora',
  })
  const pensaIdeaMarks = new DrizzleStudioGameMarksRepository(db, clock, 'pensa')
  const pensaIdeasReader = new DrizzlePensaIdeasGuardianReader(db)
  const guardianPensaIdeas = new GuardianStudioGamesService({
    authority: guardianAuthority,
    creations: pensaIdeasReader,
    marks: pensaIdeaMarks,
    clock,
    tool: 'pensa',
  })
  const guardianPensaIdeaDownload = new GuardianPensaIdeasService({
    authority: guardianAuthority,
    ideas: pensaIdeasReader,
    clock,
  })
  // Trilhas por faixa (T6b e U2): as trilhas de quem está na sessão e as do filho no resumo dos pais.
  const learnerTracks = new LearnerTracksService({
    actors: createCurrentLearningActorHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    reader: new DrizzleLearnerTrackReader(db),
    journeyAccess: { entitlements, inventory: new DrizzleAccessRightsRepository(db) },
    bands: learnerBands.service,
  })
  // Trilhas por faixa (U4): as leituras da equipe sobre o XP e a liga por faixa.
  const adminBandScoreboardReader = new DrizzleAdminBandScoreboardReader(db)
  const guardianDashboard = new GetGuardianDashboardService({
    authority: guardianAuthority,
    reader: new DrizzleGuardianDashboardReader(db, clock),
    tracks: learnerTracks,
    clock,
    logger,
  })
  const guardianChildrenStats = new GetGuardianChildrenStatsService(guardianDashboard)
  // Mesa da família (15/12/2026): a faixa de cada criança para a moldura do Família.
  const guardianChildBands = new GetGuardianChildBandsService({
    authority: guardianAuthority,
    bands: {
      bandsOf: async (profileIds) => {
        const views = await learnerBands.service.ofProfiles(profileIds)
        return new Map([...views].map(([id, view]) => [id, view.band]))
      },
    },
    clock,
  })
  const guardianGames = new GetGuardianGamesService({
    authority: guardianAuthority,
    lifecycle: createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    reports: createHubSubjectReportHttpGateway({
      baseUrl: env.HUB_BASE_URL,
      hmacSecret: env.GATEWAY_HMAC_SECRET,
      clock,
    }),
    clock,
  })
  // Chaves dos pais por criança (frente Famílias e Escolas, lote 2).
  const consentimentoZappy = pilotoMural(process.env)
    ? env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? createConsentHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          clock,
        })
      : null
    : undefined
  const parentControls = new ParentControlsService(
    new DrizzleParentControlsRepository(db, clock),
    clock,
    guardianAuthority,
    // E6: a escola só desliga o Zappy; os pais nunca ligam além da regra da escola.
    schoolZappy,
    // Trilhas por faixa (G1): a faixa da criança pela IDADE para o padrão do ranking (07/12/2026).
    {
      ageBandOf: async (profileId) =>
        (await learnerBands.service.readings([profileId])).get(profileId.toLowerCase())?.ageBand ??
        null,
    },
    // Proteção do menor (07/12/2026): o Zappy nas ferramentas da criança, para a aba Limites.
    {
      zappyInTools: async (profileId) =>
        (await toolAccess.capabilitiesOf({ kind: 'kids', profileId })).includes('ai'),
    },
    // Multiplayer (5.5c): a sala reconfere a criança na hora quando as chaves mudam.
    (profileId) =>
      multiplayerNotice({ accountId: null, profileIds: [profileId], reason: 'parent_controls' }),
    consentimentoZappy,
  )
  liveParentControls = parentControls
  // Multiplayer (5.5c): matrícula revogada ou vencida (webhook, Admin): as salas da conta reconferem.
  onToolOwnershipInvalidated((accountIds) => {
    for (const accountId of accountIds)
      multiplayerNotice({ accountId, profileIds: [], reason: 'access_ended' })
  })
  // Tempo de uso da área da criança (Famílias e Escolas, lote 4).
  const usageTime = new UsageTimeService(
    new DrizzleUsageTimeRepository(db, clock),
    parentControls,
    clock,
  )
  // "Guardado na sua conta" (índice das criações do Estúdio Completo/Pinta; blob no R2 via BFF).
  // Nasce aqui porque o "envio em dia" das seções lê os rascunhos da fase.
  const creationsRepo = new DrizzleCreationsRepository(db)
  const awardGamification = new AwardGamificationService(gamificationRepo, clock, logger)
  const studioBindings = new DrizzleStudioLessonBindingRepository(db)
  const pythonCleanupFailed = () => logger.warn('studio.python_activity.cleanup_failed')
  const pythonNamespace =
    env.STUDIO_PYTHON_RUNTIME_URL &&
    env.STUDIO_PYTHON_RUNTIME_TOKEN &&
    studioRuntimePolicy &&
    studioAuthoringPolicy
      ? new PythonObjectiveNamespaceService({
          sourceAnalysis: new PythonObjectiveSourceAnalysisService({
            runtimeUrl: env.STUDIO_PYTHON_RUNTIME_URL,
            runtimeToken: env.STUDIO_PYTHON_RUNTIME_TOKEN,
            policy: studioRuntimePolicy,
            authoring: studioAuthoringPolicy,
            cleanupFailed: pythonCleanupFailed,
          }),
          runtimeUrl: env.STUDIO_PYTHON_RUNTIME_URL,
          runtimeToken: env.STUDIO_PYTHON_RUNTIME_TOKEN,
          cleanupFailed: pythonCleanupFailed,
        })
      : undefined
  const pythonProjectChecker = new PythonProjectCheckerService({
    runtimeUrl: env.STUDIO_PYTHON_RUNTIME_URL,
    runtimeToken: env.STUDIO_PYTHON_RUNTIME_TOKEN,
    policy: studioRuntimePolicy,
    namespace: pythonNamespace,
    cleanupFailed: pythonCleanupFailed,
  })
  const sectionProgression = new SectionProgressionService(
    learningRepository,
    progress,
    quizAttempts,
    studioSubmissions,
    clock,
    certificates,
    creationsRepo,
    async (courseId) => (await courses.findCourseById(courseId))?.modality ?? 'recorded',
    awardGamification,
    projectExecutor,
    async (courseId) => (await courses.findCourseById(courseId))?.audience ?? 'kids',
    { checker: pythonProjectChecker, bindings: studioBindings, live: liveWorkspace },
    new DrizzleLessonObjectiveReferenceReader(db),
  )
  // Etapa 2 da A1+A2: o portão e o assentamento das partes são nativos (sujeito atestado pelo
  // Auth); o SectionProgressionService antigo só calcula para os S2S ainda não trocados.
  const learnerSections = new LearnerSectionProgressionService({
    facts: new DrizzleLearningSectionFactsReader(db, clock),
    sections: new DrizzleLearningSectionProgressRepository(db, clock),
    actions: new DrizzleLearningPlatformActionRepository(db, clock),
    appearance: new DrizzleLearningAppearanceReader(db, clock),
    preferences: preferencesRepository,
    clock,
  })
  const sectionGate = new LessonSectionGate(learnerSections, sectionProgression, learningRepository)
  const learnerSubject = createLearnerSubjectFactory({
    internalToken: env.INTERNAL_API_TOKEN,
    learner,
    clock,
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

  const resolveAttachment = new GetAttachmentDownloadService(checkAccess, courses, progress)
  // Saúde do curso (melhoria do admin, Lote 11): quem baixou cada material e a leitura por aula.
  const courseHealth = new DrizzleCourseHealthRepository(db)
  const recordMaterialDownload = new RecordMaterialDownloadService(
    resolveAttachment,
    courses,
    learningRepository,
    sectionProgression,
    clock,
    courseHealth,
    logger,
  )
  const resolveEbook = new GetEbookDownloadService(checkAccess, courses, progress, sectionGate)
  liveRewardsImpl = new LiveRewardsService(awardGamification)
  const adultProfileRepository = new DrizzleAdultProfileRepository(db)
  const adultProfile = new AdultProfileService(
    adultProfileRepository,
    clock,
    avatarRepo,
    authGateway,
  )
  const getGamification = new GetGamificationService(
    gamificationRepo,
    clock,
    kidsRegistry,
    { forChild: (profileId) => parentControls.paraTelaKids(profileId) },
    accessCheck,
    // E6: `schoolControls` junto das chaves dos pais (o Kids fecha o Zappy pela regra da escola).
    schoolZappy,
  )
  const getAvatar = new GetAvatarService(avatarRepo, gamificationRepo)
  const getAvatarsByProfiles = new GetAvatarsByProfilesService(avatarRepo, gamificationRepo, clock)
  // Trilhas por faixa (G1): as faixas de quem vê o ranking e a liga (o adulto é Realizador): a
  // efetiva (a coorte) e a pela idade (o padrão quando os pais não escolheram, 07/12/2026).
  const rankingBands: RankingBandReader = {
    bandsOf: async (userId, audience) => {
      if (audience === 'adult') return { band: ADULT_AGE_BAND, ageBand: ADULT_AGE_BAND }
      // As fontes lentas não seguram o placar: passado o prazo, vale o retrato guardado.
      // AbortController + clearTimeout (o `AbortSignal.timeout` de fábrica pendura o `bun test`).
      const deadline = new AbortController()
      const timer = setTimeout(() => deadline.abort(), RANKING_BAND_TIMEOUT_MS)
      const reading = (
        await learnerBands.service
          .readings([userId], { signal: deadline.signal })
          .finally(() => clearTimeout(timer))
      ).get(userId.toLowerCase())
      // Sem retrato e com as fontes fora, a faixa é desconhecida por falha, não por falta de data
      // de nascimento: o placar fica em pausa (503), nunca "desligado pelos pais".
      if (!reading || (reading.view.band === null && reading.view.stale))
        throw new NativeOwnGamificationUnavailableError()
      return { band: reading.view.band, ageBand: reading.ageBand }
    },
  }
  const ranking = new ListRankingService(gamificationRepo, getAvatarsByProfiles, clock)
  const rankingSelfOnly = new DrizzleRankingSelfOnlyReader(db)
  const getRankingLeaderboard = new GetRankingLeaderboardService(
    gamificationRepo,
    ranking,
    clock,
    authGateway,
    new EncryptedRankingCursorCodec(env.GATEWAY_HMAC_SECRET),
    adultProfileRepository,
    accessCheck,
    parentControls,
    rankingBands,
    rankingSelfOnly,
  )
  const buyAvatarPart = new BuyAvatarPartService(
    avatarRepo,
    gamificationRepo,
    awardGamification,
    clock,
  )
  const equipAvatar = new EquipAvatarService(avatarRepo, clock)
  const setAvatarPhoto = new SetAvatarPhotoService(avatarRepo, clock, env.AVATAR_PHOTO_URL_PREFIXES)
  const moradaHouse = new MoradaHouseService(new DrizzleMoradaHouseRepository(db), roomRepo, clock)
  const getRoom = new GetRoomService(roomRepo, gamificationRepo, moradaHouse)
  const saveRoom = new SaveRoomService(roomRepo, clock, logger, moradaHouse)
  const buyRoomItem = new BuyRoomItemService(
    roomRepo,
    gamificationRepo,
    awardGamification,
    clock,
    moradaHouse,
  )
  const buyMoradaPiece = new BuyMoradaPieceService(
    gamificationRepo,
    awardGamification,
    clock,
    moradaHouse,
  )
  const getPublicProfile = new GetPublicProfileService(
    gamificationRepo,
    avatarRepo,
    roomRepo,
    hub,
    clock,
    kidsRegistry,
    adultProfileRepository,
    moradaHouse,
    authGateway,
    // Trilhas por faixa (G1): a criança fora do ranking não vê a posição dos outros. Qualquer
    // falha (a chave dos pais ou a faixa) só esconde a posição: nunca derruba o perfil público.
    async (viewerId) => {
      try {
        const [controls, bands] = await Promise.all([
          parentControls.forChild(viewerId),
          rankingBands.bandsOf(viewerId, 'kids'),
        ])
        return parentRankingShown(controls, bands.ageBand)
      } catch {
        return false
      }
    },
    // O adulto sem a escolha do ranking não mostra a posição aos outros (16/12/2026).
    rankingSelfOnly,
  )
  const getChallenge = new GetChallengeService(gamificationRepo, challengeConfigRepo, clock)
  const challengeAdmin = new ChallengeAdminService(challengeConfigRepo, clock)
  // A missão das oficinas ao vivo (`live_encounter`) entra só para quem tem vaga ativa.
  const getMissions = new GetMissionsService(
    gamificationRepo,
    accessCheck,
    clock,
    listMyCourses,
    liveLessonAccess,
    hub,
  )
  const claimMission = new ClaimMissionService(
    gamificationRepo,
    accessCheck,
    clock,
    liveLessonAccess,
    getMissions,
  )
  // Baú de fim de unidade: a criança clica na trilha e AÍ ganha o XP (antes ele caía
  // sozinho ao concluir a última aula do módulo).
  const claimUnitChest = new ClaimUnitChestService(
    checkAccess,
    courses,
    progress,
    awardGamification,
  )
  // Remix do Mural (marco de missão gated) — valida posse + playId no hub (anti-farm).
  const recordRemix = new RecordStudioRemixService(accessCheck, hub, awardGamification, adultTools)
  // XP diário de CRIAR no Estúdio (sem hub/playId — só posse + award do dia).
  const recordStudioActivity = new RecordStudioActivityDayService(
    accessCheck,
    awardGamification,
    adultTools,
  )
  const setVacation = new SetVacationService(gamificationRepo, clock)
  const currentRanking = createCurrentRanking({ db, clock, env })
  const getLeague = new GetLeagueService(
    gamificationRepo,
    clock,
    getAvatarsByProfiles,
    authGateway,
    adultProfileRepository,
    accessCheck,
    parentControls,
    rankingBands,
    rankingSelfOnly,
  )

  const getProgress = new GetCourseProgressService(checkAccess, courses, progress)

  const getCourseRating = new GetCourseRatingService(checkAccess, ratings)
  const saveCourseRating = new SaveCourseRatingService(
    checkAccess,
    ratings,
    awardGamification,
    clock,
  )

  const studioSubmissionsAdmin = new StudioSubmissionsAdminService(studioSubmissions, clock)
  const getCertificate = new GetCertificateService(
    checkAccess,
    courses,
    progress,
    certificates,
    sectionGate,
  )
  const issueCertificate = new IssueCertificateService(
    checkAccess,
    courses,
    progress,
    certificates,
    awardGamification,
    clock,
    learningRepository,
    sectionProgression,
    authGateway ?? undefined,
  )
  const validateCertificate = new ValidateCertificateService(certificates, courses)
  const revokeCertificate = new RevokeCertificateService(certificates, clock)

  // Pensa (planejador de jogos — plano + Cartões de Criação + progresso externo)
  const adultCreationsRepo = new DrizzleCreationsRepository(db, 'adult')
  const listCreations = new ListCreationsService(creationsRepo)
  // MP-11 (Passo 2): a continuidade do projeto do Estúdio (editar até T + 30 dias, abrir e
  // exportar até T + 90) lê as fontes do mesmo escopo do jogo hospedado. O serviço do jogo nasce
  // mais abaixo; a leitura só acontece por requisição, depois do boot.
  const studioContinuity = {
    intervalsOf: (audience: 'kids' | 'adult', subjectId: string, accountId: string, now: Date) =>
      hostedPlay.intervalsOf(audience, subjectId, accountId, now),
  }
  const reserveCreationUpload = new ReserveCreationUploadService(
    creationsRepo,
    accessCheck,
    clock,
    new LessonDraftAccessService(courses, checkAccess, progress, sectionProgression),
  ).withStudioContinuity(studioContinuity)
  const commitCreationUpload = new CommitCreationUploadService(creationsRepo, clock)
  const getCreationDownload = new GetCreationDownloadService(creationsRepo, {
    accessCheck,
    sources: studioContinuity,
    clock,
  })
  const deleteCreation = new DeleteCreationService(creationsRepo, clock)
  // One project aggregate: accepted definition, functional plan and team progress.
  const pensaRepo = new DrizzlePensaProjectRepository(db, clock)
  const pensaCommands = new DrizzlePensaProjectCommands(pensaRepo, {
    dailyLimit: env.AI_LIMIT_DAILY,
    monthlyLimit: env.AI_LIMIT_MONTHLY,
  })
  const pensaProjects = new PensaProjectService(pensaCommands)
  const pensaOperations = new DrizzlePensaOperationsRepository(pensaCommands, {
    dailyLimit: env.AI_LIMIT_DAILY,
    monthlyLimit: env.AI_LIMIT_MONTHLY,
  })
  const pensaCheckpoints = new DrizzlePensaCheckpointsRepository(pensaRepo)
  const pensaNarrations = new DrizzlePensaNarrationsRepository(pensaRepo)
  const pensaTeam = new PensaTeamService(
    new DrizzlePensaTeamRepository({
      projects: pensaCommands,
      authGateway,
      avatars: getAvatarsByProfiles,
      accessCheck,
      kidsRegistry,
      tools: toolAccess,
      studioUnlocks: getStudioUnlocks,
      creations: creationsRepo,
      creationDownload: getCreationDownload,
      adultProfiles: adultProfileRepository,
      adultCreations: adultCreationsRepo,
      adultCreationDownload: new GetCreationDownloadService(adultCreationsRepo),
    }),
  )
  // Virada, lote V8: em `canonical`, a compactação das lápides canônicas roda no lugar da V1.
  const compactCreationTombstones = new CompactCreationTombstonesService(
    creationsRepo,
    clock,
    new DrizzleCanonicalCreationTombstonesRepository(db),
    // Virada, lote V8: no mesmo cron, os órfãos da pré-cópia vão para a fila de retirada canônica.
    new DrizzleCanonicalPrecopyOrphansRepository(db),
  )

  // Motor de acesso (webhooks)
  // Decisão 5: estorno total do fluxo antigo; a concessão confere a marca antes e depois.
  const refundPayment = new RefundPaymentService({
    refunds: new DrizzlePaymentRefundRepository(db),
    graceDays: env.SUBSCRIPTION_GRACE_DAYS,
    clock,
    logger,
  })
  const grant = new GrantEntitlementService({
    catalog,
    entitlements,
    graceDays: env.SUBSCRIPTION_GRACE_DAYS,
    newId: () => randomUUID(),
    logger,
    refunds: refundPayment,
  })
  const revoke = new RevokeEntitlementService({ entitlements, clock, logger })

  // Publicação (melhoria do admin, Lote 8): a esteira também é a trava que os editores consultam.
  const editorial = new EditorialService(new DrizzleEditorialRepository(db), {
    clock,
    targets: new DrizzleEditorialTargetStatus(db),
  })
  // Autoria de conteúdo (painel)
  const stagingPublicationEnvironment = {
    id: process.env.RAILWAY_ENVIRONMENT_ID,
    name: process.env.RAILWAY_ENVIRONMENT_NAME,
  }
  const courseAdmin = new CourseAdminService(
    content,
    courses,
    editorial,
    stagingPublicationEnvironment,
  )
  const moduleAdmin = new ModuleAdminService(content, courses)
  const lessonAdmin = new LessonAdminService(content, courses, learning, editorial)

  // Gestão admin (painel)
  const listMembers = new ListMembersService(entitlements, clock)
  const getMemberDetail = new GetMemberDetailService(entitlements, courses, progress, positions)
  // Uso por ferramenta (ficha admin) — hub best-effort (noop sem HUB_BASE_URL → cartões null).
  const getMemberToolUsage = createSubjectToolUsage({ db, clock, env })
  // Lote FK: a faixa do retrato guardado no lugar do posto (sem perguntar às fontes).
  const bandSnapshots = new DrizzleLearnerBandSnapshotRepository(db)
  const profilesOverview = new GetProfilesOverviewService(
    gamificationRepo,
    studioSubmissions,
    clock,
    async (ids) =>
      new Map(
        (await bandSnapshots.find(ids)).map((snapshot) => [snapshot.profileId, snapshot.band]),
      ),
  )
  const getMemberActivity = new GetMemberActivityService(
    progress,
    positions,
    quizAttempts,
    studioSubmissions,
  )
  const analytics = new GetCourseAnalyticsService(new DrizzleAnalyticsRepository(db))
  const grantManual = new GrantManualEntitlementService({
    catalog,
    courses,
    entitlements,
    newId: () => randomUUID(),
    clock,
    logger,
  })
  // MP-47 (29/12/2026): o primeiro nome de quem convidou, com a concessão do presente.
  const inviteGiftInviterRepository = new DrizzleInviteGiftInviterRepository(db)
  const inviteGiftInviters = new InviteGiftInviterService({
    repository: inviteGiftInviterRepository,
    clock,
  })
  const manageEntitlement = new ManageEntitlementService(entitlements, clock)
  // Exclusão de usuário (painel): purga TODOS os dados do aluno em transação.
  const userDataPurgeRepository = new DrizzleUserDataPurgeRepository(db)
  // MP-55: as três exclusões também cercam e apagam a pessoa no Multiplayer (o mesmo endereço e o
  // mesmo token do aviso imediato). Sem a URL, o ambiente não tem Multiplayer e nada é chamado.
  const multiplayerPurge = createMultiplayerSubjectPurgeHttpGateway({
    url: env.MULTIPLAYER_REVOCATION_URL,
    token: env.MULTIPLAYER_REVOCATION_TOKEN,
  })
  const purgeUserData = new PurgeUserDataService(
    userDataPurgeRepository,
    clock,
    () => crypto.randomUUID(),
    multiplayerPurge,
  )
  // Virada, lote V3b: a conferência prévia da exclusão (só leitura), pelas funções da purga.
  const preflightUserDataPurge = new PreflightUserDataPurgeService(userDataPurgeRepository)
  const creationCleanup = new CreationCleanupService(
    new DrizzleCreationCleanupRepository(db, logger),
    clock,
  )

  // Readiness (`/readyz`, healthcheck do Railway): a réplica só é promovida
  // quando o banco responde — sem isto o redeploy promove uma réplica que ainda
  // não fala com o Postgres e o gateway vê 5xx.
  const readiness = async () => {
    const checks: Record<string, string> = { db: 'ok' }
    try {
      await connection.sql`select 1`
    } catch {
      checks.db = 'error'
    }
    return { ready: checks.db === 'ok', checks }
  }

  const studioDrafts = new DrizzleLessonDraftRepository(
    db,
    parsePublishedLessonBlock,
    studioAuthoringPolicy,
  )
  const authorizeAuthoringRuntime = new AuthorizeAuthoringRuntimeService(
    studioDrafts,
    studioRuntimePolicy,
  )
  const authorizeLiveRuntime = new AuthorizeLiveRuntimeService(
    liveWorkspace,
    studioRuntimePolicy,
    () => clock().getTime(),
  )
  // O inventário causal do Pinta, para todo perfil (23/11/2026, sem flag nem lista de perfis): as
  // rotas causais e a galeria da aula leem o MESMO repositório. As rotas internas continuam
  // exigindo o token do gateway e o consumidor `member-shell`.
  const pintaCausal = new DrizzlePintaCausalRepository(db, clock)
  const lessonSetRepository = new DrizzleLessonSetRepository(db)
  // P1-03: direitos positivos (módulo próprio; ver access-rights.composition.ts).
  const accessRights = createAccessRights({
    db,
    sql: connection.sql,
    env,
    clock,
    logger,
    parentControls,
    usage: usageTime,
  })
  const studyOrigin = createLearnerLegacyAccessOriginHttpGateway({
    baseUrl: env.AUTH_BASE_URL,
    internalToken: env.AUTH_INTERNAL_TOKEN,
    clock,
  })
  const recordedLearningAccess = new LearnerLegacyRecordedAccessService({
    positive: {
      decisions: accessRights.decisions,
      rights: accessRights.rights,
      inventory: accessRights.rights,
    },
    origin: studyOrigin,
    entitlements,
    courses,
    kidsRegistry,
    shadow: accessRights.shadow,
    clock,
  })
  const schoolLearningAuthority = createSchoolLearningScopeHttpGateway({
    baseUrl: env.AUTH_BASE_URL,
    internalToken: env.AUTH_INTERNAL_TOKEN,
    clock,
  })
  const schoolLearningRequest = (headers: Record<string, string | undefined>) =>
    createSchoolLearningExecutionRequest({
      headers,
      internalToken: env.INTERNAL_API_TOKEN,
      authority: schoolLearningAuthority,
      clock,
    })
  const learningExecution = createLearningExecution({
    parentActors: createCurrentLearningActorHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    bands: learnerBands.service,
    schoolSeats,
    // C2: the badge is admitted explicitly before its first lesson write (reads never admit).
    schoolAdmission: new SchoolLearningAdmissionService({
      seats: schoolSeats,
      store: new DrizzleSchoolLearningAdmissionRepository(db, clock),
    }),
    // C2 review: the teacher's assignment (schools service, through the gateway) lifts only the
    // sequence lock of a badge lesson. Without the gateway configured, the lock stays.
    ...(env.GATEWAY_URL && env.MEMBERS_HMAC_SECRET
      ? {
          schoolAssignments: createSchoolLessonAssignmentHttpGateway({
            gatewayUrl: env.GATEWAY_URL,
            hmacSecret: env.MEMBERS_HMAC_SECRET,
          }),
        }
      : {}),
    regular: createOwnRegularSessionHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    lifecycle: createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    db,
    clock,
    courses,
    legacyAccess: checkAccess,
    recorded: recordedLearningAccess,
    decisions: accessRights.decisions,
    sections: learnerSections,
    content: learningRepository,
    projectEvaluator: sectionProgression,
    preview: createStaffLearningPreviewHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    runtimePolicy: studioRuntimePolicy,
  })
  const pintaLessonSource = new PintaLessonSourceService({
    storageBaseURL: env.STUDIO_GALLERY_STORAGE_BASE_URL,
    allowLoopbackHttp: env.NODE_ENV !== 'production',
  })
  const learningDeliveries = createLearningGalleryExecution({
    db,
    clock,
    courses,
    execution: learningExecution,
    sections: learnerSections,
    learner,
    regular: createOwnRegularSessionHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    studioSource: new StudioGallerySourceService({
      storageBaseURL: env.STUDIO_GALLERY_STORAGE_BASE_URL,
      allowLoopbackHttp: env.NODE_ENV !== 'production',
    }),
    pintaSource: pintaLessonSource,
  })
  // C1 (Sistema Zero Escola): os rascunhos da aula da sessão do crachá pelo escritor canônico.
  const schoolLessonDrafts = createSchoolLessonCreations({
    db,
    clock,
    school: schoolLearningAuthority,
    seats: schoolSeats,
    courses,
    lessons: learningExecution,
    sections: learnerSections,
  })
  // C3b (Sistema Zero Escola): os rascunhos da aula em casa do perfil assumido da escola, pelo
  // mesmo escritor canônico do tablet. Só a origem institucional já admitida; os outros seguem no V1.
  const schoolOriginLessonDrafts = createSchoolOriginLessonCreations({
    db,
    clock,
    actors: createCurrentLearningActorHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    courses,
    lessons: learningExecution,
    sections: learnerSections,
  })
  // Virada, lote V5: os rascunhos da aula no armazenamento canônico para todo sujeito de uma
  // sessão de conta. O perfil da escola segue a regra do C3b; a família e o adulto só com a fonte
  // em `canonical` (escuros antes da V7).
  const canonicalLessonDrafts = createCanonicalLessonCreations({
    db,
    clock,
    actors: createCurrentLearningActorHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    courses,
    lessons: learningExecution,
    sections: learnerSections,
  })
  // Virada, lote V5: as ferramentas livres e o grafo causal do Pinta no armazenamento canônico,
  // escuros antes da V7 (as rotas recusam fora de `canonical`).
  const nativeFreeCreations = createNativeFreeCreations({
    db,
    clock,
    shadow: accessRights.shadow,
    env,
  }).httpDeps
  const learningDeliveryActors = new ResolveLearningDeliveryActorService({
    learner,
    regular: createOwnRegularSessionHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    clock,
  })
  const courseExecution = createLearningCourseExecution({
    familyCourseAccess,
    schoolSeats,
    db,
    clock,
    courses,
    legacyAccess: checkAccess,
    decisions: accessRights.decisions,
    rights: accessRights.rights,
    recorded: recordedLearningAccess,
    entitlements,
    kidsRegistry,
    learner,
    sections: learnerSections,
    preview: createStaffLearningPreviewHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    regular: createOwnRegularSessionHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
    certificateIdentity: createLearnerCertificateIdentityHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
      clock,
    }),
  })
  const currentOwnedLesson = createCurrentOwnedLesson({
    db,
    env,
    clock,
    courses,
    lessons: learningExecution,
    sections: learnerSections,
  })
  // Trilhas por faixa (T5/T6): faixas, áreas, marcações e trilhas.
  const bandAuthoringRepository = new DrizzleBandAuthoringRepository(db)
  // P1-09: bolsas próprias (módulo próprio; ver scholarships.composition.ts).
  const scholarships = createScholarships({
    db,
    sql: connection.sql,
    env,
    clock,
    logger,
    auth: authGateway,
    messaging:
      env.GATEWAY_URL && env.MEMBERS_HMAC_SECRET
        ? createGatewayMessagingClient({
            gatewayUrl: env.GATEWAY_URL,
            consumerId: 'members',
            hmacSecret: env.MEMBERS_HMAC_SECRET,
          })
        : null,
  })
  // P1-02 (A1+A2 etapa 1): classificação dos fatos de aula antigos, só administração.
  const learningHistory = createLearningHistory({ db, env, clock, logger })
  // Virada das criações, lote V7b-admin: a página do Admin (só staging e banco local).
  const creationCutAdmin = createCreationCutAdmin({
    db,
    env,
    clock,
    railwayEnvironment: process.env.RAILWAY_ENVIRONMENT_NAME,
  })
  const adminLearningHistory = createAdminLearningHistory({ db, env, clock })
  const hubAccessCheck = createHubAccessCheck({ env, clock, db })
  const canonicalCreationRetirement = createCanonicalCreationRetirement({ env, clock, db })
  const activityDemoPrivate = new DrizzleActivityDemoPrivateRepository(db, clock)
  const activityAttemptObjects = new DrizzleActivityAttemptObjectsRepository(db, clock)
  const hubModerationDelivery = createHubModerationDeliveryService(env, db)
  const conversationHistory = createConversationHistory({ db, env, clock })
  const conversations = createConversations({
    db,
    env,
    clock,
    learnerSubject,
    courses,
  })
  // P1-10: bibliotecas de atividades (autoria no Admin, diretório da venda, leitura infantil).
  const activityLibrary = createActivityLibrary({
    db,
    env,
    clock,
    publicationEnvironment: stagingPublicationEnvironment,
    access: accessRights.learner,
  })
  // P1-14: ajuda, recados e roteamento (módulo próprio; ver support-routing.composition.ts).
  const supportRouting = createSupportRouting({
    db,
    sql: connection.sql,
    env,
    clock,
    logger,
    lessons: {
      helpOrigin: (actor, subject, lessonId, sectionId) =>
        learningExecution.helpOrigin({ actor, storage: subject.storage }, lessonId, sectionId),
    },
    // Ajuda de oficina ao vivo: vaga e acesso atuais, para a equipe do encontro (Etapa 4).
    workshops: liveService,
    // E-7: a educadora da escola lê e responde a ajuda das oficinas dela no app Escola.
    schoolWorkshops: liveService,
    activities: activityLibrary.learner,
    guardianAuthority,
    learnerSubject,
  })
  // P1-11: player de atividades, dupla e Jornada (módulo próprio; ver activity-player.composition.ts).
  const activityPlayer = createActivityPlayer({
    studyOrigin,
    db,
    env,
    clock,
    logger,
    access: accessRights.learner,
    continuity: accessRights.continuity,
    coverage: accessRights.guardianCoverage,
    reader: activityLibrary.learner,
    evaluator: sectionProgression,
    courses,
    structures: learningRepository,
    journeyAuthority: new LearningJourneyCourseAuthority(courseExecution.authorization),
    guardianAuthority,
    learnerSubject,
    adultNames: authGateway,
  })
  // P1-02: fontes da família para a criação de perfil, só com a gestão familiar atestada (D2).
  const familyAccessAuthority =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? createFamilyAuthorityHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          clock,
        })
      : undefined
  const familyProfileSources = new FamilyProfileSourcesService(
    familyAccessAuthority,
    new DrizzleFamilyProfileSourcesReader(db),
    clock,
  )
  const familyProfileAllocations = new FamilyProfileAllocationsService({
    family: familyAccessAuthority,
    guardian: guardianAuthority,
    repository: new DrizzleFamilyProfileAllocationsRepository(db),
    clock,
  })
  // P1-02/A6: par Members da remoção adulta V2. Sem Auth configurado a rota não existe.
  const adultRemovalPeer =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? new AdultRemovalPeerService(
          createAdultRemovalPurposeHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
            clock,
          }),
          new DrizzleAdultRemovalPeerRepository(db, clock),
          clock,
          multiplayerPurge,
        )
      : undefined
  // Exclusão definitiva do perfil da criança (lote 3): o par Members. Sem Auth, a rota não existe.
  const learnerRemovalPeer =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? new LearnerRemovalPeerService(
          createLearnerRemovalPurposeHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
          }),
          new DrizzleLearnerRemovalPeerRepository(db, clock),
          clock,
          multiplayerPurge,
        )
      : undefined
  // Lote M do Sistema Zero Escola: o par Members da junção do perfil da escola no da família. Sem
  // o Auth, a rota não existe; sem o R2 das criações, a prévia com criações a copiar recusa. O
  // mesmo repositório é a cerca do perfil juntado (a borda recusa as gravações dele).
  const profileMerges = new DrizzleProfileMergeRepository(db, clock)
  const profileMergePeer =
    env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? new ProfileMergePeerService({
          repository: profileMerges,
          purpose: createProfileMergePurposeHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
          }),
          objects:
            env.R2_ACCOUNT_ID &&
            env.R2_ACCESS_KEY_ID &&
            env.R2_SECRET_ACCESS_KEY &&
            env.R2_UGC_BUCKET
              ? new R2ProfileMergeObjectCopier({
                  accountId: env.R2_ACCOUNT_ID,
                  accessKeyId: env.R2_ACCESS_KEY_ID,
                  secretAccessKey: env.R2_SECRET_ACCESS_KEY,
                  creationsBucket: env.R2_UGC_BUCKET,
                })
              : null,
          clock,
        })
      : undefined
  // E6 e A2: as referências da BNCC de cada aula (o Admin grava; o Admin e a escola leem).
  const curriculumRefs = new LessonCurriculumRefsService({
    repository: new DrizzleLessonCurriculumRefsRepository(db),
    clock,
  })
  // A3: o que quem dá aula lê no app Escola (as trilhas da faixa, o cartão da aula, a Biblioteca
  // Escolar e a formação); U3: também as marcações do curso de cada aula, no relatório.
  const schoolTeaching = new SchoolTeachingService({
    tracks: new DrizzleLearnerTrackReader(db),
    bands: new BandAuthoringService(bandAuthoringRepository),
    courses,
    content: learningRepository,
    refs: curriculumRefs,
    reader: new DrizzleSchoolTeachingReader(db),
    // Revisão do C3: a régua do perfil da família segue o modo da fonte global das criações.
    creationSource: new DrizzleCreationSourceModeReader(db),
  })
  // Os quadros do Pensa: as rotas do Pensa e o apagar de vez das ideias tiradas há mais de 30 dias
  // (as marcas das ideias, 19/12/2026) usam o mesmo serviço.
  const pensaBoardsService = new PensaBoardService({
    access: new FreeToolAccessService({
      actors: createCurrentLearningActorHttpGateway({
        includeTeamAccess: true,
        baseUrl: env.AUTH_BASE_URL,
        internalToken: env.AUTH_INTERNAL_TOKEN,
        clock,
      }),
      reader: new DrizzleFreeToolAccessReader(db, clock, familyCommerceAuthority({ env, clock })),
      subjects: new DrizzleFreeToolAccessReader(db, clock),
      shadow: accessRights.shadow,
      clock,
    }),
    store: new DrizzlePensaBoardRepository(db, clock),
  })
  // MP-26/27: a regra comum dos jogos hospedados do Mural (T + 12 meses) e o autor da publicação
  // para a sala. A regra só decide na staging com `MULTIPLAYER_HOSTED_PLAY_RULE=enforced`
  // (`hostedPlayRuleMode`); sem a chave e nos outros ambientes, é observada.
  const accessRightsRows = new DrizzleAccessRightsRepository(db)
  // MP-11 (Passo 2): o pacote da Família do adulto entra no T do jogo dele (as famílias pela prova
  // do Auth; sem o Auth, o adulto não tem pacote a somar, como no editor).
  const hostedPlayFamilyAuthority = familyCommerceAuthority({ env, clock })
  const hostedPlay = new HostedPlayService({
    hub,
    kidsRegistry,
    entitlements,
    profileEvidence: (profileId) => accessRightsRows.profileEvidence(profileId),
    ...(hostedPlayFamilyAuthority
      ? {
          adultFamilyPackage: {
            async familiesOf(accountId: string) {
              const scope = await hostedPlayFamilyAuthority.adultCommunityScope(accountId)
              if (scope.accountId !== accountId) throw new Error('Prova da família de outra conta.')
              return scope.familyIds
            },
            intervals: (familyIds: readonly string[]) => familyPackageIntervalsOn(db, familyIds),
          },
        }
      : {}),
    clock,
    rule: hostedPlayRuleMode(process.env),
  })
  const noticeQueue = reminderQueue(db)
  const noticeSecret = env.MEMBERS_HMAC_SECRET ?? env.GATEWAY_HMAC_SECRET
  const sendNotices =
    authGateway &&
    env.GATEWAY_URL &&
    env.MEMBERS_HMAC_SECRET &&
    env.COMMUNITY_URL &&
    (env.PLAN_REMINDER_TEST_EMAIL || env.COURSE_PUBLICATION_ENVIRONMENT === 'production')
      ? planReminders(
          noticeQueue,
          authGateway,
          createGatewayMessagingClient({
            gatewayUrl: env.GATEWAY_URL,
            consumerId: 'members',
            hmacSecret: env.MEMBERS_HMAC_SECRET,
          }),
          checkAccess,
          clock,
          {
            root: env.COMMUNITY_URL,
            secret: noticeSecret,
            production:
              env.COURSE_PUBLICATION_ENVIRONMENT === 'production' && env.NODE_ENV === 'production',
            test: env.PLAN_REMINDER_TEST_EMAIL,
          },
        )
      : null
  let noticeTimer: ReturnType<typeof setInterval> | undefined
  let notifying: Promise<void> | undefined
  function runPlanCycle() {
    if (!sendNotices || notifying) return
    const send = sendNotices
    notifying = withSessionAdvisoryLock(connection.sql, '30792292938119391', async () => {
      const failed = await send()
      if (failed) logger.warn('plan.reminder.retry', { failed })
    })
      .then(() => {})
      .catch(() => {
        logger.warn('plan.reminder.unavailable')
      })
      .finally(() => {
        notifying = undefined
      })
  }
  const server = createServer({
    async stopPlanReminder(token: string) {
      const grant = checkStop(token, noticeSecret, clock())
      if (grant) await noticeQueue.unsubscribe(grant)
      return !!grant
    },
    ...accessRightsHttpDeps(accessRights, env),
    multiplayerHosting: {
      service: new MultiplayerHostingService({
        freeStudio: freeStudioAccess,
        parentControls,
        usage: usageTime,
        clock: () => new Date(),
        resolveEdgeActor: resolveStudioFreeActor,
        // 5.4: a sessão do convidado gratuito também é provada no Auth.
        sessions: { ...multiplayerProof.sessions, guest: multiplayerProof.guestSession },
        standing: multiplayerProof.standing,
        ...(stagingPreview ? { activeTeam: stagingPreview.activeTeam } : {}),
      }),
      token: env.MEMBERS_MULTIPLAYER_HOSTING_TOKEN,
      // 5.3b: o apelido público e a guarda de quem é de outra família, pelo mesmo token.
      people: new MultiplayerPlayPeopleService({
        publicNicknames: multiplayerProof.publicNicknames,
        standing: multiplayerProof.standing,
      }),
      publicationAuthor: hostedPlay,
      // MP-47/48: o direito de abrir salas resolvido, pelo mesmo token.
      rights: new HostingRightsService({
        hostedPlay,
        kidsRegistry,
        inviters: inviteGiftInviterRepository,
        clock,
      }),
    },
    hostedPlay,
    ...(adultRemovalPeer
      ? { adultRemovalPeer: { service: adultRemovalPeer, internalToken: env.INTERNAL_API_TOKEN } }
      : {}),
    ...(learnerRemovalPeer
      ? {
          learnerRemovalPeer: {
            service: learnerRemovalPeer,
            internalToken: env.INTERNAL_API_TOKEN,
          },
        }
      : {}),
    ...(profileMergePeer
      ? { profileMergePeer: { service: profileMergePeer, internalToken: env.INTERNAL_API_TOKEN } }
      : {}),
    familyProfileSources: {
      service: familyProfileSources,
      allocations: familyProfileAllocations,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    parentReportAcceptance: {
      service: parentReportAcceptanceSource,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    guardianProgress: {
      service: guardianProgress,
      dashboard: guardianDashboard,
      games: guardianGames,
      lessonNotes: guardianLessonNotes,
      creations: guardianCreations,
      studioGames: guardianStudioGames,
      pintaDrawings: guardianPintaDrawings,
      moldaModels: guardianMoldaModels,
      sonoraSongs: guardianSonoraSongs,
      pensaIdeas: guardianPensaIdeas,
      pensaIdeaDownload: guardianPensaIdeaDownload,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    muralPedidos: {
      service: new PedidosMuralService({ pedidos: pedidosMural, clock }),
      responsavel: new PedidosMuralDoResponsavelService({
        hub,
        authority: guardianAuthority,
        pedidos: pedidosMural,
        clock,
        ...(authGateway ? { identidades: authGateway } : {}),
      }),
      internalToken: env.INTERNAL_API_TOKEN,
    },
    creationExports: {
      service: new CreationExportsService({ exportacoes: creationExports }),
      learner,
      clock,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    creationDrops: {
      service: new CreationDropsService({ drops: guardianCreationDrops }),
      studioGameMarks: new StudioGameMarksService({ marks: studioGameMarks }),
      pintaDrawingMarks: new StudioGameMarksService({ marks: pintaDrawingMarks }),
      moldaModelMarks: new StudioGameMarksService({ marks: moldaModelMarks }),
      sonoraSongMarks: new StudioGameMarksService({ marks: sonoraSongMarks }),
      pensaIdeaMarks: new PensaIdeaMarksService({
        marks: pensaIdeaMarks,
        boards: pensaBoardsService,
        clock,
      }),
      learner,
      clock,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    ...commerceFulfillmentHttpDeps({ db, clock, env, live: liveService }),
    ...scholarships.httpDeps,
    ...supportRouting.httpDeps,
    creationIdeas: {
      store: new CreationIdeasRepository(db),
      internalToken: env.INTERNAL_API_TOKEN,
    },
    editorial: {
      editorial,
      scope: new TeachingScope(new DrizzleTeachingCourses(db)),
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: env.REQUIRE_ADMIN,
    },
    // Trilhas por faixa (U4): o placar da faixa e a ficha da criança, para a equipe (só leitura).
    adminGamificationBands: {
      scoreboard: new AdminBandScoreboardService({ reader: adminBandScoreboardReader, clock }),
      scorecard: new AdminLearnerScorecardService({
        directory: adminBandScoreboardReader,
        gamification: gamificationRepo,
        parentControls,
        bands: learnerBands.service,
        tracks: learnerTracks,
        clock,
        logger,
      }),
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: env.REQUIRE_ADMIN,
    },
    // Trilhas por faixa (T5): faixas, áreas e marcações dos cursos.
    bandAuthoring: {
      bands: new BandAuthoringService(bandAuthoringRepository),
      tracks: new BandTrackService({
        tracks: new DrizzleBandTrackRepository(db),
        areas: bandAuthoringRepository,
        clock,
      }),
      tools: toolAccess,
      learnerTracks,
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: env.REQUIRE_ADMIN,
    },
    lessonQuestions: {
      health: new CourseHealthService(courseHealth, clock),
      pedagogy: new PedagogicalIndicatorsService(
        new DrizzlePedagogicalIndicatorsRepository(db),
        clock,
      ),
      indicators: new LearningIndicatorsService(new DrizzleLearningIndicatorsRepository(db), clock),
      questions: new LessonQuestionService(
        new DrizzleLessonQuestionRepository(db, clock),
        editorial,
        { clock, logger },
      ),
      scope: new TeachingScope(new DrizzleTeachingCourses(db)),
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: env.REQUIRE_ADMIN,
    },
    ...learningHistory.httpDeps,
    ...creationCutAdmin.httpDeps,
    ...adminLearningHistory.httpDeps,
    ...hubAccessCheck.httpDeps,
    ...canonicalCreationRetirement.httpDeps,
    activityDemoPrivate: { repository: activityDemoPrivate, internalToken: env.INTERNAL_API_TOKEN },
    activityAttemptObjects: {
      repository: activityAttemptObjects,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    hubModerationDelivery: {
      service: hubModerationDelivery,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    ...conversationHistory.httpDeps,
    ...conversations.httpDeps,
    ...activityLibrary.httpDeps,
    ...activityPlayer.httpDeps,
    coursePromotion:
      sourcePeer && env.COURSE_PUBLICATION_PEER_TOKEN
        ? {
            service: new CoursePromotionService(publicationRepository),
            token: env.COURSE_PUBLICATION_PEER_TOKEN,
            enabled: Boolean(promotionProcessor),
          }
        : undefined,
    coursePromotionSource:
      productionPeer && env.COURSE_PUBLICATION_SOURCE_TOKEN
        ? {
            service: new CoursePromotionSourceService(publicationRepository, productionPeer),
            token: env.COURSE_PUBLICATION_SOURCE_TOKEN,
          }
        : undefined,
    coursePublication: {
      service: publicationService,
      requireAdminEnabled: env.REQUIRE_ADMIN,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    arquipelagoCoins: {
      repository: new ArquipelagoCoinsRepository(db),
      inventory: new ArquipelagoInventoryRepository(db),
      avatar: new ArquipelagoAvatarRepository(db),
      token: env.ARQUIPELAGO_COINS_TOKEN,
    },
    arquipelagoInternal: {
      leituras: new ArquipelagoReadsService({
        courses,
      }),
      objetivos: new ArquipelagoObjectivesService({ verificador: sectionProgression }),
      aulas: new ArquipelagoCourseActivityService(new ArquipelagoCourseActivityRepository(db)),
      saldo: gamificationRepo,
      compras: new ArquipelagoCoinsRepository(db),
      quartos: new ArquipelagoRoomService(roomRepo, moradaHouse),
      ambiente: studioRuntimePolicy
        ? new ArquipelagoRuntimeService(studioRuntimePolicy)
        : undefined,
      direito: accessRights.arquipelago,
      token: env.ARQUIPELAGO_MEMBERS_TOKEN,
    },
    liveMaterials,
    livePublication,
    liveBenefits,
    liveWorkspace,
    publicRuntime: new AuthorizePublicRuntimeService(studioRuntimePolicy),
    multiplayerRoomRuntime: new AuthorizeMultiplayerRoomRuntimeService(studioRuntimePolicy),
    pythonAnalysis: new AuthorizePythonAnalysisService({
      authoring: authorizeAuthoringRuntime,
      free: authorizeFreeRuntime,
      live: authorizeLiveRuntime,
    }),
    livePublicationRuntime: new AuthorizeLivePublicationRuntimeService(
      liveWorkspace,
      studioRuntimePolicy,
      () => clock().getTime(),
    ),
    liveRuntime: authorizeLiveRuntime,
    liveMedia,
    liveRecording,
    learning: {
      schoolLearningRequest,
      execution: learningExecution,
      ...learningDeliveries,
      preferences,
      learner,
      learnerSubject,
      clock,
      learning,
      imports: new LearningImportService(studioDrafts, courses),
      drafts: studioDrafts,
      pintaModels: new PintaLessonModelAuthoringService(
        studioDrafts,
        new PintaLessonModelSourceService({
          storageBaseURL: env.STUDIO_LESSON_MODEL_STORAGE_BASE_URL,
          allowLoopbackHttp: env.NODE_ENV !== 'production',
        }),
      ),
      authorizeStudioRuntime: authorizeAuthoringRuntime,
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: env.REQUIRE_ADMIN,
      notes: new LessonLearnerNotesService({
        lessons: learningExecution,
        content: learningRepository,
        notes: lessonLearnerNotes,
        drawings: lessonLearnerDrawings,
        clock,
      }),
      investigations: new LessonInvestigationsService({
        lessons: learningExecution,
        content: learningRepository,
        investigations: lessonInvestigations,
        clock,
      }),
    },
    env,
    logger,
    accountDeletionFence: userDataPurgeRepository,
    mergedProfileFence: profileMerges,
    readiness,
    members: {
      // Virada, lote V6: a leitura de acesso das páginas de ferramenta diz a fonte fora do `legacy`.
      creationSource: new DrizzleCreationSourceGateReader(db),
      // Jornada única (J7): a cópia `-adulto` leva ao canônico depois da conversão do histórico.
      journeyCopies: new DrizzleCourseEquivalenceRepository(db),
      schoolLearningRequest,
      learnerSubject,
      // Posições vêm da coorte factual atual; dados próprios conservam a autoridade independente.
      ownGamification: createNativeOwnGamification({
        db,
        clock,
        env,
        courses: courseExecution.authorization,
        community: hub,
        shadow: accessRights.shadow,
        bands: learnerBands.service,
        tools: toolAccess,
        ranking: currentRanking,
        // Marco B (B5): o baú de cada unidade confere a trilha como a criança vê.
        tracks: learnerTracks,
      }),
      execution: learningExecution,
      familyTrial: createFamilyTrial(
        db,
        familyCommerceAuthority({ env, clock }),
        createOwnRegularSessionHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          clock,
        }),
        clock,
      ),
      courseExecution,
      // "Ler a transcrição" (Mesa da família, lote 4): a legenda do vídeo, sob demanda.
      lessonTranscripts: new LessonTranscriptsService({
        execution: learningExecution,
        captions: new HttpLessonCaptionsReader(),
      }),
      accessShadow: accessRights.shadow,
      adultTools,
      listMyCourses,
      listCatalog,
      accessCheck,
      getMyCourse,
      resolveAttachment,
      recordMaterialDownload,
      resolveEbook,
      getProgress,
      teacherThreads,
      getCertificate,
      issueCertificate,
      getCourseRating,
      saveCourseRating,
      getGamification,
      getChallenge,
      getStudioUnlocks,
      authorizeFreeRuntime,
      studioStudentTests,
      getMissions,
      claimMission,
      claimUnitChest,
      recordRemix,
      recordStudioActivity,
      setVacation,
      currentRanking,
      getLeague,
      getRankingLeaderboard,
      guardianChildrenStats,
      guardianChildBands,
      parentReportPrefs,
      parentControls,
      usageTime,
      persona: createNativeOwnPersona({ db, clock, env }),
      getAvatar,
      buyAvatarPart,
      equipAvatar,
      setAvatarPhoto,
      getAvatarsByProfiles,
      publicPortfolio: {
        read: (profileId, cursor) =>
          hub.publicPortfolio?.(profileId, cursor) ?? Promise.resolve(null),
      },
      kidsPeerAccess: new KidsPeerAccessService({
        actors: createCurrentLearningActorHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          clock,
        }),
        ages: createProfileAgeBandsHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          timeoutMs: 1200,
        }),
        identities: createAuthHttpGateway({
          baseUrl: env.AUTH_BASE_URL ?? '',
          internalToken: env.AUTH_INTERNAL_TOKEN,
          timeoutMs: 1200,
        }),
      }),
      getPublicProfile,
      getRoom,
      saveRoom,
      moradaHouse,
      buyMoradaPiece,
      buyRoomItem,
      profileAllowance,
      consumeAiUsage,
      studioAiAccount,
      studioAiUsage,
      studioBuilder,
      aiCredits,
      zappy,
      zappyKnowledge,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    pensa: {
      boards: pensaBoardsService,
      adultTools,
      store: pensaRepo,
      projects: pensaProjects,
      team: pensaTeam,
      operations: pensaOperations,
      checkpoints: pensaCheckpoints,
      narrations: pensaNarrations,
      rewards: new DrizzlePensaRewardsRepository(
        db,
        (tx) =>
          new AwardGamificationService(
            { award: (input) => gamificationRepo.awardInTransaction(tx, input) },
            clock,
            logger,
          ),
      ),
      accessCheck,
      tools: toolAccess,
      credits: aiCredits,
      parentControls,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    adultProfiles: { service: adultProfile, internalToken: env.INTERNAL_API_TOKEN },
    kidsProfileAdmission: {
      service: kidsProfileAdmission,
      admissionToken: env.MEMBERS_PROFILE_ADMISSION_TOKEN,
      schoolProvisionalWork: new DrizzleSchoolProvisionalWorkReader(db),
    },
    profileCapacity: {
      service: profileCapacity,
      admissionToken: env.MEMBERS_PROFILE_ADMISSION_TOKEN,
    },
    adultCreatorState: {
      tools: toolAccess,
      profiles: adultProfile,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    cenarios: {
      cenarios: cenariosService,
      publicacoes: publicacoesDeCenarios,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    currentOwnedLesson,
    creations: {
      pintaLessonSeal: {
        kids: new PintaLessonDraftService(
          creationsRepo,
          new LessonDraftAccessService(courses, checkAccess, progress, sectionProgression),
          new CommitCreationUploadService(creationsRepo, clock),
        ),
        adult: new PintaLessonDraftService(
          adultCreationsRepo,
          new LessonDraftAccessService(courses, checkAccess, progress, sectionProgression),
          new CommitCreationUploadService(adultCreationsRepo, clock),
        ),
      },
      studioSeal: {
        repository: { kids: creationsRepo, adult: adultCreationsRepo },
        clock,
        authoring: freeStudioAccess,
      },
      palette: {
        repository: { kids: creationsRepo, adult: adultCreationsRepo },
        clock,
      },
      causal: pintaCausal,
      adult: {
        list: new ListCreationsService(adultCreationsRepo),
        reserveUpload: new ReserveCreationUploadService(
          adultCreationsRepo,
          accessCheck,
          clock,
          new LessonDraftAccessService(courses, checkAccess, progress, sectionProgression),
          adultTools,
        ).withStudioContinuity(studioContinuity),
        commitUpload: new CommitCreationUploadService(adultCreationsRepo, clock),
        getDownload: new GetCreationDownloadService(adultCreationsRepo, {
          accessCheck,
          sources: studioContinuity,
          clock,
        }),
        remove: new DeleteCreationService(adultCreationsRepo, clock),
      },
      list: listCreations,
      reserveUpload: reserveCreationUpload,
      commitUpload: commitCreationUpload,
      getDownload: getCreationDownload,
      remove: deleteCreation,
      compactTombstones: compactCreationTombstones,
      internalToken: env.INTERNAL_API_TOKEN,
      // Virada, lote V6: a lista e a baixa V1 dizem a fonte fora do `legacy`.
      source: new DrizzleCreationSourceGateReader(db),
    },
    webhooks: {
      showcasePublication: new ApplyShowcasePublicationService({
        lifecycle: createLearningEventDeliveryLifecycleHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          clock,
        }),
        repository: new DrizzleShowcasePublicationRepository(db),
        clock,
      }),
      grant,
      grantManual,
      inviteGiftInviters,
      revoke,
      refund: refundPayment,
      processed,
      hub,
      award: awardGamification,
      teacherThreads,
      webhookSecret: env.GATEWAY_HMAC_SECRET,
      toleranceSeconds: env.HMAC_TOLERANCE_SECONDS,
      now: clock,
      logger,
    },
    admin: {
      requireAdminEnabled: env.REQUIRE_ADMIN,
      internalToken: env.INTERNAL_API_TOKEN,
      listMembers,
      getMemberDetail,
      getMemberToolUsage,
      profilesOverview,
      getMemberActivity,
      courseStarts: new DrizzleCourseStartsRepository(db),
      skillsCoverage: new DrizzleSkillsCoverageRepository(db),
      getGamification,
      ranking,
      analytics,
      aiUsageStats,
      pensaFunnel,
      grantManual,
      manageEntitlement,
      teacherThreads,
      challengeAdmin,
      revokeCertificate,
      purgeUserData,
      preflightUserDataPurge,
      creationCleanup,
      hub,
    },
    // Conjuntos de aulas e evidências de vários perfis (Famílias e Escolas, lote 18).
    lessonSets: {
      requireAdminEnabled: env.REQUIRE_ADMIN,
      internalToken: env.INTERNAL_API_TOKEN,
      admin: new LessonSetAdminService(lessonSetRepository, clock, () => randomUUID()),
      catalog: new LessonSetCatalogService(lessonSetRepository),
      evidence: new LessonEvidenceService(new DrizzleLessonEvidenceRepository(db), clock, logger),
    },
    // Sistema Zero Escola, lote E6: as vagas e as licenças que o serviço das escolas grava, e a aula
    // da Jornada no tablet da escola (sessão do crachá, pela vaga da escola da sessão).
    classRanking: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: new ClassRankingService({
        xp: gamificationRepo,
        visibility: new DrizzleClassRankingReader(db),
        clock,
      }),
    },
    schoolAccess: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: new SchoolAccessService({ repository: schoolAccessRepository, clock, logger }),
    },
    // C1 (Sistema Zero Escola): os rascunhos da aula da sessão do crachá pelo escritor canônico,
    // só pelo transporte privado do BFF (HMAC do member-shell), com a admissão antes da reserva.
    schoolLessonCreations: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: schoolLessonDrafts,
    },
    // C2b: a entrega do desenho do Pinta da sessão do crachá, do objeto canônico do C1, pelo
    // gravador canônico. A galeria e qualquer publicação seguem fechadas ao crachá.
    schoolLessonDeliveries: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: createSchoolLessonDeliveries({
        db,
        clock,
        school: schoolLearningAuthority,
        seats: schoolSeats,
        execution: learningExecution,
        drafts: schoolLessonDrafts,
        sections: learnerSections,
        source: pintaLessonSource,
      }),
    },
    // C3b: os rascunhos da aula em casa do perfil assumido da escola (só o transporte privado do BFF).
    schoolOriginLessonCreations: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: schoolOriginLessonDrafts,
    },
    // Virada, lote V5: os transportes canônicos de todo sujeito (escuros antes da V7).
    canonicalLessonCreations: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: canonicalLessonDrafts,
    },
    nativeFreeCreations: nativeFreeCreations.nativeFreeCreations,
    canonicalPintaCausal: nativeFreeCreations.canonicalPintaCausal,
    // Virada, lote V7a: a rota privada dos bytes da importação (só o token interno e o
    // member-shell, na rede privada; nunca no gateway público).
    creationSourceCutObjects: {
      internalToken: env.INTERNAL_API_TOKEN,
      imports: new DrizzleCreationHistoryImportRepository(db, clock),
    },
    // Revisão do C3b: a entrega do desenho do Pinta em casa desse perfil, do objeto canônico dos
    // rascunhos do C3b, pelo gravador canônico. Nunca admite; a galeria segue fechada a ele.
    schoolOriginLessonDeliveries: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: createSchoolOriginLessonDeliveries({
        db,
        clock,
        execution: learningExecution,
        drafts: schoolOriginLessonDrafts,
        sections: learnerSections,
        source: pintaLessonSource,
        resolveRequest: (actor) => learningDeliveryActors.resolve(actor),
      }),
    },
    // C2: a aula do tablet passou ao player comum pelos caminhos nativos (o despachante do
    // crachá); aqui ficou só a tentativa da biblioteca do lote K.
    schoolStudent: {
      internalToken: env.INTERNAL_API_TOKEN,
      // Lote K: a tentativa da escola na atividade da biblioteca (o serviço das escolas confirma
      // quem recebeu pela borda). Sem a borda configurada, a rota responde 424.
      activities:
        env.GATEWAY_URL && env.MEMBERS_HMAC_SECRET
          ? new SchoolStudentActivityService({
              recipients: createSchoolRecipientHttpGateway({
                gatewayUrl: env.GATEWAY_URL,
                hmacSecret: env.MEMBERS_HMAC_SECRET,
              }),
              library: new DrizzleActivityLibraryRepository(db, clock),
              seats: schoolSeats,
              attempts: new DrizzleActivityAttemptRepository(db),
              clock,
              logger,
            })
          : undefined,
    },
    // E6: as referências da BNCC de cada aula (editor de curso do Admin).
    lessonCurriculumRefs: {
      requireAdminEnabled: env.REQUIRE_ADMIN,
      internalToken: env.INTERNAL_API_TOKEN,
      service: curriculumRefs,
    },
    // A2: a mesma leitura para a equipe da escola, no relatório do app Escola (G12).
    schoolCurriculumRefs: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: curriculumRefs,
      courseMarks: schoolTeaching,
    },
    // A3: o que quem dá aula lê no app Escola, com a régua da equipe da escola.
    schoolTeaching: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: schoolTeaching,
    },
    // Sistema Zero Escola, lote E4: o conteúdo da atividade da escola (a revisão publicada pela
    // régua da execução da Jornada) e as tentativas com origem `institution_assignment`.
    // C4: a fonte do jogo do mural da escola (o objeto canônico confirmado do rascunho da aula),
    // só para o serviço das escolas, que já resolveu a autoridade de agora.
    // D2: o ambiente Python do jogo do mural, só para o BFF (consumidor `member-shell`), com a
    // mesma fonte de agora (editar invalida) e a régua de jogar a versão pronta.
    schoolWallSource: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: new SchoolWallSourceService(new DrizzleSchoolWallSourceReader(db)),
      runtime: new SchoolWallRuntimeService(
        new DrizzleSchoolWallSourceReader(db),
        studioRuntimePolicy,
      ),
    },
    schoolWorkshops: { internalToken: env.INTERNAL_API_TOKEN, live: liveService },
    schoolContent: {
      internalToken: env.INTERNAL_API_TOKEN,
      service: new SchoolContentService({
        reader: new DrizzleSchoolContentRepository(db),
        courses,
        logger,
      }),
      // Oficinas da escola E-3: os cursos ao vivo que a escola pode escolher.
      workshops: new SchoolWorkshopContentService({
        courses: new DrizzleLiveCourseRepository(db),
        qualification: { forCourse: (courseId) => readLiveQualificationMatrix(db, courseId) },
      }),
    },
    content: {
      requireAdminEnabled: env.REQUIRE_ADMIN,
      internalToken: env.INTERNAL_API_TOKEN,
      studioAuthoringPolicy,
      courses: courseAdmin,
      modules: moduleAdmin,
      lessons: lessonAdmin,
      studioSubmissions: studioSubmissionsAdmin,
      zappyKnowledge,
      zappyHistory: zappy,
    },
    internal: {
      authGateway: authGateway ?? undefined,
      purgeUserData,
      accessCheck,
      profileAllowance,
      showcase: {
        execute: async (actor, lessonId, blockId) =>
          learningExecution.showcaseSource(await learningDeliveryActors.resolve(actor), {
            actor,
            lessonId,
            blockId,
          }),
      },
      validateCertificate,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    adultHelp: {
      help: adultHelp,
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: true,
    },
    help: {
      help,
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: env.REQUIRE_ADMIN,
    },
    studentTestRuns: {
      runs: new StudentTestRunsService({
        actors: createCurrentLearningActorHttpGateway({
          baseUrl: env.AUTH_BASE_URL,
          internalToken: env.AUTH_INTERNAL_TOKEN,
          clock,
        }),
        store: new DrizzleStudentTestRunsRepository(db, clock),
        clock,
      }),
      clock,
      internalToken: env.INTERNAL_API_TOKEN,
    },
    live: {
      live: liveService,
      homeCopies: liveHomeCopies,
      myClass: new MyClassService({
        reader: new DrizzleLiveClassmatesReader(db),
        auth: authGateway,
      }),
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: env.REQUIRE_ADMIN,
    },
    liveCourse: {
      teacherNotes: new LiveTeacherNotesService(courses, learningRepository, liveLessonAccess),
      internalToken: env.INTERNAL_API_TOKEN,
      requireAdminEnabled: env.REQUIRE_ADMIN,
    },
  })

  let lagTimer: ReturnType<typeof setInterval> | null = null
  let cleanupTimer: ReturnType<typeof setInterval> | null = null
  let broadcastTimer: ReturnType<typeof setInterval> | null = null
  let broadcastCycle: Promise<unknown> | null = null
  let parentReportTimer: ReturnType<typeof setInterval> | null = null
  let parentReportCycle: Promise<void> | null = null
  let renewalReminderTimer: ReturnType<typeof setInterval> | null = null
  let renewalReminderCycle: Promise<void> | null = null
  let retentionCycle: Promise<void> | null = null
  let bootCycleTimer: ReturnType<typeof setTimeout> | null = null
  let bootCycle: Promise<void> | null = null
  // Live deadlines (end overdue calls, cancel encounters that never happened) run in their own
  // loop: independent of the recorder and of whether live media is configured at all.
  let liveDeadlineTimer: ReturnType<typeof setInterval> | null = null
  let liveDeadlineCycle: Promise<void> | null = null
  let liveHomeCopyTimer: ReturnType<typeof setInterval> | null = null
  let liveHomeCopyCycle: Promise<void> | null = null

  // Retenção do dedupe de webhooks (fora do hot path): apaga `processed_webhooks`
  // antigos para a tabela não crescer sem limite. O advisory lock garante que SÓ
  // UMA réplica executa o ciclo (xact-lock → solta sozinho no commit/crash).
  const runRetentionCycle = async () => {
    await connection.sql.begin(async (gate) => {
      const [row] = await gate`
        select pg_try_advisory_xact_lock(${RETENTION_ADVISORY_LOCK_KEY}::bigint) as locked
      `
      if (!row?.locked) return // outra réplica está limpando neste ciclo
      const cutoff = new Date(Date.now() - env.PROCESSED_WEBHOOKS_RETENTION_DAYS * 86_400_000)
      const pruned = await processed.pruneProcessedBefore(cutoff)
      const zappyConversations = await zappy.pruneExpired()
      if (pruned > 0 || zappyConversations > 0) {
        logger.info('retention.pruned', { processedWebhooks: pruned, zappyConversations })
      }
      // ⭐ Varredura de matrículas VENCIDAS pega uma carona aqui de propósito: é o
      // único ciclo periódico do serviço que só faz trabalho de BANCO, então o
      // advisory lock (que morre com a transação) serve sem risco de
      // `idle in transaction`. Sem isso a coluna `status` fica `'active'` para
      // sempre depois da validade passar — e foi o que fez o painel dizer "Ativo"
      // sobre um acesso cortado no incidente de 08/2026.
      const expired = await entitlements.expireLapsed(new Date(), env.EXPIRE_LAPSED_BATCH_SIZE)
      if (expired > 0) logger.info('entitlements.expired_lapsed', { affected: expired })
    })
  }

  // O ciclo faz HTTP: reaproveita lock de sessão, sem transação ociosa no percurso.
  // O aceite único da mensageria continua sendo o efeito durável, distinto do envio.
  const runParentReportCycle = async () => {
    if (!parentReportSender) return
    await withSessionAdvisoryLock(connection.sql, PARENT_REPORT_ADVISORY_LOCK_KEY, async () => {
      await parentReportSender.runCycle()
    })
  }
  const parentReportSafely = (): Promise<void> => {
    parentReportCycle ??= runParentReportCycle()
      .catch(() =>
        logger.error('parent_report.cycle_failed', { code: 'PARENT_REPORT_CYCLE_FAILED' }),
      )
      .finally(() => {
        parentReportCycle = null
      })
    return parentReportCycle
  }

  // Renovação anual + ciclo do Desafio + fim do acesso: um advisory lock cobre os envios. Lock de
  // SESSÃO numa conexão reservada (não xact): os senders fazem HTTP (Auth, Messaging) e uma
  // transação-portão ficaria `idle in transaction`, derrubada pelo timeout de 30 s do pool.
  const runRenewalReminderCycle = async () => {
    if (
      !renewalReminderSender &&
      !challengeLifecycleSender &&
      !accessEndedSender &&
      !courseRemindersSender &&
      !activityPlayer.noticeEnabled
    )
      return
    // `false` = outra réplica (ou um ciclo anterior desta) está enviando agora.
    await withSessionAdvisoryLock(connection.sql, RENEWAL_REMINDER_ADVISORY_LOCK_KEY, async () => {
      await renewalReminderSender?.runCycle()
      await challengeLifecycleSender?.runCycle()
      await accessEndedSender?.runCycle()
      await courseRemindersSender?.runCycle()
      await activityPlayer.runNoticeCycle()
    })
  }
  const hasLifecycleSenders = Boolean(
    renewalReminderSender ||
      challengeLifecycleSender ||
      accessEndedSender ||
      courseRemindersSender ||
      activityPlayer.noticeEnabled,
  )

  // Disparos sem lançar, um por vez nesta réplica (o boot e o timer podem coincidir); `stop()`
  // espera o que estiver em voo antes de fechar a conexão.
  const retentionSafely = (): Promise<void> => {
    retentionCycle ??= runRetentionCycle()
      .catch((error) =>
        logger.error('retention.cleanup.failed', {
          error: error instanceof Error ? error.message : String(error),
        }),
      )
      .finally(() => {
        retentionCycle = null
      })
    return retentionCycle
  }
  const renewalReminderSafely = (): Promise<void> => {
    renewalReminderCycle ??= runRenewalReminderCycle()
      .catch((error) =>
        logger.error('entitlement_lifecycle.cycle_failed', {
          error: error instanceof Error ? error.message : String(error),
        }),
      )
      .finally(() => {
        renewalReminderCycle = null
      })
    return renewalReminderCycle
  }

  return {
    logger,
    async start() {
      // Distinguir pausas do processo de espera no banco ou em outros serviços.
      let previous = performance.now()
      lagTimer = setInterval(() => {
        const now = performance.now()
        const delayMs = Math.round(now - previous - 1_000)
        previous = now
        if (delayMs >= 500) logger.warn('members.runtime.lag', { delayMs })
      }, 1_000)
      lagTimer.unref?.()
      publicationWorker?.start()
      accessRights.start()
      scholarships.start()
      learnerBands.start()
      supportRouting.start()
      if (studioBuilder.executionAvailable || studioBuilder.adultExecutionAvailable)
        studioBuilderCoordinator.start()
      stopLiveRecording = liveRecording?.start()
      if (liveHomeCopyRetirement)
        liveHomeCopyTimer = setInterval(() => {
          if (liveHomeCopyCycle) return
          liveHomeCopyCycle = liveHomeCopyRetirement
            .drain()
            .then(() => undefined)
            .catch((error) =>
              logger.error('live.home_copy_retirement_failed', {
                error: error instanceof Error ? error.message : String(error),
              }),
            )
            .finally(() => {
              liveHomeCopyCycle = null
            })
        }, 60_000)
      liveDeadlineTimer = setInterval(() => {
        if (liveDeadlineCycle) return
        liveDeadlineCycle = liveService
          .reconcileDeadlines()
          .catch((error) =>
            logger.error('live.deadline_sweep_failed', {
              error: error instanceof Error ? error.message : String(error),
            }),
          )
          .finally(() => {
            liveDeadlineCycle = null
          })
      }, 5000)
      const deliverRecados = () => {
        if (broadcastCycle || !conversations.broadcasts) return
        broadcastCycle = conversations.broadcasts
          .deliverNext()
          .catch((error) =>
            logger.error('teacher_broadcast.cycle_failed', {
              error: error instanceof Error ? error.name : 'unknown',
            }),
          )
          .finally(() => {
            broadcastCycle = null
          })
      }
      deliverRecados()
      broadcastTimer = setInterval(deliverRecados, 5000)
      cleanupTimer = setInterval(() => void retentionSafely(), env.RETENTION_CLEANUP_INTERVAL_MS)
      if (parentReportSender) {
        parentReportTimer = setInterval(
          () => void parentReportSafely(),
          env.PARENT_REPORT_INTERVAL_MS,
        )
      }
      if (sendNotices) {
        runPlanCycle()
        noticeTimer = setInterval(runPlanCycle, 60_000)
      }
      if (hasLifecycleSenders) {
        renewalReminderTimer = setInterval(
          () => void renewalReminderSafely(),
          env.RENEWAL_REMINDER_INTERVAL_MS,
        )
      }
      // Um ciclo logo depois do boot, sem bloquear a subida e sob os MESMOS locks: primeiro a
      // retenção (o `expireLapsed` marca as assinaturas vencidas), depois os avisos, que leem
      // esse `expired`. Deploys mais frequentes que o intervalo não deixam e-mail para trás.
      bootCycleTimer = setTimeout(() => {
        bootCycleTimer = null
        bootCycle = (async () => {
          await retentionSafely()
          if (hasLifecycleSenders) await renewalReminderSafely()
        })().finally(() => {
          bootCycle = null
        })
      }, BOOT_CYCLE_DELAY_MS)
      // `::` = dual-stack (IPv4+IPv6) — necessário p/ o private networking do
      // Railway (`members.railway.internal` resolve IPv6).
      // O Bun fecha a conexão depois de `idleTimeout` sem bytes, INCLUSIVE com a resposta ainda
      // sendo preparada (padrão 10 s). O teste dos objetivos que rodam o jogo espera o
      // studio-runtime (até 150 s): sem a folga, o gateway via a conexão cair no meio.
      server.listen({ port: env.PORT, hostname: env.HOST, idleTimeout: 170 })
      logger.info('http.listening', { port: env.PORT, host: env.HOST })
    },
    async stop() {
      if (lagTimer) clearInterval(lagTimer)
      await publicationWorker?.stop()
      // Timers primeiro: nenhum ciclo novo começa enquanto o resto desliga.
      if (liveDeadlineTimer) clearInterval(liveDeadlineTimer)
      if (liveHomeCopyTimer) clearInterval(liveHomeCopyTimer)
      if (broadcastTimer) clearInterval(broadcastTimer)
      if (cleanupTimer) clearInterval(cleanupTimer)
      if (parentReportTimer) clearInterval(parentReportTimer)
      if (noticeTimer) clearInterval(noticeTimer)
      if (renewalReminderTimer) clearInterval(renewalReminderTimer)
      if (bootCycleTimer) clearTimeout(bootCycleTimer)
      await accessRights.stop()
      await scholarships.stop()
      await learnerBands.stop()
      await supportRouting.stop()
      await studioBuilderCoordinator.stop()
      await stopLiveRecording?.()
      if (liveDeadlineCycle) await liveDeadlineCycle
      if (broadcastCycle) await broadcastCycle
      if (bootCycle) await bootCycle
      if (retentionCycle) await retentionCycle
      if (parentReportCycle) await parentReportCycle
      if (notifying) await notifying
      if (renewalReminderCycle) await renewalReminderCycle
      await server.stop()
      await connection.close()
      logger.info('app.stopped')
    },
  }
}

import { accessRightsHttpDeps, createAccessRights } from './access-rights.composition'
import { createActivityLibrary } from './activity-library.composition'
import { createActivityPlayer } from './activity-player.composition'
import { createAdminLearningHistory } from './admin-learning-history.composition'
import { createFamilyCourseAccess } from './application/access/family-course-access'
import { BandAuthoringService } from './application/band-authoring/band-authoring.service'
import { BandTrackService } from './application/band-tracks/band-track.service'
import { LearnerTracksService } from './application/band-tracks/learner-tracks.service'
import { RealizadorToolGate } from './application/creator-tools/adult-tool-gate'
import { ToolAccessService } from './application/creator-tools/tool-access.service'
import { CourseHealthService } from './application/editorial/course-health.service'
import { EditorialService } from './application/editorial/editorial.service'
import { LearningIndicatorsService } from './application/editorial/learning-indicators.service'
import { LessonQuestionService } from './application/editorial/lesson-question.service'
import { PedagogicalIndicatorsService } from './application/editorial/pedagogical-indicators.service'
import { TeachingScope } from './application/editorial/teaching-scope'
import { LearnerLegacyRecordedAccessService } from './application/learning/learner-legacy-recorded-access.service'
import { ResolveLearnerExecutionService } from './application/learning/resolve-learner-execution.service'
import { ResolveLearningDeliveryActorService } from './application/learning/resolve-learning-delivery-actor.service'
import { StudioGallerySourceService } from './application/learning/studio-gallery-source.service'
import { LearningPreferencesService } from './application/profile-preferences/learning-preferences.service'
import { MultiplayerHostingService } from './application/studio/multiplayer-hosting.service'
import { MultiplayerPlayPeopleService } from './application/studio/multiplayer-play-people.service'
import { createCanonicalCreationRetirement } from './canonical-creation-retirement.composition'
import { commerceFulfillmentHttpDeps } from './commerce.composition'
import { createConversationHistory } from './conversation-history.composition'
import { createConversations } from './conversations.composition'
import { createCreationCutAdmin } from './creation-cut-admin.composition'
import { createCurrentOwnedLesson } from './current-owned-lesson.composition'
import { familyCommerceAuthority } from './family-commerce-coverage.composition'
import { createHubAccessCheck } from './hub-access-check.composition'
import { createHubModerationDeliveryService } from './hub-moderation-delivery.composition'
import { createLearnerCertificateIdentityHttpGateway } from './infrastructure/gateways/learner-certificate-identity-http.gateway'
import { createLearnerLegacyAccessOriginHttpGateway } from './infrastructure/gateways/learner-legacy-access-origin-http.gateway'
import { createLearnerStorageHttpGateway } from './infrastructure/gateways/learner-storage-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from './infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { createOwnRegularSessionHttpGateway } from './infrastructure/gateways/own-regular-session-http.gateway'
import { createStaffLearningPreviewHttpGateway } from './infrastructure/gateways/staff-learning-preview-http.gateway'
import { DrizzleAdminBandScoreboardReader } from './infrastructure/persistence/drizzle/admin-band-scoreboard.reader'
import { DrizzleBandAuthoringRepository } from './infrastructure/persistence/drizzle/band-authoring.repository'
import { DrizzleBandTrackRepository } from './infrastructure/persistence/drizzle/band-track.repository'
import { DrizzleCourseHealthRepository } from './infrastructure/persistence/drizzle/course-health.repository'
import { CreationIdeasRepository } from './infrastructure/persistence/drizzle/creation-ideas.repository'
import {
  DrizzleEditorialRepository,
  DrizzleEditorialTargetStatus,
} from './infrastructure/persistence/drizzle/editorial.repository'
import { createHubAccessReader } from './infrastructure/persistence/drizzle/hub-access.reader'
import { DrizzleLearnerTrackReader } from './infrastructure/persistence/drizzle/learner-track.reader'
import { DrizzleLearningAppearanceReader } from './infrastructure/persistence/drizzle/learning-appearance.reader'
import { DrizzleLearningIndicatorsRepository } from './infrastructure/persistence/drizzle/learning-indicators.repository'
import { DrizzleLearningPlatformActionRepository } from './infrastructure/persistence/drizzle/learning-platform-action.repository'
import { DrizzleLearningPreferencesRepository } from './infrastructure/persistence/drizzle/learning-preferences.repository'
import { DrizzleLearningSectionFactsReader } from './infrastructure/persistence/drizzle/learning-section-facts.reader'
import { DrizzleLearningSectionProgressRepository } from './infrastructure/persistence/drizzle/learning-section-progress.repository'
import { DrizzleLessonQuestionRepository } from './infrastructure/persistence/drizzle/lesson-question.repository'
import { DrizzleParentControlsRepository } from './infrastructure/persistence/drizzle/parent-controls.repository'
import { DrizzlePedagogicalIndicatorsRepository } from './infrastructure/persistence/drizzle/pedagogical-indicators.repository'
import { DrizzleTeachingCourses } from './infrastructure/persistence/drizzle/teaching-courses.repository'
import { DrizzleToolAccessRepository } from './infrastructure/persistence/drizzle/tool-access.repository'
import { DrizzleUsageTimeRepository } from './infrastructure/persistence/drizzle/usage-time.repository'
import { resolveStudioFreeActor } from './interfaces/http/auth'
import { createLearnerSubjectFactory } from './interfaces/http/learner-subject'
import { createLearnerBands } from './learner-band.composition'
import { createLearningCourseExecution } from './learning-course-execution.composition'
import { createLearningExecution } from './learning-execution.composition'
import { createLearningGalleryExecution } from './learning-gallery.composition'
import { createLearningHistory } from './learning-history.composition'
import { createScholarships } from './scholarships.composition'
import { createSupportRouting } from './support-routing.composition'
