import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test as registerHistoryTest,
  test,
} from 'bun:test'
import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { pensaContentFingerprint } from '@sistemazero/core/creations/pensa-content-fingerprint'
import { pintaLessonDraftSealedKey } from '@sistemazero/core/creations/pinta-lesson-storage'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { ForbiddenError } from '@sistemazero/core/http'
import { initialKidsJourneyPolicy } from '@sistemazero/core/journey'
import {
  defaultLessonSection,
  evaluateLearning,
  type GallerySubmission,
  type InteractiveBlock,
  type LearningAttemptView,
  type LearningBlockProgress,
} from '@sistemazero/core/learning'
import {
  AccountCreatedLearnerStorageIdentitySchema,
  type AccountSessionLearningStorageContext,
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  type HistoryIdentityRecord,
} from '@sistemazero/core/learning-identity'
import { createLogger } from '@sistemazero/core/logging'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { sha256Hex } from '@sistemazero/core/security'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { and, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { automapFixture } from '../../../pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../../pinta/src/tiles/regionMap'
import { documentFixture } from '../../../studio/src/state/fixtures/projectDocuments'
import { AccessDecisionService } from '../../src/application/access-rights/access-decision.service'
import { GetGuardianCourseProgressService } from '../../src/application/guardians/get-guardian-course-progress.service'
import { GetGuardianDashboardService } from '../../src/application/guardians/get-guardian-dashboard.service'
import { LearnerActivityService } from '../../src/application/learning/learner-activity.service'
import { LearnerLegacyRecordedAccessService } from '../../src/application/learning/learner-legacy-recorded-access.service'
import { LearnerLessonStateService } from '../../src/application/learning/learner-lesson-state.service'
import { LearnerLessonViewService } from '../../src/application/learning/learner-lesson-view.service'
import { LearnerQuizService } from '../../src/application/learning/learner-quiz.service'
import { LearnerSectionProgressionService } from '../../src/application/learning/learner-section-progression.service'
import { LearnerStudioBindingService } from '../../src/application/learning/learner-studio-binding.service'
import { isSchoolLearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import { LearningLessonAuthorization } from '../../src/application/learning/learning-lesson-authorization'
import { LearningOwnIdentityService } from '../../src/application/learning/learning-own-identity.service'
import { LessonSectionGate } from '../../src/application/learning/lesson-section-gate'
import { PintaLessonSourceService } from '../../src/application/learning/pinta-lesson-source.service'
import { SectionProgressionService } from '../../src/application/learning/section-progression.service'
import { defaultAvatarConfig } from '../../src/domain/avatar/avatar-config'
import { generateSerial } from '../../src/domain/certificate/certificate'
import {
  type BackupConversationHistory,
  ConversationHistoryBackupConflictError,
} from '../../src/domain/conversations/conversation-history-backup'
import type { ConversationHistoryCaseQuery } from '../../src/domain/conversations/conversation-history-case'
import {
  type ClassifyConversationHistory,
  HistoryClassificationConflictError,
  HistoryClassificationReviewRequiredError,
} from '../../src/domain/conversations/conversation-history-classification'
import {
  ConversationHistoryImportConflictError,
  type ImportConversationHistory,
} from '../../src/domain/conversations/conversation-history-import'
import {
  ConversationSourceConflictError,
  ConversationSourceUnavailableError,
  type FreezeConversationSource,
} from '../../src/domain/conversations/conversation-source-control'
import { HistoryIdentitySourceUnavailableError } from '../../src/domain/conversations/history-identity-source'
import type { LearningConversationPost } from '../../src/domain/conversations/learning-conversation'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import {
  CertificateGateNotIssuedError,
  ContentNotFoundError,
  CourseNotFoundError,
  LessonLockedError,
  LessonNotFoundError,
  QuizBlockNotFoundError,
  QuizCooldownError,
} from '../../src/domain/course/course.errors'
import type { LessonBlockContent, SubmissionBlockKind } from '../../src/domain/course/lesson-block'
import { gradeQuizAttempt, QUIZ_RETRY_COOLDOWN_MS } from '../../src/domain/course/quiz'
import { CreationSubjectGenerationConflictError } from '../../src/domain/creations/creation-subject-generation.errors'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import type { GuardianActionAuthorization } from '../../src/domain/guardians/guardian-action-authorization'
import {
  CanonicalAccountRemovalRequiredError,
  LearnerProfileConflictError,
} from '../../src/domain/learning/learner-profile.errors'
import {
  LearningConflictError,
  SectionGateError,
  SectionLockedError,
} from '../../src/domain/learning/learning.errors'
import {
  LearningIdentityUnavailableError,
  LearningNavigationConfirmationExpiredError,
  LearningProgressConfirmationExpiredError,
} from '../../src/domain/learning/learning-identity.errors'
import { LearningStorageUnavailableError } from '../../src/domain/learning/learning-storage.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { sectionProgressRevision } from '../../src/domain/learning/section-progress-calculation'
import { LiveConflictError } from '../../src/domain/live/live.errors'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../src/domain/ports/guardian-authorization.port'
import type { IssueLearningCertificate } from '../../src/domain/ports/learning-certificate-repository.port'
import type { SaveLearningQuizAttempt } from '../../src/domain/ports/learning-quiz-attempt-repository.port'
import type { SaveLearningSectionProgress } from '../../src/domain/ports/learning-section-progress-repository.port'
import type { SaveLearningSubmission } from '../../src/domain/ports/learning-submission-repository.port'
import { defaultRoomState } from '../../src/domain/room/room-catalog'
import { studioLessonBaseline } from '../../src/domain/studio/lesson-baseline'
import { DrizzleAccessRightsRepository } from '../../src/infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleAvatarRepository } from '../../src/infrastructure/persistence/drizzle/avatar.repository'
import { DrizzleCertificateRepository } from '../../src/infrastructure/persistence/drizzle/certificate.repository'
import { DrizzleConversationHistoryReader } from '../../src/infrastructure/persistence/drizzle/conversation-history.reader'
import { DrizzleConversationHistoryBackupRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-backup.repository'
import {
  assertConversationHistoryBackupRetained,
  readConversationHistoryBackup,
} from '../../src/infrastructure/persistence/drizzle/conversation-history-backup-record'
import { DrizzleConversationHistoryBackupRetention } from '../../src/infrastructure/persistence/drizzle/conversation-history-backup-retention.repository'
import { DrizzleConversationHistoryCaseReader } from '../../src/infrastructure/persistence/drizzle/conversation-history-case.reader'
import { DrizzleConversationHistoryClassificationRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-classification.repository'
import { DrizzleConversationHistoryImportRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-import.repository'
import { conversationImportResultHash } from '../../src/infrastructure/persistence/drizzle/conversation-history-import-record'
import { DrizzleConversationHistoryPlanRepository } from '../../src/infrastructure/persistence/drizzle/conversation-history-plan.repository'
import { DrizzleConversationHistoryReconciliationReader } from '../../src/infrastructure/persistence/drizzle/conversation-history-reconciliation.reader'
import { readConversationHistoryTargetHash } from '../../src/infrastructure/persistence/drizzle/conversation-history-target'
import { DrizzleConversationSourceActivationRepository } from '../../src/infrastructure/persistence/drizzle/conversation-source-activation.repository'
import { DrizzleConversationSourceControlRepository } from '../../src/infrastructure/persistence/drizzle/conversation-source-control.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleEntitlementRepository } from '../../src/infrastructure/persistence/drizzle/entitlement.repository'
import { DrizzleGamificationRepository } from '../../src/infrastructure/persistence/drizzle/gamification.repository'
import { DrizzleGuardianCourseProgressReader } from '../../src/infrastructure/persistence/drizzle/guardian-course-progress.reader'
import { DrizzleGuardianDashboardReader } from '../../src/infrastructure/persistence/drizzle/guardian-dashboard.reader'
import { DrizzleKidsJourneyRepository } from '../../src/infrastructure/persistence/drizzle/kids-journey.repository'
import { DrizzleLearningRepository } from '../../src/infrastructure/persistence/drizzle/learning.repository'
import { DrizzleLearningActivityRepository } from '../../src/infrastructure/persistence/drizzle/learning-activity.repository'
import { DrizzleLearningAppearanceReader } from '../../src/infrastructure/persistence/drizzle/learning-appearance.reader'
import { DrizzleLearningCertificateRepository } from '../../src/infrastructure/persistence/drizzle/learning-certificate.repository'
import { DrizzleLearningConversationRepository } from '../../src/infrastructure/persistence/drizzle/learning-conversation.repository'
import { DrizzleLearningCourseProgressReader } from '../../src/infrastructure/persistence/drizzle/learning-course-progress.reader'
import { DrizzleLearningGalleryCopyRepository } from '../../src/infrastructure/persistence/drizzle/learning-gallery-copy.repository'
import { DrizzleLearningLessonAssetsReader } from '../../src/infrastructure/persistence/drizzle/learning-lesson-assets.reader'
import { DrizzleLearningLessonDraftReader } from '../../src/infrastructure/persistence/drizzle/learning-lesson-draft.reader'
import { DrizzleLearningLessonStateRepository } from '../../src/infrastructure/persistence/drizzle/learning-lesson-state.repository'
import { DrizzleLearningLiveLessonReader } from '../../src/infrastructure/persistence/drizzle/learning-live-lesson.reader'
import { DrizzleLearningLiveProjectReader } from '../../src/infrastructure/persistence/drizzle/learning-live-project.reader'
import { DrizzleLearningPlatformActionRepository } from '../../src/infrastructure/persistence/drizzle/learning-platform-action.repository'
import { DrizzleLearningPreferencesRepository } from '../../src/infrastructure/persistence/drizzle/learning-preferences.repository'
import { DrizzleLearningQuizAttemptRepository } from '../../src/infrastructure/persistence/drizzle/learning-quiz-attempt.repository'
import { DrizzleLearningSectionFactsReader } from '../../src/infrastructure/persistence/drizzle/learning-section-facts.reader'
import { DrizzleLearningSectionProgressRepository } from '../../src/infrastructure/persistence/drizzle/learning-section-progress.repository'
import { DrizzleLearningStudioBindingRepository } from '../../src/infrastructure/persistence/drizzle/learning-studio-binding.repository'
import { DrizzleLearningSubmissionRepository } from '../../src/infrastructure/persistence/drizzle/learning-submission.repository'
import { DrizzleLearningSubmissionDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/learning-submission-delivery.repository'
import {
  lockLessonStructure,
  lockLessonStructureForLearning,
} from '../../src/infrastructure/persistence/drizzle/lesson-structure'
import { DrizzleNativeOwnGamificationRepository } from '../../src/infrastructure/persistence/drizzle/native-own-gamification.repository'
import { parentLessonAdmission } from '../../src/infrastructure/persistence/drizzle/parent-lesson-admission'
import { DrizzleProgressRepository } from '../../src/infrastructure/persistence/drizzle/progress.repository'
import { DrizzleQuizAttemptRepository } from '../../src/infrastructure/persistence/drizzle/quiz-attempt.repository'
import { DrizzleRoomRepository } from '../../src/infrastructure/persistence/drizzle/room.repository'
import {
  accessGrants,
  accountDeletionFences,
  avatarConfigs,
  canonicalLearnerProfiles,
  certificatesIssued,
  conversationHistoryBackups,
  conversationHistoryClassificationHeads,
  conversationHistoryClassifications,
  conversationHistoryImports,
  conversationHistoryItems,
  conversationHistoryPlans,
  conversationSourceControls,
  conversationSourceOperations,
  courses,
  creations,
  galleryCopyAttempts,
  gamificationProfiles,
  kidsJourneyEarned,
  kidsJourneyPolicy,
  learningAttempts,
  learningConversationMessages,
  learningConversationStaffReads,
  learningConversations,
  learningLessonSubjects,
  learningPreferences,
  lessonBlockProgress,
  lessonBlocks,
  lessonCompletions,
  lessonEvidence,
  lessonNavigation,
  lessonProgress,
  lessonSectionProgress,
  lessonStructures,
  lessons,
  liveAccessGrants,
  liveCohorts,
  liveEnrollments,
  liveOccurrences,
  liveSessions,
  liveWorkspaces,
  modules,
  profilePreferences,
  quizAttempts,
  roomState,
  schema,
  studioLessonBaselines,
  studioLessonBindings,
  studioSubmissions,
  teacherBroadcastRecipients,
  teacherBroadcasts,
  teacherThreads,
  xpEvents,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStaffConversationRepository } from '../../src/infrastructure/persistence/drizzle/staff-conversation.repository'
import { DrizzleStudioSubmissionRepository } from '../../src/infrastructure/persistence/drizzle/studio-submission.repository'
import { DrizzleSystemTeamConversationInboxReader } from '../../src/infrastructure/persistence/drizzle/system-team-conversation-inbox.reader'
import { DrizzleSystemTeamConversationReadRepository } from '../../src/infrastructure/persistence/drizzle/system-team-conversation-read.repository'
import { DrizzleTeacherBroadcastRepository } from '../../src/infrastructure/persistence/drizzle/teacher-broadcast.repository'
import { DrizzleTeacherThreadRepository } from '../../src/infrastructure/persistence/drizzle/teacher-thread.repository'
import { sqlFailureMatches } from '../../src/infrastructure/persistence/drizzle/transient-sql-failure'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { createLearningExecution } from '../../src/learning-execution.composition'
import { createLearningGalleryExecution } from '../../src/learning-gallery.composition'
import { LearningEventLifecycleFixture } from '../fakes/learning-event-lifecycle-fixture'
import { activateEmptyConversationSourceFixture } from '../support/conversation-cutover-fixture'
import { learnerMaterializationV2Fixture } from '../support/learner-materialization-v2-fixture'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'
import {
  openKidsJourneyTestDatabase,
  waitForKidsJourneyTestDatabaseDisconnect,
} from './kids-journey-database'
import { openOwnedKidsJourneyTestDatabase } from './owned-kids-journey-database'

/** Trilhas por faixa (U2): as trilhas do filho no resumo (aqui, sem trilha na faixa). */
const CHILD_TRACKS = {
  band: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
  official: [],
  challenges: null,
  free: [],
  allAges: [],
  review: [],
} satisfies LearnerTracksView

const target = process.env.ACCESS_RIGHTS_TEST_DATABASE_URL
if (process.env.ACCESS_RIGHTS_TEST_REQUIRED === '1' && !target)
  throw new Error('URL SQL familiar obrigatória.')
if (target) {
  const value = new URL(target)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(value.hostname) ||
    !['/fase1_auth', '/sistemazero'].includes(value.pathname)
  )
    throw new Error('Exige PostgreSQL local descartável identificado.')
}
const name = `kids_journey_storage_${randomUUID().replaceAll('-', '')}`,
  base = Date.parse('2026-12-01T00:00:00Z')
const historyDatabase = new AsyncLocalStorage<DbConnection>()
let connection: DbConnection | null = null,
  admin: ReturnType<typeof postgres> | null = null,
  created = false
/**
 * Jornada única (J2b-2b, migration 0257): o journal completo troca a chave única dos recados de
 * contexto para incluir o público (adulto e perfil de UUID igual têm conversas separadas). É a
 * única mudança esperada nas tabelas de recados depois das migrations de conversa.
 */
function withAudienceThreadKey<T extends { indexes: Iterable<unknown> }>(before: T): T {
  type IndexRow = { tablename: string; indexname: string; indexdef: string }
  const indexes = [...(before.indexes as Iterable<IndexRow>)]
    .map((row) =>
      row.indexname === 'teacher_threads_context_uq'
        ? {
            ...row,
            indexname: 'teacher_threads_audience_context_uq',
            indexdef:
              "CREATE UNIQUE INDEX teacher_threads_audience_context_uq ON members.teacher_threads USING btree (user_id, audience, context_type, context_ref) WHERE (context_type <> 'general'::members.teacher_thread_context)",
          }
        : row,
    )
    .sort((a, b) =>
      a.tablename === b.tablename
        ? a.indexname.localeCompare(b.indexname)
        : a.tablename.localeCompare(b.tablename),
    )
  return { ...before, indexes }
}

function current() {
  const historical = historyDatabase.getStore()
  if (historical) return historical
  if (!connection) throw new Error('Banco ausente.')
  return connection
}
async function rejected(action: () => Promise<unknown>) {
  try {
    await action()
  } catch (e) {
    return e
  }
  throw new Error('Deveria recusar.')
}
async function rejectedOrNull(action: () => Promise<unknown>) {
  try {
    await action()
    return null
  } catch (cause) {
    return cause
  }
}
function child(shared = false) {
  const creator = randomUUID(),
    profileId = shared ? creator : randomUUID(),
    userId = randomUUID(),
    sessionId = randomUUID()
  const scope = {
    kind: 'learner_profile',
    scope: {
      state: 'resolved',
      actor: { userId, profileId, sessionId },
      verifiedActor: {
        kind: 'learner',
        actorId: userId,
        sessionId,
        effectiveProfileId: profileId,
        familyId: randomUUID(),
        supportCaseId: null,
        authorizationVersion: 1,
      },
      identity: AccountCreatedLearnerStorageIdentitySchema.parse({
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: creator,
      }),
      authorizationVersion: 1,
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    },
  } satisfies Extract<AccountSessionLearningStorageContext, { kind: 'learner_profile' }>
  return { creator, profileId, scope }
}
function withAnotherAuthorizer(
  context: ReturnType<typeof child>['scope'],
  authorizationVersion = context.scope.authorizationVersion,
) {
  const userId = randomUUID(),
    sessionId = randomUUID()
  return {
    ...context,
    scope: {
      ...context.scope,
      authorizationVersion,
      actor: { ...context.scope.actor, userId, sessionId },
      verifiedActor: {
        ...context.scope.verifiedActor,
        actorId: userId,
        sessionId,
        authorizationVersion,
      },
    },
  }
}
const clock = () => new Date(base)
const preferences = () => new DrizzleLearningPreferencesRepository(current().db, clock)

describe.skipIf(!target)('namespace e janela de armazenamento no PostgreSQL real', () => {
  beforeAll(async () => {
    if (!target) throw new Error('URL ausente.')
    const url = new URL(target)
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    if (!/^kids_journey_storage_[0-9a-f]{32}$/.test(name)) throw new Error('Nome inválido.')
    await admin.unsafe(`create database "${name}"`)
    created = true
    url.pathname = `/${name}`
    connection = await openKidsJourneyTestDatabase(url.toString())
    await activateEmptyConversationSourceFixture(connection.db, clock)
  }, 60_000)
  afterAll(async () => {
    await connection?.close()
    if (admin)
      try {
        if (created) await admin.unsafe(`drop database "${name}"`)
      } finally {
        await admin.end({ timeout: 2 })
      }
  })

  const conversationScope = { audience: 'kids' as const, scopeKey: 'profile' },
    conversationMetadata = { courseId: null, lessonId: null, title: 'Ajuda' }
  function conversationPost(body = 'Preciso de ajuda'): LearningConversationPost {
    return {
      id: randomUUID(),
      target: { kind: 'context', contextType: 'pinta_recovery', contextRef: 'pinta-recovery' },
      body,
      spoken: false,
      authorName: 'Pessoa de teste',
      helpContext: null,
    }
  }
  const conversations = (now: () => Date = clock) =>
    new DrizzleLearningConversationRepository(current().db, now)

  function staffProof(
    action: ResolvedStaffConversationAuthorization['request']['action'] = 'read',
    actor: ResolvedStaffConversationAuthorization['request']['actor'] = {
      userId: randomUUID(),
      sessionId: randomUUID(),
    },
  ): ResolvedStaffConversationAuthorization {
    return {
      state: 'resolved',
      request: { actor, action },
      role: 'staff',
      userVersion: 0,
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    }
  }
  function staffTarget(c: ReturnType<typeof child>) {
    return {
      subject: { kind: 'learner_profile' as const, profileId: c.profileId },
      scope: conversationScope,
    }
  }

  /** These pre-cutover negatives own a legacy GUID, never inject V1 rows into the native database. */
  function legacySourceTest(name: string, operation: () => Promise<void>) {
    describe(name, () => {
      let owned: DbConnection | null = null
      beforeAll(async () => {
        if (!target) throw new Error('URL ausente.')
        const url = new URL(target)
        url.pathname = '/kids_journey_pending_source'
        owned = await openOwnedKidsJourneyTestDatabase(url.toString())
      }, 60000)
      afterAll(async () => {
        await owned?.close()
      })
      test('executa cenário na fonte legada isolada', () => {
        if (!owned) throw new Error('GUID legacy ausente.')
        return historyDatabase.run(owned, operation)
      })
    })
  }

  async function freezeUnreviewedConversationSource() {
    const proof = { ...staffProof('manage'), role: 'admin' as const },
      { plan } = await new DrizzleConversationHistoryPlanRepository(current().db, clock).capture(
        proof,
        {
          id: randomUUID(),
          after: null,
          limit: 200,
          reason: 'Capturar integralmente a fonte pendente desta fixture isolada.',
        },
      )
    expect(plan.candidates.length).toBeGreaterThan(0)
    await new DrizzleConversationSourceControlRepository(current().db, clock).freeze(proof, {
      id: randomUUID(),
      action: 'freeze',
      expectedVersion: 0,
      reason: 'Pausa real antes da tentativa de ativação sem revisão.',
    })
    expect(
      await rejected(() =>
        new DrizzleConversationSourceActivationRepository(current().db, clock).activate(proof, {
          id: randomUUID(),
          action: 'activate',
          expectedVersion: 1,
          plans: [{ planId: plan.id, expectedPlanHash: plan.sourceHash }],
          reason: 'Não pode ativar coorte sem classificação e importação.',
        }),
      ),
    ).toBeInstanceOf(ConversationSourceConflictError)
    expect(await current().db.select().from(conversationSourceControls)).toMatchObject([
      { mode: 'frozen', version: 1 },
    ])
  }

  async function pendingInboxFixture() {
    const c = child(),
      conversationId = randomUUID(),
      legacyId = randomUUID()
    // Namespace already materialized elsewhere; conversation migration is still incomplete.
    await current().db.insert(canonicalLearnerProfiles).values({
      profileId: c.profileId,
      creatorAccountSnapshotId: c.creator,
      createdAt: clock(),
    })
    await current().db.insert(teacherThreads).values({
      id: legacyId,
      userId: c.profileId,
      accountId: null,
      audience: 'kids',
      contextType: 'general',
      lastMessageAt: clock(),
      createdAt: clock(),
    })
    // Partial staged destination, not an accepted post or a completed import. Gate must hide it.
    await current()
      .db.insert(learningConversations)
      .values({
        id: conversationId,
        subjectKind: 'learner_profile',
        subjectId: c.profileId,
        creatorAccountSnapshotId: c.creator,
        ...conversationScope,
        ...conversationMetadata,
        contextType: 'general',
        contextRef: null,
        workflowStatus: 'waiting_teacher',
        lastMessageSequence: 1,
        studentReadSequence: 0,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
    return {
      c,
      conversationId,
      proof: staffProof(),
      query: {
        audience: 'kids' as const,
        subject: { kind: 'learner_profile' as const, profileId: c.profileId },
      },
      inbox: new DrizzleSystemTeamConversationInboxReader(current().db, clock),
    }
  }

  describe('conferência histórica', () => {
    const ownedBroadcastIds = new Set<string>()
    let historicalConnection: DbConnection | null = null
    beforeAll(async () => {
      if (!target) throw new Error('URL ausente.')
      const url = new URL(target)
      url.pathname = '/kids_journey_history_source'
      historicalConnection = await openOwnedKidsJourneyTestDatabase(url.toString())
    }, 60000)
    afterAll(async () => {
      await historicalConnection?.close()
    })
    function historyConnection() {
      if (!historicalConnection) throw new Error('Banco histórico ausente.')
      return historicalConnection
    }
    // The legacy/frozen workflow owns another GUID; no reset can reopen the native runtime source.
    function test(name: string, operation: () => Promise<void>, timeout?: number) {
      registerHistoryTest(name, () => historyDatabase.run(historyConnection(), operation), timeout)
    }
    afterEach(() =>
      historyDatabase.run(historyConnection(), async () => {
        // Explicit reset of the only source control in this owned disposable database.
        await current()
          .db.update(conversationSourceControls)
          .set({ mode: 'legacy', version: 0, operationId: null })
        await current().db.delete(conversationSourceOperations)
        for (const id of ownedBroadcastIds)
          await current().db.delete(teacherBroadcasts).where(eq(teacherBroadcasts.id, id))
        ownedBroadcastIds.clear()
        // Only the fixed conversation owned by these disposable history fixtures.
        await current()
          .db.delete(conversationHistoryImports)
          .where(
            eq(conversationHistoryImports.conversationId, '00000000-0000-0000-0000-000000000001'),
          )
        await current()
          .db.delete(learningConversations)
          .where(eq(learningConversations.id, '00000000-0000-0000-0000-000000000001'))
        await current()
          .db.delete(conversationHistoryBackups)
          .where(
            eq(conversationHistoryBackups.conversationId, '00000000-0000-0000-0000-000000000001'),
          )
        await current()
          .db.delete(conversationHistoryClassificationHeads)
          .where(
            eq(
              conversationHistoryClassificationHeads.conversationId,
              '00000000-0000-0000-0000-000000000001',
            ),
          )
        await current()
          .db.delete(conversationHistoryClassifications)
          .where(
            eq(
              conversationHistoryClassifications.conversationId,
              '00000000-0000-0000-0000-000000000001',
            ),
          )
        await current().sql`delete from members.teacher_threads where id in (
        '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002',
        '00000000-0000-0000-0000-000000000003', 'ffffffff-ffff-ffff-ffff-ffffffffffff')`
      }),
    )

    test('prévia histórica captura referências e hash SQL exato sem conteúdo, origem inventada ou classificação', async () => {
      const repo = new DrizzleConversationHistoryReader(current().db, clock),
        proof = { ...staffProof('manage'), role: 'admin' as const }
      expect(await repo.preview(proof, { kind: 'start', limit: 2 })).toEqual({
        sourceVersion: 'teacher-conversations-v1',
        upperBound: null,
        cursor: null,
        done: true,
        candidates: [],
      })
      const id = '00000000-0000-0000-0000-000000000001',
        subjectId = randomUUID(),
        staffId = randomUUID(),
        messageId = randomUUID(),
        exact = '2026-12-01T00:00:00.123456Z'
      await current()
        .sql`insert into members.teacher_threads(id,user_id,account_id,audience,context_type,context_ref,workflow_status,last_message_at,student_last_read_at,created_at)
      values(${id},${subjectId},NULL,'kids','general',NULL,'waiting_teacher',${exact},${exact},${exact})`
      await current()
        .sql`insert into members.teacher_messages(id,thread_id,author_role,author_id,author_name,body,spoken,created_at)
      values(${messageId},${id},'student',${subjectId},'Nome privado','Texto privado original',false,${exact})`
      await current()
        .sql`insert into members.teacher_thread_staff_reads(thread_id,staff_user_id,read_at) values(${id},${staffId},${exact})`
      const page = await repo.preview(proof, { kind: 'start', limit: 2 }),
        row = page.candidates[0]
      if (!row) throw new Error('Fonte de teste ausente.')
      expect(row).toMatchObject({
        id,
        subjectId,
        historicalAccountId: null,
        audience: 'kids',
        messageCount: 1,
        staffReadCount: 1,
      })
      expect(row.sourceHash).toMatch(/^[a-f0-9]{64}$/)
      expect(JSON.stringify(page).includes('Texto privado')).toBe(false)
      expect(JSON.stringify(page).includes('Nome privado')).toBe(false)
      let hash = row.sourceHash
      for (const change of [
        () =>
          current()
            .sql`update members.teacher_messages set body='Texto privado editado' where id=${messageId}`,
        () =>
          current()
            .sql`update members.teacher_messages set created_at='2026-12-01T00:00:00.123457Z' where id=${messageId}`,
        () =>
          current()
            .sql`update members.teacher_messages set author_id=NULL,spoken=true where id=${messageId}`,
        () =>
          current()
            .sql`update members.teacher_thread_staff_reads set read_at='2026-12-01T00:00:00.123457Z' where thread_id=${id}`,
        () =>
          current()
            .sql`update members.teacher_threads set workflow_status='resolved' where id=${id}`,
        () =>
          current()
            .sql`update members.teacher_threads set teacher_last_read_at='2026-12-01T00:00:00.123457Z' where id=${id}`,
      ]) {
        await change()
        const updated = (await repo.preview(proof, { kind: 'start', limit: 2 })).candidates[0]
        if (!updated) throw new Error('Fonte desapareceu.')
        expect(updated.sourceHash).not.toBe(hash)
        hash = updated.sourceHash
      }
      expect(
        (await repo.preview(proof, { kind: 'start', limit: 2 })).candidates[0]?.sourceHash,
      ).toBe(hash)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, subjectId)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, id)),
      ).toHaveLength(0)
    })

    test('prévia histórica pagina limite capturado, sem apresentá-lo como snapshot congelado', async () => {
      const repo = new DrizzleConversationHistoryReader(current().db, clock),
        proof = { ...staffProof('manage'), role: 'admin' as const }
      for (const id of [
        '00000000-0000-0000-0000-000000000001',
        '00000000-0000-0000-0000-000000000002',
        '00000000-0000-0000-0000-000000000003',
      ])
        await current().db.insert(teacherThreads).values({
          id,
          userId: randomUUID(),
          accountId: null,
          audience: 'kids',
          contextType: 'general',
          contextRef: null,
          lastMessageAt: clock(),
          createdAt: clock(),
        })
      const first = await repo.preview(proof, { kind: 'start', limit: 1 })
      if (!first.upperBound || !first.cursor) throw new Error('Limite/cursor ausentes.')
      expect(first.done).toBe(false)
      const laterId = 'ffffffff-ffff-ffff-ffff-ffffffffffff'
      await current().db.insert(teacherThreads).values({
        id: laterId,
        userId: randomUUID(),
        accountId: null,
        audience: 'kids',
        contextType: 'general',
        contextRef: null,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      const second = await repo.preview(proof, {
        kind: 'continue',
        upperBound: first.upperBound,
        cursor: first.cursor,
        limit: 1,
      })
      expect(second.candidates.map((r) => r.id)).toEqual(['00000000-0000-0000-0000-000000000002'])
      const third = await repo.preview(proof, {
        kind: 'continue',
        upperBound: first.upperBound,
        cursor: second.cursor,
        limit: 1,
      })
      expect(third.candidates.map((r) => r.id)).toEqual(['00000000-0000-0000-0000-000000000003'])
      expect(third.done).toBe(true)
      expect(
        (await repo.preview(proof, { kind: 'start', limit: 10 })).candidates.map((r) => r.id),
      ).toContain(laterId)
      const firstId = first.candidates[0]?.id
      if (!firstId) throw new Error('Primeiro candidato ausente.')
      await current()
        .db.update(teacherThreads)
        .set({ title: 'Mudou após a primeira página' })
        .where(eq(teacherThreads.id, firstId))
      expect(
        (await repo.preview(proof, { kind: 'start', limit: 1 })).candidates[0]?.sourceHash,
      ).not.toBe(first.candidates[0]?.sourceHash)
    })

    test('prévia histórica exige administração e finalidade atuais e recusa ator cercado', async () => {
      const repo = new DrizzleConversationHistoryReader(current().db, clock),
        staff = staffProof('manage')
      expect(await rejected(() => repo.preview(staff, { kind: 'start', limit: 1 }))).toBeInstanceOf(
        ForbiddenError,
      )
      expect(
        await rejected(() =>
          repo.preview({ ...staffProof('read'), role: 'admin' }, { kind: 'start', limit: 1 }),
        ),
      ).toBeInstanceOf(ForbiddenError)
      const admin = { ...staff, role: 'superadmin' as const }
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: admin.request.actor.userId, createdAt: clock() })
      expect(await rejected(() => repo.preview(admin, { kind: 'start', limit: 1 }))).toBeInstanceOf(
        ForbiddenError,
      )
    })

    test('prévia histórica recusa prazo vencido e timeout real sem copiar ou classificar', async () => {
      await current().db.insert(teacherThreads).values({
        id: '00000000-0000-0000-0000-000000000001',
        userId: randomUUID(),
        accountId: null,
        audience: 'kids',
        contextType: 'general',
        contextRef: null,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      let calls = 0
      const proof = { ...staffProof('manage'), role: 'admin' as const },
        expired = new DrizzleConversationHistoryReader(
          current().db,
          () => new Date(base + (++calls < 5 ? 0 : 2000)),
        )
      expect(
        await rejected(() => expired.preview(proof, { kind: 'start', limit: 1 })),
      ).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      const repo = new DrizzleConversationHistoryReader(current().db, clock),
        locked = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(sql`lock table members.teacher_messages in access exclusive mode`)
        locked.resolve()
        await release.promise
      })
      await locked.promise
      const pending = rejectedOrNull(() =>
        repo.preview(
          { ...proof, validUntil: new Date(base + 250).toISOString() },
          { kind: 'start', limit: 1 },
        ),
      )
      try {
        await waitForDatabaseWait('relation')
        expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      } finally {
        release.resolve()
        await holder
        await pending
      }
      expect(await current().db.select().from(learningConversations)).toHaveLength(0)
    })

    async function historicalCaptureFixture() {
      const id = '00000000-0000-0000-0000-000000000001',
        userId = randomUUID()
      await current().db.insert(teacherThreads).values({
        id,
        userId,
        accountId: null,
        audience: 'kids',
        contextType: 'general',
        contextRef: null,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      const proof = { ...staffProof('manage'), role: 'admin' as const },
        command = {
          id: randomUUID(),
          after: null,
          limit: 2,
          reason: 'Conferir histórico com origem ausente.',
        },
        repo = new DrizzleConversationHistoryPlanRepository(current().db, clock)
      return { id, userId, proof, command, repo }
    }

    // Protocol fixture only: real Auth SQL producer is qualified in auth/tests/db.
    async function historicalClassificationFixture() {
      const captured = await historicalCaptureFixture(),
        plan = (await captured.repo.capture(captured.proof, captured.command)).plan,
        candidate = plan.candidates[0],
        creator = randomUUID()
      if (!candidate) throw new Error('Candidato ausente.')
      const records: HistoryIdentityRecord[] = [
        {
          id: captured.userId,
          account: {
            id: captured.userId,
            createdAt: '2026-11-29T00:00:00.000001Z',
            status: 'active',
            version: 0,
            removalMarked: false,
          },
          profile: {
            id: captured.userId,
            recordCreatorAccountId: creator,
            createdAt: '2026-11-29T00:00:00.000001Z',
            status: 'active',
            detailsVersion: 1,
          },
          creation: {
            profileId: captured.userId,
            creatorAccountId: creator,
            requestId: randomUUID(),
            createdAt: '2026-11-29T00:00:00.000001Z',
          },
        },
      ]
      const inspection: HistoryIdentityInspection = {
        request: { actor: captured.proof.request.actor, ids: [captured.userId] },
        operator: captured.proof,
        records,
        snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
      }
      const command: ClassifyConversationHistory = {
        id: randomUUID(),
        planId: plan.id,
        conversationId: captured.id,
        subjectId: captured.userId,
        expectedPlanHash: plan.sourceHash,
        expectedSourceHash: candidate.sourceHash,
        expectedIdentityHash: inspection.snapshotHash,
        replaces: null,
        reason: 'Histórico pessoal conferido com as fontes originais.',
        decision: {
          state: 'classified',
          basis: 'reviewed_personal_history',
          subjectKind: 'learner_profile',
        },
      }
      return {
        ...captured,
        creator,
        inspection,
        classificationCommand: command,
        classifier: new DrizzleConversationHistoryClassificationRepository(current().db, clock),
      }
    }
    function rehashInspection(input: HistoryIdentityInspection): HistoryIdentityInspection {
      return { ...input, snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(input.records)) }
    }

    async function sourceFreezeFixture() {
      const f = await historicalCaptureFixture(),
        freezeCommand: FreezeConversationSource = {
          id: randomUUID(),
          action: 'freeze',
          expectedVersion: 0,
          reason: 'Pausa revisada para preservar a fonte durante a importação.',
        }
      return {
        ...f,
        freezeCommand,
        control: new DrizzleConversationSourceControlRepository(current().db, clock),
        legacy: new DrizzleTeacherThreadRepository(current().db),
      }
    }

    test('pausa da fonte preserva uso legacy inicial e bloqueia mensagens, workflow, leituras e SQL direto após freeze', async () => {
      const f = await sourceFreezeFixture(),
        staffId = randomUUID()
      await f.legacy.appendMessage({
        threadId: f.id,
        authorRole: 'student',
        authorId: f.userId,
        authorName: 'Aluno',
        body: 'Mensagem anterior à pausa',
        now: clock(),
      })
      await f.legacy.markReadByTeacher(f.id, staffId)
      expect(await f.legacy.findById(f.id)).toMatchObject({ workflowStatus: 'waiting_teacher' })
      const receipt = await f.control.freeze(f.proof, f.freezeCommand)
      expect(receipt).toMatchObject({
        state: 'recorded',
        source: { mode: 'frozen', version: 1, operationId: f.freezeCommand.id },
      })
      for (const action of [
        () =>
          f.legacy.appendMessage({
            threadId: f.id,
            authorRole: 'student',
            authorId: f.userId,
            authorName: 'Aluno',
            body: 'Não deve ser gravada',
            now: clock(),
          }),
        () =>
          f.legacy.ensureThread({
            userId: f.userId,
            accountId: null,
            audience: 'kids',
            contextType: 'general',
            contextRef: null,
            now: clock(),
          }),
        () => f.legacy.setWorkflowStatus(f.id, 'resolved'),
        () => f.legacy.markReadByStudent(f.id, f.userId, 'kids'),
        () => f.legacy.markReadByTeacher(f.id, staffId),
        () => f.legacy.markAllReadByTeacher(randomUUID(), { userIds: [f.userId] }),
      ])
        expect(await rejected(action)).toBeInstanceOf(ConversationSourceUnavailableError)
      for (const action of [
        () =>
          current()
            .sql`update members.teacher_threads set title='Alteração direta' where id=${f.id}`,
        () => current().sql`delete from members.teacher_messages where thread_id=${f.id}`,
        () => current().sql`truncate members.teacher_messages`,
        () =>
          current()
            .sql`insert into members.teacher_thread_staff_reads(thread_id,staff_user_id,read_at) values(${f.id},${randomUUID()},${clock().toISOString()})`,
      ])
        expect(sqlFailureMatches(await rejected(action), ['PZ001'])).toBe(true)
      expect((await f.legacy.listMessages(f.id)).messages).toHaveLength(1)
      expect(await f.legacy.findById(f.id)).toMatchObject({
        workflowStatus: 'waiting_teacher',
        title: null,
      })
    })

    test('pausa da fonte serializa nonce, conserva SID original e exige corpo, versão e operador corretos', async () => {
      const f = await sourceFreezeFixture(),
        results = await Promise.all([
          f.control.freeze(f.proof, f.freezeCommand),
          f.control.freeze(f.proof, f.freezeCommand),
        ])
      expect(results.map((row) => row.state).sort()).toEqual(['recorded', 'replayed'])
      const renewed = {
        ...f.proof,
        request: {
          ...f.proof.request,
          actor: { ...f.proof.request.actor, sessionId: randomUUID() },
        },
      }
      expect(await f.control.freeze(renewed, f.freezeCommand)).toMatchObject({
        state: 'replayed',
        source: { mode: 'frozen', version: 1 },
      })
      for (const command of [
        { ...f.freezeCommand, reason: 'Outro motivo exige uma operação distinta e nova revisão.' },
        { ...f.freezeCommand, expectedVersion: 1 },
        { ...f.freezeCommand, id: randomUUID() },
      ])
        expect(await rejected(() => f.control.freeze(renewed, command))).toBeInstanceOf(
          ConversationSourceConflictError,
        )
      expect(
        await rejected(() =>
          f.control.freeze({ ...staffProof('manage'), role: 'admin' }, f.freezeCommand),
        ),
      ).toBeInstanceOf(ConversationSourceConflictError)
      expect(await current().db.select().from(conversationSourceOperations)).toMatchObject([
        { actorSessionSnapshotId: f.proof.request.actor.sessionId },
      ])
    })

    test('pausa da fonte espera escritor iniciado e recusa escritor que aguardou a transição', async () => {
      const f = await sourceFreezeFixture(),
        entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        messageId = randomUUID(),
        holder = current().db.transaction(async (tx) => {
          await tx.execute(
            sql`insert into members.teacher_messages(id,thread_id,author_role,body,created_at) values(${messageId}::uuid,${f.id}::uuid,'student','Escritor já iniciado',${clock().toISOString()}::timestamptz)`,
          )
          entered.resolve()
          await release.promise
        })
      await entered.promise
      const freeze = f.control.freeze(f.proof, f.freezeCommand),
        observed = freeze.then(
          (value) => ({ value }),
          (error: unknown) => ({ error }),
        )
      let waiter: Promise<unknown> | undefined
      try {
        await waitForDatabaseWait()
        waiter = rejectedOrNull(() =>
          f.legacy.appendMessage({
            threadId: f.id,
            authorRole: 'student',
            authorId: f.userId,
            authorName: null,
            body: 'Escritor aguardando a pausa',
            now: clock(),
          }),
        )
        release.resolve()
        expect(await observed).toMatchObject({ value: { source: { mode: 'frozen' } } })
        expect(await waiter).toBeInstanceOf(ConversationSourceUnavailableError)
      } finally {
        release.resolve()
        await holder
        await observed
        await waiter
      }
      expect((await f.legacy.listMessages(f.id)).messages.map((row) => row.id)).toEqual([messageId])
    })

    test('pausa da fonte não permite que REPEATABLE READ anterior ignore o controle atualizado', async () => {
      const f = await sourceFreezeFixture(),
        entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        stale = current().db.transaction(
          async (tx) => {
            await tx.select().from(conversationSourceControls)
            entered.resolve()
            await release.promise
            await tx.execute(
              sql`insert into members.teacher_messages(id,thread_id,author_role,body,created_at) values(${randomUUID()}::uuid,${f.id}::uuid,'student','Snapshot antigo não pode escrever',${clock().toISOString()}::timestamptz)`,
            )
          },
          { isolationLevel: 'repeatable read' },
        ),
        failure = stale.then(
          () => null,
          (error: unknown) => error,
        )
      await entered.promise
      try {
        await f.control.freeze(f.proof, f.freezeCommand)
        release.resolve()
        expect(sqlFailureMatches(await failure, ['40001'])).toBe(true)
      } finally {
        release.resolve()
        await failure
      }
      expect((await f.legacy.listMessages(f.id)).messages).toHaveLength(0)
    })

    test('pausa da fonte falha fechada se o controle obrigatório desaparece', async () => {
      const f = await sourceFreezeFixture()
      await current().db.delete(conversationSourceControls)
      try {
        expect(await rejected(() => f.legacy.setWorkflowStatus(f.id, 'resolved'))).toBeInstanceOf(
          ConversationSourceUnavailableError,
        )
        expect(await rejected(() => f.control.freeze(f.proof, f.freezeCommand))).toBeInstanceOf(
          ConversationSourceUnavailableError,
        )
        expect(await current().db.select().from(conversationSourceOperations)).toHaveLength(0)
      } finally {
        await current().db.insert(conversationSourceControls).values({
          source: 'teacher-conversations-v1',
          mode: 'legacy',
          version: 0,
          operationId: null,
        })
      }
    })

    test('pausa da fonte desfaz operação e estado se a autorização expira durante INSERT', async () => {
      const f = await sourceFreezeFixture(),
        entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      let time = base
      const repo = new DrizzleConversationSourceControlRepository(
        current().db,
        () => new Date(time),
      )
      await current().db.execute(
        sql`create function members.test_expire_source_freeze() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:source-freeze-expiry',0)); return NEW; end $$`,
      )
      await current().db.execute(
        sql`create trigger test_expire_source_freeze before insert on members.conversation_source_operations for each row execute function members.test_expire_source_freeze()`,
      )
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('storage-test:source-freeze-expiry',0))`,
        )
        entered.resolve()
        await release.promise
      })
      await entered.promise
      const pending = rejectedOrNull(() => repo.freeze(f.proof, f.freezeCommand))
      try {
        await waitForDatabaseWait()
        time = base + 2000
        f.proof.validUntil = new Date(base + 4000).toISOString()
        f.freezeCommand.reason = 'Motivo alterado não amplia a autorização capturada.'
        release.resolve()
        expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      } finally {
        release.resolve()
        await holder
        await pending
        await current().db.execute(
          sql`drop trigger test_expire_source_freeze on members.conversation_source_operations`,
        )
        await current().db.execute(sql`drop function members.test_expire_source_freeze()`)
      }
      expect(await current().db.select().from(conversationSourceOperations)).toHaveLength(0)
      expect(await current().db.select().from(conversationSourceControls)).toMatchObject([
        { mode: 'legacy', version: 0, operationId: null },
      ])
      await f.legacy.setWorkflowStatus(f.id, 'resolved')
      expect(await f.legacy.findById(f.id)).toMatchObject({ workflowStatus: 'resolved' })
    })

    test('pausa da fonte mantém destinatário pending e faz rollback integral da purga antiga', async () => {
      const f = await sourceFreezeFixture(),
        broadcast = new DrizzleTeacherBroadcastRepository(current().db),
        broadcastId = randomUUID(),
        authorId = randomUUID()
      ownedBroadcastIds.add(broadcastId)
      await broadcast.create(
        {
          id: broadcastId,
          authorId,
          authorName: 'Equipe',
          audience: { kind: 'student', profileId: f.userId },
          title: 'Recado',
          body: 'Envio aguardando',
          createdAt: clock(),
        },
        [
          {
            profileId: f.userId,
            accountId: f.userId,
            name: 'Aluno',
            accountName: 'Responsável',
            accountEmail: 'fixture@example.test',
          },
        ],
      )
      expect(await broadcast.confirm(broadcastId, authorId, clock())).toBe(true)
      await current()
        .db.insert(profilePreferences)
        .values({ userId: f.userId, accountId: f.userId, palette: 'orange', updatedAt: clock() })
      await f.control.freeze(f.proof, f.freezeCommand)
      expect(await rejected(() => broadcast.deliverBatch(clock(), 1))).toBeInstanceOf(
        ConversationSourceUnavailableError,
      )
      expect(
        await current()
          .db.select()
          .from(teacherBroadcastRecipients)
          .where(eq(teacherBroadcastRecipients.broadcastId, broadcastId)),
      ).toMatchObject([{ status: 'pending', deliveredAt: null }])
      expect(
        await rejected(() =>
          new DrizzleUserDataPurgeRepository(current().db).purgeForUser({
            accountId: f.userId,
            userIds: [f.userId],
            cleanup: {
              id: randomUUID(),
              prefixes: ['fixture/'],
              createdAt: clock(),
              notBefore: clock(),
            },
          }),
        ),
      ).toBeInstanceOf(ConversationSourceUnavailableError)
      expect(
        await current()
          .db.select()
          .from(profilePreferences)
          .where(eq(profilePreferences.userId, f.userId)),
      ).toMatchObject([{ palette: 'orange' }])
      expect(
        await current()
          .db.select()
          .from(accountDeletionFences)
          .where(eq(accountDeletionFences.accountId, f.userId)),
      ).toHaveLength(0)
      expect(await f.legacy.findById(f.id)).toMatchObject({ id: f.id })
      expect(
        await current()
          .db.select()
          .from(teacherBroadcastRecipients)
          .where(eq(teacherBroadcastRecipients.broadcastId, broadcastId)),
      ).toHaveLength(1)
    })

    test('pausa da fonte tem timeout real durante drenagem sem alterar o estado inicial', async () => {
      const f = await sourceFreezeFixture(),
        entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        holder = current().db.transaction(async (tx) => {
          await tx.execute(
            sql`update members.teacher_threads set title='Escritor lento' where id=${f.id}::uuid`,
          )
          entered.resolve()
          await release.promise
        })
      await entered.promise
      const pending = rejectedOrNull(() =>
        f.control.freeze(
          { ...f.proof, validUntil: new Date(base + 250).toISOString() },
          f.freezeCommand,
        ),
      )
      try {
        await waitForDatabaseWait()
        expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      } finally {
        release.resolve()
        await holder
        await pending
      }
      expect(await current().db.select().from(conversationSourceOperations)).toHaveLength(0)
      expect(await current().db.select().from(conversationSourceControls)).toMatchObject([
        { mode: 'legacy', version: 0 },
      ])
    })

    async function historicalCaseFixture() {
      const f = await historicalClassificationFixture(),
        firstId = randomUUID(),
        secondId = randomUUID(),
        staffId = randomUUID()
      await current()
        .sql`insert into members.teacher_messages(id,thread_id,author_role,author_id,author_name,body,spoken,created_at)
        values(${firstId},${f.id},'student',${f.userId},'Aluno privado','Pergunta privada',true,'2026-12-01T00:00:00.123456Z'),
              (${secondId},${f.id},'teacher',${staffId},'Equipe privada','Resposta privada',false,'2026-12-01T00:00:00.123457Z')`
      await current()
        .sql`insert into members.teacher_thread_staff_reads(thread_id,staff_user_id,read_at)
        values(${f.id},${staffId},'2026-12-01T00:00:00.123456Z')`
      const plan = (await f.repo.capture(f.proof, { ...f.command, id: randomUUID() })).plan,
        candidate = plan.candidates[0]
      if (!candidate) throw new Error('Caso ausente.')
      const query: ConversationHistoryCaseQuery = {
        planId: plan.id,
        conversationId: f.id,
        subjectId: f.userId,
        expectedPlanHash: plan.sourceHash,
        expectedSourceHash: candidate.sourceHash,
        limit: 1,
      }
      return {
        ...f,
        firstId,
        secondId,
        staffId,
        query,
        reader: new DrizzleConversationHistoryCaseReader(current().db, clock),
      }
    }

    async function historicalBackupFixture(
      freeze = true,
      subjectKind: 'adult_account' | 'learner_profile' = 'learner_profile',
    ) {
      const f = await historicalCaseFixture(),
        classification: ClassifyConversationHistory = {
          ...f.classificationCommand,
          planId: f.query.planId,
          expectedPlanHash: f.query.expectedPlanHash,
          expectedSourceHash: f.query.expectedSourceHash,
          decision: { state: 'classified', basis: 'reviewed_personal_history', subjectKind },
        }
      await f.classifier.classify(f.inspection, classification)
      if (freeze)
        await new DrizzleConversationSourceControlRepository(current().db, clock).freeze(f.proof, {
          id: randomUUID(),
          action: 'freeze',
          expectedVersion: 0,
          reason: 'Pausa para copiar a fonte revisada com retenção limitada.',
        })
      const backupCommand: BackupConversationHistory = {
        id: randomUUID(),
        planId: f.query.planId,
        conversationId: f.id,
        subjectId: f.userId,
        classificationId: classification.id,
        expectedPlanHash: f.query.expectedPlanHash,
        expectedSourceHash: f.query.expectedSourceHash,
        expectedFreezeVersion: 1,
        retentionDays: 1,
        reason: 'Cópia privada de migração com revisão explícita da fonte.',
      }
      return {
        ...f,
        backupCommand,
        backup: new DrizzleConversationHistoryBackupRepository(current().db, clock),
      }
    }
    function renewedHistoryInspection(inspection: HistoryIdentityInspection, time: number) {
      const actor = { ...inspection.request.actor, sessionId: randomUUID() }
      return {
        ...inspection,
        request: { actor, ids: inspection.request.ids },
        operator: {
          ...inspection.operator,
          request: { actor, action: 'manage' as const },
          checkedAt: new Date(time).toISOString(),
          validUntil: new Date(time + 2000).toISOString(),
        },
      }
    }

    async function historicalImportFixture(
      options: {
        subjectKind?: 'adult_account' | 'learner_profile'
        setup?: (fixture: Awaited<ReturnType<typeof historicalCaseFixture>>) => Promise<void>
      } = {},
    ) {
      const f = await historicalCaseFixture()
      await options.setup?.(f)
      const plan = (await f.repo.capture(f.proof, { ...f.command, id: randomUUID() })).plan,
        candidate = plan.candidates[0]
      if (!candidate) throw new Error('Fonte de importação ausente.')
      const classification: ClassifyConversationHistory = {
        ...f.classificationCommand,
        planId: plan.id,
        expectedPlanHash: plan.sourceHash,
        expectedSourceHash: candidate.sourceHash,
        decision: {
          state: 'classified',
          basis: 'reviewed_personal_history',
          subjectKind: options.subjectKind ?? 'learner_profile',
        },
      }
      await f.classifier.classify(f.inspection, classification)
      await new DrizzleConversationSourceControlRepository(current().db, clock).freeze(f.proof, {
        id: randomUUID(),
        action: 'freeze',
        expectedVersion: 0,
        reason: 'Pausa revisada antes do ensaio de importação transacional.',
      })
      const backupCommand: BackupConversationHistory = {
        id: randomUUID(),
        planId: plan.id,
        conversationId: f.id,
        subjectId: f.userId,
        classificationId: classification.id,
        expectedPlanHash: plan.sourceHash,
        expectedSourceHash: candidate.sourceHash,
        expectedFreezeVersion: 1,
        retentionDays: 1,
        reason: 'Backup privado anterior ao ensaio de importação da conversa.',
      }
      await new DrizzleConversationHistoryBackupRepository(current().db, clock).create(
        f.inspection,
        backupCommand,
      )
      const importCommand: ImportConversationHistory = {
        id: randomUUID(),
        planId: plan.id,
        conversationId: f.id,
        subjectId: f.userId,
        classificationId: classification.id,
        backupId: backupCommand.id,
        expectedPlanHash: plan.sourceHash,
        expectedSourceHash: candidate.sourceHash,
        expectedFreezeVersion: 1,
        reason: 'Importação transacional da conversa revisada e protegida.',
      }
      return {
        ...f,
        classification,
        backupCommand,
        importCommand,
        importer: new DrizzleConversationHistoryImportRepository(current().db, clock),
      }
    }
    function importedLearnerContext(f: {
      userId: string
      creator: string
    }): AccountSessionLearningStorageContext {
      const original = child().scope
      return {
        ...original,
        scope: {
          ...original.scope,
          actor: { ...original.scope.actor, profileId: f.userId },
          verifiedActor: { ...original.scope.verifiedActor, effectiveProfileId: f.userId },
          identity: {
            kind: 'learner_profile',
            profileId: f.userId,
            creatorAccountSnapshotId: f.creator,
          },
        },
      }
    }

    async function activateReviewedHistory(f: Awaited<ReturnType<typeof historicalImportFixture>>) {
      return new DrizzleConversationSourceActivationRepository(current().db, clock).activate(
        f.proof,
        {
          id: randomUUID(),
          action: 'activate',
          expectedVersion: 1,
          plans: [
            { planId: f.importCommand.planId, expectedPlanHash: f.importCommand.expectedPlanHash },
          ],
          reason:
            'Ativar somente a coorte capturada, classificada, protegida e importada desta fixture.',
        },
      )
    }

    function reconciliationFixture(f: Awaited<ReturnType<typeof historicalImportFixture>>) {
      return {
        reader: new DrizzleConversationHistoryReconciliationReader(current().db, clock),
        proof: f.inspection.operator,
        query: {
          planId: f.importCommand.planId,
          expectedPlanHash: f.importCommand.expectedPlanHash,
          expectedFreezeVersion: 1,
        },
      }
    }

    test('reconciliação histórica compara transformação independente e retorna só diagnóstico sem conteúdo ou efeitos', async () => {
      const f = await historicalImportFixture({
        setup: async (seed) => {
          await current()
            .sql`update members.teacher_messages set created_at='2026-12-01T00:00:00.123456Z',author_id=NULL where thread_id=${seed.id}`
          await current()
            .sql`update members.teacher_threads set student_last_read_at='2026-12-01T00:00:00.123456Z',teacher_last_read_at='2026-12-01T00:00:00.999999Z' where id=${seed.id}`
        },
      })
      await f.importer.import(f.inspection, f.importCommand)
      const g = reconciliationFixture(f),
        before = await current()
          .sql`select to_jsonb(c) as document from members.learning_conversations c where id=${f.id}`,
        result = await g.reader.read(g.proof, g.query)
      expect(result).toMatchObject({
        cohortMatches: true,
        wholeSourceMatches: true,
        activationAllowed: false,
        range: { after: null, through: f.id, uncapturedIds: [], hasMore: false },
        items: [{ conversationId: f.id, issues: [], messageCount: 2, staffReadCount: 1 }],
      })
      expect(result.items[0]?.expectedTargetHash).toBe(result.items[0]?.recordedTargetHash)
      expect(result.items[0]?.currentTargetHash).toBe(result.items[0]?.recordedTargetHash)
      expect(
        await current()
          .sql`select to_jsonb(c) as document from members.learning_conversations c where id=${f.id}`,
      ).toEqual(before)
      for (const secret of [
        'Texto privado',
        'Nome privado',
        f.proof.request.actor.sessionId,
        'identityRecords',
        'payload',
      ])
        expect(JSON.stringify(result).includes(secret)).toBe(false)
    })

    test('reconciliação histórica bloqueia item aprovado ainda não importado e captura incompleta não vira cobertura total', async () => {
      const f = await historicalImportFixture(),
        g = reconciliationFixture(f),
        result = await g.reader.read(g.proof, g.query)
      expect(result).toMatchObject({
        cohortMatches: false,
        wholeSourceMatches: false,
        activationAllowed: false,
        items: [{ issues: ['import_missing'] }],
      })
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toHaveLength(0)
      expect(
        await rejected(() =>
          g.reader.read(g.proof, { ...g.query, expectedPlanHash: '0'.repeat(64) }),
        ),
      ).toBeInstanceOf(HistoryClassificationConflictError)
    })

    test('reconciliação histórica detecta conteúdo e contagens alterados sem mudar o ACK da importação', async () => {
      const f = await historicalImportFixture()
      await f.importer.import(f.inspection, f.importCommand)
      const g = reconciliationFixture(f)
      await current()
        .sql`update members.learning_conversation_messages set body='Alteração posterior' where id=${f.firstId}`
      expect((await g.reader.read(g.proof, g.query)).items[0]?.issues).toEqual([
        'target_changed',
        'transformation_mismatch',
      ])
      expect(await f.importer.import(f.inspection, f.importCommand)).toMatchObject({
        state: 'replayed',
      })
      await current().sql`delete from members.learning_conversation_messages where id=${f.firstId}`
      expect((await g.reader.read(g.proof, g.query)).items[0]?.issues).toContain('counts_mismatch')
    })

    test('reconciliação histórica não confia só no baseline regravado de um destino incorreto', async () => {
      const f = await historicalImportFixture()
      await f.importer.import(f.inspection, f.importCommand)
      await current()
        .sql`update members.learning_conversations set title='Título copiado incorretamente' where id=${f.id}`
      await current().db.transaction(async (tx) => {
        // O importador e o reconciliador serializam os horários em UTC, inclusive em bancos com fuso local.
        await tx.execute(sql`set local time zone 'UTC'`)
        const hash = await readConversationHistoryTargetHash(tx, f.id)
        if (!hash) throw new Error('Destino ausente.')
        const [row] = await tx
          .select()
          .from(conversationHistoryImports)
          .where(eq(conversationHistoryImports.id, f.importCommand.id))
        if (!row) throw new Error('Recibo ausente.')
        const changed = { ...row, targetHash: hash }
        await tx
          .update(conversationHistoryImports)
          .set({ targetHash: hash, resultHash: conversationImportResultHash(changed) })
          .where(eq(conversationHistoryImports.id, row.id))
      })
      const g = reconciliationFixture(f),
        result = await g.reader.read(g.proof, g.query)
      expect(result.cohortMatches).toBe(false)
      expect(result.items[0]?.issues).toEqual(['transformation_mismatch'])
    })

    test('reconciliação histórica não ressuscita destino eliminado nem ignora perfil terminal ou versão incorreta', async () => {
      const f = await historicalImportFixture()
      await f.importer.import(f.inspection, f.importCommand)
      const g = reconciliationFixture(f)
      await current()
        .db.update(canonicalLearnerProfiles)
        .set({ deletedAt: clock() })
        .where(eq(canonicalLearnerProfiles.profileId, f.userId))
      await current().db.delete(learningConversations).where(eq(learningConversations.id, f.id))
      const result = await g.reader.read(g.proof, { ...g.query, expectedFreezeVersion: 2 })
      expect(result.cohortMatches).toBe(false)
      expect(result.items[0]?.issues).toEqual([
        'freeze_version_changed',
        'identity_unavailable',
        'target_missing',
        'transformation_mismatch',
        'counts_mismatch',
      ])
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toHaveLength(0)
    })

    test('reconciliação histórica exige backup retido antes do corte sem renovar TTL ou invalidar recibo antigo', async () => {
      const f = await historicalImportFixture()
      await f.importer.import(f.inspection, f.importCommand)
      const g = reconciliationFixture(f),
        time = base + 86_400_000,
        proof = renewedHistoryInspection(f.inspection, time).operator,
        reader = new DrizzleConversationHistoryReconciliationReader(
          current().db,
          () => new Date(time),
        )
      expect((await reader.read(proof, g.query)).items[0]?.issues).toEqual(['backup_unavailable'])
      await new DrizzleConversationHistoryBackupRetention(
        current().db,
        () => new Date(time),
      ).expire(10)
      expect((await reader.read(proof, g.query)).items[0]?.issues).toEqual(['backup_unavailable'])
      expect(
        await new DrizzleConversationHistoryImportRepository(
          current().db,
          () => new Date(time),
        ).import(renewedHistoryInspection(f.inspection, time), f.importCommand),
      ).toMatchObject({ state: 'replayed' })
    })

    test('reconciliação histórica distingue revisão pendente, fonte alterada e fonte ausente sem criar identidade', async () => {
      const f = await historicalCaseFixture(),
        query = {
          planId: f.query.planId,
          expectedPlanHash: f.query.expectedPlanHash,
          expectedFreezeVersion: 1,
        },
        reader = new DrizzleConversationHistoryReconciliationReader(current().db, clock)
      expect((await reader.read(f.inspection.operator, query)).items[0]?.issues).toEqual([
        'review_missing',
        'import_missing',
      ])
      await f.classifier.classify(f.inspection, {
        ...f.classificationCommand,
        planId: query.planId,
        expectedPlanHash: query.expectedPlanHash,
        expectedSourceHash: f.query.expectedSourceHash,
        decision: { state: 'needs_review' },
      })
      await current()
        .sql`update members.teacher_messages set body='Fonte editada depois da captura' where id=${f.firstId}`
      expect((await reader.read(f.inspection.operator, query)).items[0]?.issues).toEqual([
        'source_changed',
        'review_required',
        'import_missing',
      ])
      await current().sql`delete from members.teacher_threads where id=${f.id}`
      expect((await reader.read(f.inspection.operator, query)).items[0]?.issues).toEqual([
        'source_missing',
        'review_required',
        'import_missing',
      ])
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
    })

    test('reconciliação histórica detecta fonte extra no intervalo e cauda fora dele', async () => {
      const f = await historicalCaseFixture(),
        extra = '00000000-0000-0000-0000-000000000002',
        reader = new DrizzleConversationHistoryReconciliationReader(current().db, clock),
        query = {
          planId: f.query.planId,
          expectedPlanHash: f.query.expectedPlanHash,
          expectedFreezeVersion: 1,
        }
      await current()
        .sql`insert into members.teacher_threads(id,user_id,audience,context_type,created_at,last_message_at) values(${extra},${f.userId},'kids','general',${clock().toISOString()},${clock().toISOString()})`
      expect((await reader.read(f.inspection.operator, query)).range).toMatchObject({
        uncapturedIds: [],
        hasMore: true,
      })
      // Capture the two rows, then insert a third reference within the captured interval.
      const plan = (await f.repo.capture(f.proof, { ...f.command, id: randomUUID(), limit: 2 }))
          .plan,
        within = '00000000-0000-0000-0000-000000000000'
      try {
        await current()
          .sql`insert into members.teacher_threads(id,user_id,audience,context_type,created_at,last_message_at) values(${within},${f.userId},'kids','general',${clock().toISOString()},${clock().toISOString()})`
        expect(
          (
            await reader.read(f.inspection.operator, {
              ...query,
              planId: plan.id,
              expectedPlanHash: plan.sourceHash,
            })
          ).range,
        ).toMatchObject({ uncapturedIds: [within], hasMore: false })
      } finally {
        await current().sql`delete from members.teacher_threads where id=${within}`
      }
    })

    test('reconciliação histórica de captura vazia verifica cauda e modo frozen sem ativar nada', async () => {
      const f = await historicalCaseFixture(),
        after = 'ffffffff-ffff-ffff-ffff-fffffffffffe',
        plan = (await f.repo.capture(f.proof, { ...f.command, id: randomUUID(), after })).plan,
        query = { planId: plan.id, expectedPlanHash: plan.sourceHash, expectedFreezeVersion: 1 },
        reader = new DrizzleConversationHistoryReconciliationReader(current().db, clock)
      expect(await reader.read(f.inspection.operator, query)).toMatchObject({
        cohortMatches: false,
        wholeSourceMatches: false,
        range: { through: null, hasMore: false },
      })
      await new DrizzleConversationSourceControlRepository(current().db, clock).freeze(f.proof, {
        id: randomUUID(),
        action: 'freeze',
        expectedVersion: 0,
        reason: 'Pausa antes da conferência da cauda vazia capturada.',
      })
      expect(await reader.read(f.inspection.operator, query)).toMatchObject({
        cohortMatches: true,
        wholeSourceMatches: false,
        activationAllowed: false,
      })
    })

    test('reconciliação histórica exige administração atual, finalidade e cerca do operador', async () => {
      const f = await historicalImportFixture(),
        g = reconciliationFixture(f)
      expect(
        await rejected(() => g.reader.read({ ...g.proof, role: 'staff' }, g.query)),
      ).toBeInstanceOf(ForbiddenError)
      expect(
        await rejected(() =>
          g.reader.read({ ...g.proof, request: { ...g.proof.request, action: 'read' } }, g.query),
        ),
      ).toBeInstanceOf(ForbiddenError)
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: g.proof.request.actor.userId, createdAt: clock() })
      expect(await rejected(() => g.reader.read(g.proof, g.query))).toBeInstanceOf(ForbiddenError)
    })

    test('reconciliação histórica mantém timeout SQL e prazo da autoridade até terminar projeção', async () => {
      const f = await historicalImportFixture(),
        g = reconciliationFixture(f)
      let calls = 0
      const expired = new DrizzleConversationHistoryReconciliationReader(
        current().db,
        () => new Date(base + (++calls < 5 ? 0 : 2000)),
      )
      expect(await rejected(() => expired.read(g.proof, g.query))).toBeInstanceOf(
        StaffConversationAuthorityUnavailableError,
      )
      const locked = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        holder = current().db.transaction(async (tx) => {
          await tx.execute(sql`lock table members.teacher_messages in access exclusive mode`)
          locked.resolve()
          await release.promise
        })
      await locked.promise
      try {
        const error = await rejected(() =>
          g.reader.read({ ...g.proof, validUntil: new Date(base + 250).toISOString() }, g.query),
        )
        expect(error).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      } finally {
        release.resolve()
        await holder
      }
    })

    test('reconciliação histórica recusa recibo adulterado sem recalcular o efeito para aceitar divergência', async () => {
      const f = await historicalImportFixture()
      await f.importer.import(f.inspection, f.importCommand)
      const g = reconciliationFixture(f)
      await current()
        .db.update(conversationHistoryImports)
        .set({ targetHash: '0'.repeat(64) })
        .where(eq(conversationHistoryImports.id, f.importCommand.id))
      expect(await rejected(() => g.reader.read(g.proof, g.query))).toBeInstanceOf(
        ConversationHistoryImportConflictError,
      )
    })

    test('reconciliação histórica separa conta adulta e criança UUIDigual sem usar cerca do criador para negar criança', async () => {
      const f = await historicalImportFixture()
      await f.importer.import(f.inspection, f.importCommand)
      const g = reconciliationFixture(f)
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.creator, createdAt: clock() })
      expect((await g.reader.read(g.proof, g.query)).cohortMatches).toBe(true)
      // The child UUID also names an account; its account fence does not erase the child.
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.userId, createdAt: clock() })
      expect((await g.reader.read(g.proof, g.query)).items[0]?.issues).toEqual([])
    })

    test('reconciliação histórica de adulto verifica cerca adulta mesmo que o perfil infantil coexistente esteja ativo', async () => {
      const f = await historicalImportFixture({ subjectKind: 'adult_account' })
      await f.importer.import(f.inspection, f.importCommand)
      const g = reconciliationFixture(f)
      expect((await g.reader.read(g.proof, g.query)).cohortMatches).toBe(true)
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.userId, createdAt: clock() })
      expect((await g.reader.read(g.proof, g.query)).items[0]?.issues).toEqual([
        'identity_unavailable',
      ])
    })

    test('reconciliação histórica descreve um único snapshot mesmo com mudança concorrente do destino', async () => {
      const f = await historicalImportFixture()
      await f.importer.import(f.inspection, f.importCommand)
      const g = reconciliationFixture(f),
        db = current().db,
        snapshotDb = new Proxy(db, {
          get(target, property, receiver) {
            if (property === 'transaction')
              return (
                work: Parameters<typeof db.transaction>[0],
                options: Parameters<typeof db.transaction>[1],
              ) =>
                target.transaction(async (tx) => {
                  await tx.execute(sql`select count(*) from members.learning_conversations`)
                  await current()
                    .sql`update members.learning_conversations set title='Mudança concorrente' where id=${f.id}`
                  return work(tx)
                }, options)
            return Reflect.get(target, property, receiver)
          },
        }),
        reader = new DrizzleConversationHistoryReconciliationReader(snapshotDb, clock)
      expect((await reader.read(g.proof, g.query)).cohortMatches).toBe(true)
      expect((await g.reader.read(g.proof, g.query)).items[0]?.issues).toEqual([
        'target_changed',
        'transformation_mismatch',
      ])
    })

    test('reconciliação histórica conserva conversa vazia sem fabricar mensagens ou leitores', async () => {
      const f = await historicalImportFixture({
        setup: async (seed) => {
          await current().sql`delete from members.teacher_messages where thread_id=${seed.id}`
          await current()
            .sql`delete from members.teacher_thread_staff_reads where thread_id=${seed.id}`
          await current()
            .sql`update members.teacher_threads set student_last_read_at=NULL,teacher_last_read_at=NULL where id=${seed.id}`
        },
      })
      await f.importer.import(f.inspection, f.importCommand)
      const g = reconciliationFixture(f)
      expect(await g.reader.read(g.proof, g.query)).toMatchObject({
        cohortMatches: true,
        wholeSourceMatches: true,
        items: [{ issues: [], messageCount: 0, staffReadCount: 0 }],
      })
    })

    test('reconciliação histórica limita referências extras e sinaliza truncamento sem ocultar cobertura incompleta', async () => {
      const f = await historicalCaseFixture(),
        plan = (
          await f.repo.capture(f.proof, {
            ...f.command,
            id: randomUUID(),
            after: '00000000-0000-0000-0000-000000000003',
          })
        ).plan,
        reader = new DrizzleConversationHistoryReconciliationReader(current().db, clock)
      try {
        await current()
          .sql`insert into members.teacher_threads(id,user_id,audience,context_type,created_at,last_message_at)
          select (lpad(to_hex(g),8,'0')||'-0000-4000-8000-000000000000')::uuid,${f.userId}::uuid,'kids','general',${clock().toISOString()}::timestamptz,${clock().toISOString()}::timestamptz from generate_series(1,210) g`
        const result = await reader.read(f.inspection.operator, {
          planId: plan.id,
          expectedPlanHash: plan.sourceHash,
          expectedFreezeVersion: 1,
        })
        expect(result.range.uncapturedIds).toHaveLength(201)
        expect(result).toMatchObject({
          cohortMatches: false,
          wholeSourceMatches: false,
          range: { hasMore: true, uncapturedTruncated: true },
        })
      } finally {
        await current()
          .sql`delete from members.teacher_threads where id in(select(lpad(to_hex(g),8,'0')||'-0000-4000-8000-000000000000')::uuid from generate_series(1,210) g)`
      }
    })

    test('importação histórica preserva IDs, microssegundos, autoria NULL e cortes temporais de leitura', async () => {
      const thirdId = randomUUID(),
        secondStaff = randomUUID(),
        exact = '2026-12-01T00:00:00.123456Z',
        later = '2026-12-01T00:00:00.123457Z',
        f = await historicalImportFixture({
          setup: async (seed) => {
            await current()
              .sql`update members.teacher_messages set created_at=${exact} where thread_id=${seed.id}`
            await current()
              .sql`update members.teacher_threads set student_last_read_at=${exact},teacher_last_read_at='2026-12-01T00:00:00.999999Z',last_message_at=${later} where id=${seed.id}`
            await current()
              .sql`insert into members.teacher_messages(id,thread_id,author_role,author_id,author_name,body,spoken,created_at)
            values(${thirdId},${seed.id},'teacher',NULL,NULL,'Resposta com autoria antiga ausente',false,${later})`
            await current()
              .sql`insert into members.teacher_thread_staff_reads(thread_id,staff_user_id,read_at) values(${seed.id},${secondStaff},'2026-12-01T00:00:00.123455Z')`
          },
        }),
        receipt = await f.importer.import(f.inspection, f.importCommand)
      expect(receipt).toMatchObject({
        state: 'recorded',
        conversationId: f.id,
        identity: {
          kind: 'learner_profile',
          profileId: f.userId,
          creatorAccountSnapshotId: f.creator,
        },
        messageCount: 3,
        staffReadCount: 2,
      })
      expect(receipt.targetHash).toMatch(/^[a-f0-9]{64}$/)
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toMatchObject([
        { lastMessageSequence: 3, studentReadSequence: 2, creatorAccountSnapshotId: f.creator },
      ])
      const rows = await current()
        .sql`select id,sequence,author_id,request,to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as exact from members.learning_conversation_messages where conversation_id=${f.id} order by sequence`
      expect(rows.map((row) => row.id)).toEqual([...[f.firstId, f.secondId].sort(), thirdId])
      expect(rows.map((row) => row.exact)).toEqual([exact, exact, later])
      expect(rows.map((row) => row.request)).toEqual([null, null, null])
      expect(rows[2]?.author_id).toBeNull()
      await activateReviewedHistory(f)
      expect(
        await current()
          .db.select()
          .from(learningConversationStaffReads)
          .where(eq(learningConversationStaffReads.conversationId, f.id)),
      ).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ staffUserId: f.staffId, readSequence: 2 }),
          expect.objectContaining({ staffUserId: secondStaff, readSequence: 0 }),
        ]),
      )
      expect(
        (await conversations().read(importedLearnerContext(f), conversationScope, f.id))
          .conversation.unread,
      ).toBe(true)
      const staff = new DrizzleStaffConversationRepository(current().db, clock),
        target = {
          subject: { kind: 'learner_profile' as const, profileId: f.userId },
          scope: conversationScope,
        }
      expect(
        (
          await staff.read(
            staffProof('read', { userId: f.staffId, sessionId: randomUUID() }),
            target,
            f.id,
          )
        ).conversation.unread,
      ).toBe(false)
      expect(
        (
          await staff.read(
            staffProof('read', { userId: secondStaff, sessionId: randomUUID() }),
            target,
            f.id,
          )
        ).conversation.unread,
      ).toBe(true)
      expect(JSON.stringify(receipt).includes('Resposta com autoria')).toBe(false)
      expect(JSON.stringify(receipt).includes(f.proof.request.actor.sessionId)).toBe(false)
      expect(
        await current()
          .db.select({ id: teacherThreads.id, accountId: teacherThreads.accountId })
          .from(teacherThreads)
          .where(eq(teacherThreads.id, f.id)),
      ).toEqual([{ id: f.id, accountId: null }])
    })

    test('importação histórica mantém watermark NULL e não transforma mensagem importada em recibo de novo comando', async () => {
      const f = await historicalImportFixture()
      await f.importer.import(f.inspection, f.importCommand)
      await activateReviewedHistory(f)
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toMatchObject([{ studentLastReadAt: null, studentReadSequence: 0, lastMessageSequence: 2 }])
      expect(
        await rejected(() =>
          conversations().post(
            importedLearnerContext(f),
            conversationScope,
            {
              id: f.firstId,
              target: { kind: 'conversation', conversationId: f.id },
              body: 'Pergunta privada',
              spoken: true,
              authorName: 'Aluno privado',
              helpContext: null,
            },
            conversationMetadata,
          ),
        ),
      ).toBeInstanceOf(LearningConflictError)
      expect(
        await current()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.conversationId, f.id)),
      ).toHaveLength(2)
    })

    test('importação histórica detecta baseline de destino adulterado no recibo sem reparar ou reimportar', async () => {
      const f = await historicalImportFixture()
      await f.importer.import(f.inspection, f.importCommand)
      await current()
        .db.update(conversationHistoryImports)
        .set({ targetHash: '0'.repeat(64) })
        .where(eq(conversationHistoryImports.id, f.importCommand.id))
      expect(
        await rejectedOrNull(() => f.importer.import(f.inspection, f.importCommand)),
      ).toBeInstanceOf(ConversationHistoryImportConflictError)
      expect(
        await current()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.conversationId, f.id)),
      ).toHaveLength(2)
      expect(
        await current()
          .db.select({ targetHash: conversationHistoryImports.targetHash })
          .from(conversationHistoryImports)
          .where(eq(conversationHistoryImports.id, f.importCommand.id)),
      ).toEqual([{ targetHash: '0'.repeat(64) }])
    })

    test('importação histórica serializa nonce e recusa corpo ou operador divergentes sem duplicar o destino', async () => {
      const f = await historicalImportFixture(),
        results = await Promise.all([
          f.importer.import(f.inspection, f.importCommand),
          f.importer.import(f.inspection, f.importCommand),
        ])
      expect(results.map((row) => row.state).sort()).toEqual(['recorded', 'replayed'])
      expect(results[0]?.resultHash).toBe(results[1]?.resultHash)
      const renewed = renewedHistoryInspection(f.inspection, base)
      expect(await f.importer.import(renewed, f.importCommand)).toMatchObject({
        state: 'replayed',
        resultHash: results[0]?.resultHash,
      })
      for (const changed of [
        { ...f.importCommand, reason: 'Um motivo diferente não pode adotar o mesmo recibo.' },
        { ...f.importCommand, expectedFreezeVersion: 2 },
        { ...f.importCommand, id: randomUUID() },
      ])
        expect(await rejected(() => f.importer.import(renewed, changed))).toBeInstanceOf(
          ConversationHistoryImportConflictError,
        )
      const other = { ...staffProof('manage'), role: 'admin' as const },
        actor = other.request.actor,
        otherSource = { ...f.inspection, request: { actor, ids: [f.userId] }, operator: other }
      expect(await rejected(() => f.importer.import(otherSource, f.importCommand))).toBeInstanceOf(
        ConversationHistoryImportConflictError,
      )
      expect(
        await current()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.conversationId, f.id)),
      ).toHaveLength(2)
      expect(
        await current()
          .db.select({ sid: conversationHistoryImports.actorSessionSnapshotId })
          .from(conversationHistoryImports)
          .where(eq(conversationHistoryImports.id, f.importCommand.id)),
      ).toEqual([{ sid: f.proof.request.actor.sessionId }])
    })

    test('importação histórica repete recibo original depois de mensagem nova sem voltar ao snapshot antigo', async () => {
      const f = await historicalImportFixture(),
        first = await f.importer.import(f.inspection, f.importCommand)
      await activateReviewedHistory(f)
      const reply = await conversations().post(
          importedLearnerContext(f),
          conversationScope,
          {
            ...conversationPost('Mensagem canônica posterior'),
            target: { kind: 'conversation', conversationId: f.id },
          },
          conversationMetadata,
        ),
        renewed = renewedHistoryInspection(f.inspection, base),
        absent = rehashInspection({
          ...renewed,
          records: [{ id: f.userId, account: null, profile: null, creation: null }],
        })
      expect(await f.importer.import(absent, f.importCommand)).toEqual({
        ...first,
        state: 'replayed',
      })
      expect(
        await current()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.conversationId, f.id)),
      ).toHaveLength(3)
      expect(
        await current()
          .db.select({ body: learningConversationMessages.body })
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.id, reply.messageId)),
      ).toEqual([{ body: 'Mensagem canônica posterior' }])
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toMatchObject([{ lastMessageSequence: 3 }])
    })

    test('importação histórica não recria conversa removida ao repetir recibo após purgar o payload do backup', async () => {
      const f = await historicalImportFixture(),
        first = await f.importer.import(f.inspection, f.importCommand),
        expiry = base + 86400000
      await current().db.delete(learningConversations).where(eq(learningConversations.id, f.id))
      await current()
        .db.update(canonicalLearnerProfiles)
        .set({ deletedAt: clock() })
        .where(eq(canonicalLearnerProfiles.profileId, f.userId))
      await new DrizzleConversationHistoryBackupRetention(
        current().db,
        () => new Date(expiry),
      ).expire(10)
      const renewed = renewedHistoryInspection(f.inspection, expiry),
        absent = rehashInspection({
          ...renewed,
          records: [{ id: f.userId, account: null, profile: null, creation: null }],
        }),
        repo = new DrizzleConversationHistoryImportRepository(current().db, () => new Date(expiry))
      expect(await repo.import(absent, f.importCommand)).toEqual({ ...first, state: 'replayed' })
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.conversationId, f.id)),
      ).toHaveLength(0)
    })

    test('importação histórica exige backup retido e não cria destino com cópia vencida', async () => {
      const f = await historicalImportFixture(),
        expiry = base + 86400000,
        renewed = renewedHistoryInspection(f.inspection, expiry),
        repo = new DrizzleConversationHistoryImportRepository(current().db, () => new Date(expiry))
      expect(await rejected(() => repo.import(renewed, f.importCommand))).toMatchObject({
        code: 'CONVERSATION_HISTORY_BACKUP_UNAVAILABLE',
      })
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toHaveLength(0)
      expect(await current().db.select().from(conversationHistoryImports)).toHaveLength(0)
    })

    test('importação histórica não adota destino prévio com o mesmo ID e outro namespace', async () => {
      const f = await historicalImportFixture()
      await current().db.insert(learningConversations).values({
        id: f.id,
        subjectKind: 'adult_account',
        subjectId: f.userId,
        creatorAccountSnapshotId: f.userId,
        audience: 'kids',
        scopeKey: 'profile',
        contextType: 'general',
        contextRef: null,
        workflowStatus: 'resolved',
        lastMessageSequence: 0,
        studentReadSequence: 0,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      expect(await rejected(() => f.importer.import(f.inspection, f.importCommand))).toBeInstanceOf(
        ConversationHistoryImportConflictError,
      )
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toMatchObject([
        { subjectKind: 'adult_account', subjectId: f.userId, lastMessageSequence: 0 },
      ])
      expect(await current().db.select().from(conversationHistoryImports)).toHaveLength(0)
    })

    test('importação histórica adulta ignora estado da criança coexistente e não abre seu namespace', async () => {
      const f = await historicalImportFixture({ subjectKind: 'adult_account' }),
        record = f.inspection.records[0]
      if (!record?.profile) throw new Error('Perfil coexistente ausente.')
      const currentAdult = rehashInspection({
        ...f.inspection,
        records: [
          { ...record, profile: { ...record.profile, status: 'archived' }, creation: null },
        ],
      })
      expect(await f.importer.import(currentAdult, f.importCommand)).toMatchObject({
        identity: { kind: 'adult_account', accountId: f.userId },
        state: 'recorded',
      })
      await activateReviewedHistory(f)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
      expect(
        (
          await conversations().read(
            { kind: 'adult_account', accountId: f.userId },
            conversationScope,
            f.id,
          )
        ).messages,
      ).toHaveLength(2)
      expect(
        await rejected(() =>
          conversations().read(importedLearnerContext(f), conversationScope, f.id),
        ),
      ).toBeInstanceOf(ContentNotFoundError)
    })

    test('importação histórica vazia preserva conversa e leitores sem inventar mensagens', async () => {
      const f = await historicalImportFixture({
        setup: async (seed) => {
          await current().sql`delete from members.teacher_messages where thread_id=${seed.id}`
        },
      })
      expect(await f.importer.import(f.inspection, f.importCommand)).toMatchObject({
        messageCount: 0,
        staffReadCount: 1,
      })
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toMatchObject([{ lastMessageSequence: 0, studentReadSequence: 0 }])
      expect(
        await current()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.conversationId, f.id)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(learningConversationStaffReads)
          .where(eq(learningConversationStaffReads.conversationId, f.id)),
      ).toMatchObject([{ staffUserId: f.staffId, readSequence: 0 }])
    })

    test('importação histórica não materializa criança que perdeu o registro canônico após a classificação', async () => {
      const f = await historicalImportFixture()
      await current()
        .db.delete(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, f.userId))
      expect(await rejected(() => f.importer.import(f.inspection, f.importCommand))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toHaveLength(0)
      expect(await current().db.select().from(conversationHistoryImports)).toHaveLength(0)
    })

    test('importação histórica não inventa leitura default para mensagem anterior ao epoch', async () => {
      const f = await historicalImportFixture({
        setup: async (seed) => {
          await current()
            .sql`update members.teacher_messages set created_at='1969-12-31T23:59:59.999999Z' where id=${seed.firstId}`
        },
      })
      expect(await rejected(() => f.importer.import(f.inspection, f.importCommand))).toBeInstanceOf(
        ConversationHistoryImportConflictError,
      )
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toHaveLength(0)
      expect(await current().db.select().from(conversationHistoryImports)).toHaveLength(0)
    })

    test('importação histórica recusa contexto canônico já ocupado por outro ID sem sobrescrever', async () => {
      const f = await historicalImportFixture({
          setup: async (seed) => {
            await current()
              .sql`update members.teacher_threads set context_type='pinta_recovery',context_ref='contexto-historico' where id=${seed.id}`
          },
        }),
        otherId = randomUUID()
      await current().db.insert(learningConversations).values({
        id: otherId,
        subjectKind: 'learner_profile',
        subjectId: f.userId,
        creatorAccountSnapshotId: f.creator,
        audience: 'kids',
        scopeKey: 'profile',
        contextType: 'pinta_recovery',
        contextRef: 'contexto-historico',
        workflowStatus: 'resolved',
        lastMessageSequence: 0,
        studentReadSequence: 0,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      try {
        expect(
          await rejected(() => f.importer.import(f.inspection, f.importCommand)),
        ).toBeInstanceOf(ConversationHistoryImportConflictError)
        expect(
          await current()
            .db.select()
            .from(learningConversations)
            .where(eq(learningConversations.id, otherId)),
        ).toMatchObject([{ workflowStatus: 'resolved', lastMessageSequence: 0 }])
        expect(
          await current()
            .db.select()
            .from(learningConversations)
            .where(eq(learningConversations.id, f.id)),
        ).toHaveLength(0)
        expect(await current().db.select().from(conversationHistoryImports)).toHaveLength(0)
      } finally {
        await current()
          .db.delete(learningConversations)
          .where(eq(learningConversations.id, otherId))
      }
    })

    test('importação histórica sanitiza falha SQL inesperada sem vazar recado e reverte o destino', async () => {
      const f = await historicalImportFixture(),
        marker = 'PRIVATE_IMPORT_SQL_FIXTURE_8'
      await current().db.execute(
        sql`create function members.test_unexpected_import() returns trigger language plpgsql as $$ begin raise exception using errcode='P0001',message='PRIVATE_IMPORT_SQL_FIXTURE_8'; end $$`,
      )
      await current().db.execute(
        sql`create trigger test_unexpected_import before insert on members.learning_conversation_messages for each row execute function members.test_unexpected_import()`,
      )
      try {
        const error = await rejectedOrNull(() => f.importer.import(f.inspection, f.importCommand))
        expect(error).toBeInstanceOf(LearningStorageUnavailableError)
        expect(String(error)).not.toContain(marker)
        expect(JSON.stringify(error)).not.toContain(marker)
        expect(error instanceof Error && Object.hasOwn(error, 'cause')).toBe(false)
      } finally {
        await current().db.execute(
          sql`drop trigger test_unexpected_import on members.learning_conversation_messages`,
        )
        await current().db.execute(sql`drop function members.test_unexpected_import()`)
      }
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.conversationId, f.id)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(conversationHistoryImports)
          .where(eq(conversationHistoryImports.id, f.importCommand.id)),
      ).toHaveLength(0)
    })

    test('importação histórica reverte thread criada quando um ID de mensagem pertence a outro destino', async () => {
      const f = await historicalImportFixture(),
        otherId = randomUUID(),
        otherOwner = randomUUID()
      await current().db.insert(learningConversations).values({
        id: otherId,
        subjectKind: 'adult_account',
        subjectId: otherOwner,
        creatorAccountSnapshotId: otherOwner,
        audience: 'adult',
        scopeKey: 'profile',
        contextType: 'general',
        contextRef: null,
        workflowStatus: 'resolved',
        lastMessageSequence: 1,
        studentReadSequence: 0,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      await current().db.insert(learningConversationMessages).values({
        id: f.firstId,
        conversationId: otherId,
        sequence: 1,
        authorRole: 'teacher',
        authorId: null,
        authorName: null,
        body: 'Mensagem de outro destino',
        spoken: false,
        helpContext: null,
        request: null,
        createdAt: clock(),
      })
      try {
        expect(
          await rejected(() => f.importer.import(f.inspection, f.importCommand)),
        ).toBeInstanceOf(ConversationHistoryImportConflictError)
        expect(
          await current()
            .db.select({
              conversationId: learningConversationMessages.conversationId,
              body: learningConversationMessages.body,
            })
            .from(learningConversationMessages)
            .where(eq(learningConversationMessages.id, f.firstId)),
        ).toEqual([{ conversationId: otherId, body: 'Mensagem de outro destino' }])
        expect(
          await current()
            .db.select()
            .from(learningConversations)
            .where(eq(learningConversations.id, f.id)),
        ).toHaveLength(0)
        expect(await current().db.select().from(conversationHistoryImports)).toHaveLength(0)
      } finally {
        await current()
          .db.delete(learningConversations)
          .where(eq(learningConversations.id, otherId))
      }
    })

    for (const scenario of [
      {
        label: 'autoridade durante mensagens',
        table: 'members.learning_conversation_messages',
        start: base,
        end: base + 2000,
        code: 'LEARNING_HISTORY_SOURCE_UNAVAILABLE',
      },
      {
        label: 'backup durante recibo',
        table: 'members.conversation_history_imports',
        start: base + 86400000 - 100,
        end: base + 86400000 + 100,
        code: 'CONVERSATION_HISTORY_BACKUP_UNAVAILABLE',
      },
    ])
      test(`importação histórica reverte todo o destino se expira ${scenario.label}`, async () => {
        const f = await historicalImportFixture(),
          entered = Promise.withResolvers<void>(),
          release = Promise.withResolvers<void>()
        let time = scenario.start
        const proof = renewedHistoryInspection(f.inspection, time),
          repo = new DrizzleConversationHistoryImportRepository(current().db, () => new Date(time))
        await current().db.execute(
          sql`create function members.test_expire_history_import() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:import-expiry',0)); return NEW; end $$`,
        )
        await current().db.execute(
          sql`create trigger test_expire_history_import before insert on ${sql.raw(scenario.table)} for each row execute function members.test_expire_history_import()`,
        )
        const holder = current().db.transaction(async (tx) => {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended('storage-test:import-expiry',0))`,
          )
          entered.resolve()
          await release.promise
        })
        await entered.promise
        const pending = rejectedOrNull(() => repo.import(proof, f.importCommand))
        try {
          await waitForDatabaseWait()
          time = scenario.end
          const mutable = proof.operator as ResolvedStaffConversationAuthorization
          mutable.validUntil = new Date(scenario.start + 4000).toISOString()
          f.importCommand.reason = 'Mutação externa não altera o comando em andamento.'
          release.resolve()
          expect(await pending).toMatchObject({ code: scenario.code })
        } finally {
          release.resolve()
          await holder
          await pending
          await current().db.execute(
            sql`drop trigger test_expire_history_import on ${sql.raw(scenario.table)}`,
          )
          await current().db.execute(sql`drop function members.test_expire_history_import()`)
        }
        expect(
          await current()
            .db.select()
            .from(learningConversations)
            .where(eq(learningConversations.id, f.id)),
        ).toHaveLength(0)
        expect(
          await current()
            .db.select()
            .from(learningConversationMessages)
            .where(eq(learningConversationMessages.conversationId, f.id)),
        ).toHaveLength(0)
        expect(
          await current()
            .db.select()
            .from(learningConversationStaffReads)
            .where(eq(learningConversationStaffReads.conversationId, f.id)),
        ).toHaveLength(0)
        expect(await current().db.select().from(conversationHistoryImports)).toHaveLength(0)
        expect(
          await current()
            .db.select({ id: conversationHistoryBackups.id })
            .from(conversationHistoryBackups),
        ).toHaveLength(1)
      })

    test('backup histórico copia fonte integral com hash SQL e microssegundos sem devolver conteúdo privado', async () => {
      const f = await historicalBackupFixture(),
        receipt = await f.backup.create(f.inspection, f.backupCommand)
      expect(receipt).toMatchObject({
        id: f.backupCommand.id,
        availability: 'retained',
        state: 'recorded',
        sourceHash: f.query.expectedSourceHash,
        messageCount: 2,
        staffReadCount: 1,
        createdAt: clock().toISOString(),
        expiresAt: new Date(base + 86400000).toISOString(),
        purgedAt: null,
      })
      const [stored] = await current().sql`select source_hash,
        encode(sha256(convert_to(payload::text,'UTF8')),'hex') as hash,
        payload->'thread'->'account_id' as original_account,
        payload->'messages'->0->>'created_at' as first_time,
        payload->'messages'->1->>'created_at' as second_time,
        payload->'messages'->0->>'body' as first_body,
        payload->'staffReads'->0->>'read_at' as staff_time
        from members.conversation_history_backups where id=${f.backupCommand.id}`
      expect(stored).toMatchObject({
        source_hash: f.query.expectedSourceHash,
        hash: f.query.expectedSourceHash,
        original_account: null,
        first_time: '2026-12-01T00:00:00.123456+00:00',
        second_time: '2026-12-01T00:00:00.123457+00:00',
        first_body: 'Pergunta privada',
        staff_time: '2026-12-01T00:00:00.123456+00:00',
      })
      expect(JSON.stringify(receipt).includes('Pergunta privada')).toBe(false)
      expect(JSON.stringify(receipt).includes(f.proof.request.actor.sessionId)).toBe(false)
      expect(
        await current()
          .db.select({ id: teacherThreads.id })
          .from(teacherThreads)
          .where(eq(teacherThreads.id, f.id)),
      ).toHaveLength(1)
      expect((await f.reader.read(f.inspection, f.query)).state).toBe('current')
    })

    test('backup histórico exige pausa e versão correspondentes sem criar cópia com a fonte aberta', async () => {
      const f = await historicalBackupFixture(false)
      expect(await rejected(() => f.backup.create(f.inspection, f.backupCommand))).toBeInstanceOf(
        ConversationSourceConflictError,
      )
      await new DrizzleConversationSourceControlRepository(current().db, clock).freeze(f.proof, {
        id: randomUUID(),
        action: 'freeze',
        expectedVersion: 0,
        reason: 'Pausa revisada antes da cópia do histórico.',
      })
      expect(
        await rejected(() =>
          f.backup.create(f.inspection, { ...f.backupCommand, expectedFreezeVersion: 2 }),
        ),
      ).toBeInstanceOf(ConversationSourceConflictError)
      expect(await current().db.select().from(conversationHistoryBackups)).toHaveLength(0)
    })

    test('backup histórico conserva nonce, retenção e recibo com nova sessão ou após sumir a identidade atual', async () => {
      const f = await historicalBackupFixture(),
        results = await Promise.all([
          f.backup.create(f.inspection, f.backupCommand),
          f.backup.create(f.inspection, f.backupCommand),
        ])
      expect(results.map((row) => row.state).sort()).toEqual(['recorded', 'replayed'])
      const renewed = renewedHistoryInspection(f.inspection, base),
        absent = rehashInspection({
          ...renewed,
          records: [{ id: f.userId, account: null, profile: null, creation: null }],
        })
      expect(await f.backup.create(absent, f.backupCommand)).toMatchObject({
        state: 'replayed',
        expiresAt: new Date(base + 86400000).toISOString(),
      })
      for (const changed of [
        { ...f.backupCommand, retentionDays: 30 },
        { ...f.backupCommand, reason: 'Uma razão diferente não pode renovar o mesmo backup.' },
      ])
        expect(await rejected(() => f.backup.create(renewed, changed))).toBeInstanceOf(
          ConversationHistoryBackupConflictError,
        )
      const [stored] = await current()
        .db.select({ sid: conversationHistoryBackups.actorSessionSnapshotId })
        .from(conversationHistoryBackups)
        .where(eq(conversationHistoryBackups.id, f.backupCommand.id))
      expect(stored?.sid).toBe(f.proof.request.actor.sessionId)
    })

    test('backup histórico expira sem renovar ou recriar payload no replay e worker é idempotente', async () => {
      const f = await historicalBackupFixture()
      await f.backup.create(f.inspection, f.backupCommand)
      expect(
        await new DrizzleConversationHistoryBackupRetention(current().db, clock).expire(10),
      ).toEqual({ purged: 0 })
      const expiredAt = base + 86400000,
        renewed = renewedHistoryInspection(f.inspection, expiredAt),
        expired = new DrizzleConversationHistoryBackupRepository(
          current().db,
          () => new Date(expiredAt),
        )
      expect(await expired.create(renewed, f.backupCommand)).toMatchObject({
        state: 'replayed',
        availability: 'expired',
        purgedAt: null,
      })
      const worker = new DrizzleConversationHistoryBackupRetention(
          current().db,
          () => new Date(expiredAt),
        ),
        results = await Promise.all([worker.expire(1), worker.expire(1)])
      expect(results.reduce((sum, row) => sum + row.purged, 0)).toBe(1)
      expect(await expired.create(renewed, f.backupCommand)).toMatchObject({
        state: 'replayed',
        availability: 'purged',
        purgedAt: new Date(expiredAt).toISOString(),
      })
      expect(
        await current()
          .db.select({
            payload: conversationHistoryBackups.payload,
            reason: conversationHistoryBackups.purgeReason,
          })
          .from(conversationHistoryBackups)
          .where(eq(conversationHistoryBackups.id, f.backupCommand.id)),
      ).toEqual([{ payload: null, reason: 'retention' }])
      expect(await worker.expire(200)).toEqual({ purged: 0 })
    })

    test('backup histórico não cria imagem com revisão substituída, origem divergente ou perfil terminal', async () => {
      const f = await historicalBackupFixture(),
        record = f.inspection.records[0]
      if (!record?.profile) throw new Error('Perfil ausente.')
      const divergent = rehashInspection({
        ...f.inspection,
        records: [
          { ...record, profile: { ...record.profile, createdAt: '2026-11-28T00:00:00.000001Z' } },
        ],
      })
      expect(await rejected(() => f.backup.create(divergent, f.backupCommand))).toBeInstanceOf(
        ConversationHistoryBackupConflictError,
      )
      await current()
        .db.update(canonicalLearnerProfiles)
        .set({ deletedAt: clock() })
        .where(eq(canonicalLearnerProfiles.profileId, f.userId))
      expect(await rejected(() => f.backup.create(f.inspection, f.backupCommand))).toBeInstanceOf(
        LearnerProfileConflictError,
      )
      await current()
        .db.update(canonicalLearnerProfiles)
        .set({ deletedAt: null })
        .where(eq(canonicalLearnerProfiles.profileId, f.userId))
      const pending: ClassifyConversationHistory = {
        ...f.classificationCommand,
        id: randomUUID(),
        planId: f.backupCommand.planId,
        expectedPlanHash: f.backupCommand.expectedPlanHash,
        expectedSourceHash: f.backupCommand.expectedSourceHash,
        replaces: f.backupCommand.classificationId,
        decision: { state: 'needs_review' },
      }
      await f.classifier.classify(f.inspection, pending)
      expect(await rejected(() => f.backup.create(f.inspection, f.backupCommand))).toBeInstanceOf(
        ConversationHistoryBackupConflictError,
      )
      expect(await current().db.select().from(conversationHistoryBackups)).toHaveLength(0)
    })

    test('backup histórico aceita criança após cerca do criador, mas não ator cercado nem nova cópia após encerramento', async () => {
      const f = await historicalBackupFixture()
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.creator, createdAt: clock() })
      expect(await f.backup.create(f.inspection, f.backupCommand)).toMatchObject({
        state: 'recorded',
      })
      await current()
        .db.update(canonicalLearnerProfiles)
        .set({ deletedAt: clock() })
        .where(eq(canonicalLearnerProfiles.profileId, f.userId))
      expect(
        await rejected(() =>
          f.backup.create(f.inspection, { ...f.backupCommand, id: randomUUID() }),
        ),
      ).toBeInstanceOf(LearnerProfileConflictError)
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.proof.request.actor.userId, createdAt: clock() })
      expect(await rejected(() => f.backup.create(f.inspection, f.backupCommand))).toBeInstanceOf(
        ForbiddenError,
      )
      expect(
        await current()
          .db.select({ id: conversationHistoryBackups.id })
          .from(conversationHistoryBackups),
      ).toHaveLength(1)
    })

    test('backup histórico detecta payload ou comando divergentes sem reparar pela fonte', async () => {
      const f = await historicalBackupFixture()
      await f.backup.create(f.inspection, f.backupCommand)
      expect(
        sqlFailureMatches(
          await rejected(
            () =>
              current()
                .sql`update members.conversation_history_backups set payload=jsonb_set(payload,'{messages,0,body}','"Texto divergente"'::jsonb) where id=${f.backupCommand.id}`,
          ),
          ['23514'],
        ),
      ).toBe(true)
      await current()
        .db.update(conversationHistoryBackups)
        .set({
          command: {
            ...f.backupCommand,
            reason: 'Comando adulterado não é um recibo válido de backup.',
          },
        })
        .where(eq(conversationHistoryBackups.id, f.backupCommand.id))
      expect(await rejected(() => f.backup.create(f.inspection, f.backupCommand))).toBeInstanceOf(
        ConversationHistoryBackupConflictError,
      )
    })

    test('backup histórico retido fica protegido por lock e vencido é recusado para importação', async () => {
      const f = await historicalBackupFixture()
      await f.backup.create(f.inspection, f.backupCommand)
      const entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        expiry = base + 86400000,
        holder = current().db.transaction(async (tx) => {
          const row = await readConversationHistoryBackup(tx, f.backupCommand.id, clock)
          assertConversationHistoryBackupRetained(row, clock())
          entered.resolve()
          await release.promise
        })
      await entered.promise
      const worker = new DrizzleConversationHistoryBackupRetention(
        current().db,
        () => new Date(expiry),
      )
      try {
        expect(await worker.expire(1)).toEqual({ purged: 0 })
      } finally {
        release.resolve()
        await holder
      }
      expect(
        await rejected(() =>
          current().db.transaction(async (tx) => {
            const row = await readConversationHistoryBackup(
              tx,
              f.backupCommand.id,
              () => new Date(expiry),
            )
            assertConversationHistoryBackupRetained(row, new Date(expiry))
          }),
        ),
      ).toMatchObject({ code: 'CONVERSATION_HISTORY_BACKUP_UNAVAILABLE' })
      expect(await worker.expire(1)).toEqual({ purged: 1 })
      expect(
        await rejected(() =>
          current().db.transaction(async (tx) => {
            const row = await readConversationHistoryBackup(
              tx,
              f.backupCommand.id,
              () => new Date(expiry),
            )
            assertConversationHistoryBackupRetained(row, new Date(expiry))
          }),
        ),
      ).toMatchObject({ code: 'CONVERSATION_HISTORY_BACKUP_UNAVAILABLE' })
    })

    test('backup histórico desfaz payload e recibo se a prova vence durante a cópia', async () => {
      const f = await historicalBackupFixture(),
        entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      let time = base
      const repo = new DrizzleConversationHistoryBackupRepository(
        current().db,
        () => new Date(time),
      )
      await current().db.execute(
        sql`create function members.test_expire_history_backup() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:history-backup-expiry',0)); return NEW; end $$`,
      )
      await current().db.execute(
        sql`create trigger test_expire_history_backup before insert on members.conversation_history_backups for each row execute function members.test_expire_history_backup()`,
      )
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('storage-test:history-backup-expiry',0))`,
        )
        entered.resolve()
        await release.promise
      })
      await entered.promise
      const pending = rejectedOrNull(() => repo.create(f.inspection, f.backupCommand))
      try {
        await waitForDatabaseWait()
        time = base + 2000
        f.proof.validUntil = new Date(base + 4000).toISOString()
        f.backupCommand.retentionDays = 30
        release.resolve()
        expect(await pending).toBeInstanceOf(HistoryIdentitySourceUnavailableError)
      } finally {
        release.resolve()
        await holder
        await pending
        await current().db.execute(
          sql`drop trigger test_expire_history_backup on members.conversation_history_backups`,
        )
        await current().db.execute(sql`drop function members.test_expire_history_backup()`)
      }
      expect(await current().db.select().from(conversationHistoryBackups)).toHaveLength(0)
      expect(await current().db.select().from(conversationSourceControls)).toMatchObject([
        { mode: 'frozen' },
      ])
    })

    test('backup histórico exige nova revisão se a intenção de criação desaparece ou muda', async () => {
      const f = await historicalBackupFixture(),
        record = f.inspection.records[0]
      if (!record?.creation) throw new Error('Intenção original ausente.')
      for (const creation of [
        null,
        { ...record.creation, requestId: randomUUID() },
        { ...record.creation, createdAt: '2026-11-28T00:00:00.000001Z' },
      ]) {
        const changed = rehashInspection({ ...f.inspection, records: [{ ...record, creation }] })
        expect(
          await rejectedOrNull(() => f.backup.create(changed, f.backupCommand)),
        ).toBeInstanceOf(ConversationHistoryBackupConflictError)
      }
      expect(await current().db.select().from(conversationHistoryBackups)).toHaveLength(0)
      const currentFacts = rehashInspection({
          ...f.inspection,
          records: [{ ...record, creation: null }],
        }),
        reviewed: ClassifyConversationHistory = {
          ...f.classificationCommand,
          id: randomUUID(),
          planId: f.backupCommand.planId,
          expectedPlanHash: f.backupCommand.expectedPlanHash,
          expectedSourceHash: f.backupCommand.expectedSourceHash,
          expectedIdentityHash: currentFacts.snapshotHash,
          replaces: f.backupCommand.classificationId,
        }
      await f.classifier.classify(currentFacts, reviewed)
      expect(
        await f.backup.create(currentFacts, { ...f.backupCommand, classificationId: reviewed.id }),
      ).toMatchObject({ state: 'recorded' })
    })

    test('backup histórico de adulto não depende da intenção ou do estado da criança com UUID igual', async () => {
      const f = await historicalBackupFixture(true, 'adult_account'),
        record = f.inspection.records[0]
      if (!record?.profile) throw new Error('Perfil coexistente ausente.')
      const changedChild = rehashInspection({
        ...f.inspection,
        records: [
          { ...record, profile: { ...record.profile, status: 'archived' }, creation: null },
        ],
      })
      expect(await f.backup.create(changedChild, f.backupCommand)).toMatchObject({
        state: 'recorded',
        availability: 'retained',
      })
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
    })

    test('backup histórico recalcula disponibilidade após aguardar lock e atravessar expiração', async () => {
      const f = await historicalBackupFixture()
      await f.backup.create(f.inspection, f.backupCommand)
      const expiry = base + 86400000,
        entered = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      let time = expiry - 100
      const proof = renewedHistoryInspection(f.inspection, time),
        repo = new DrizzleConversationHistoryBackupRepository(current().db, () => new Date(time)),
        holder = current().db.transaction(async (tx) => {
          await tx
            .select({ id: conversationHistoryBackups.id })
            .from(conversationHistoryBackups)
            .where(eq(conversationHistoryBackups.id, f.backupCommand.id))
            .for('update')
          entered.resolve()
          await release.promise
        })
      await entered.promise
      const pending = repo.create(proof, f.backupCommand),
        observed = pending.then(
          (value) => ({ value }),
          (error: unknown) => ({ error }),
        )
      try {
        await waitForDatabaseWait('transactionid')
        time = expiry + 100
        release.resolve()
        expect(await observed).toMatchObject({
          value: {
            state: 'replayed',
            availability: 'expired',
            expiresAt: new Date(expiry).toISOString(),
          },
        })
      } finally {
        release.resolve()
        await holder
        await observed
      }
    })

    test('caso histórico apresenta conteúdo real paginado com microssegundos, sem prova de sessão ou efeitos de leitura', async () => {
      const f = await historicalCaseFixture(),
        first = await f.reader.read(f.inspection, f.query)
      if (first.state !== 'current' || !first.after) throw new Error('Caso atual esperado.')
      expect(first).toMatchObject({
        messageCount: 2,
        staffReadCount: 1,
        done: false,
        currentReview: null,
        thread: { id: f.id, historicalAccountId: null },
        identity: {
          hash: f.inspection.snapshotHash,
          record: { id: f.userId, profile: { recordCreatorAccountId: f.creator } },
        },
      })
      expect(first.messages).toMatchObject([
        {
          id: f.firstId,
          authorName: 'Aluno privado',
          body: 'Pergunta privada',
          spoken: true,
          createdAt: '2026-12-01T00:00:00.123456Z',
        },
      ])
      const second = await f.reader.read(f.inspection, { ...f.query, after: first.after })
      if (second.state !== 'current' || !second.after) throw new Error('Segunda página ausente.')
      expect(second.messages).toMatchObject([
        {
          id: f.secondId,
          authorName: 'Equipe privada',
          body: 'Resposta privada',
          createdAt: '2026-12-01T00:00:00.123457Z',
        },
      ])
      expect(second.done).toBe(true)
      expect(await f.reader.read(f.inspection, { ...f.query, after: second.after })).toMatchObject({
        state: 'current',
        done: true,
        messages: [],
      })
      expect(JSON.stringify(first).includes(f.proof.request.actor.sessionId)).toBe(false)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
      expect(
        await current()
          .sql`select to_char(read_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as value from members.teacher_thread_staff_reads where thread_id=${f.id} and staff_user_id=${f.staffId}`,
      ).toMatchObject([{ value: '2026-12-01T00:00:00.123456Z' }])
      expect((await f.repo.read(f.proof, f.query.planId)).candidates[0]?.sourceHash).toBe(
        f.query.expectedSourceHash,
      )
    })

    test('caso histórico recusa cursores alheios ou truncados e item/sujeito/hash divergentes', async () => {
      const f = await historicalCaseFixture()
      for (const after of [
        { id: randomUUID(), createdAt: '2026-12-01T00:00:00.123456Z' },
        { id: f.firstId, createdAt: '2026-12-01T00:00:00.123000Z' },
      ])
        expect(
          await rejected(() => f.reader.read(f.inspection, { ...f.query, after })),
        ).toBeInstanceOf(HistoryClassificationConflictError)
      for (const change of [
        { conversationId: randomUUID() },
        { expectedPlanHash: '0'.repeat(64) },
        { expectedSourceHash: '0'.repeat(64) },
      ])
        expect(
          await rejected(() => f.reader.read(f.inspection, { ...f.query, ...change })),
        ).toBeInstanceOf(HistoryClassificationConflictError)
      expect(
        await rejected(() => f.reader.read(f.inspection, { ...f.query, subjectId: randomUUID() })),
      ).toBeInstanceOf(HistoryIdentitySourceUnavailableError)
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.proof.request.actor.userId, createdAt: clock() })
      expect(await rejected(() => f.reader.read(f.inspection, f.query))).toBeInstanceOf(
        ForbiddenError,
      )
    })

    test('caso histórico sinaliza fonte alterada ou excluída sem devolver conteúdo ou identidade', async () => {
      const f = await historicalCaseFixture()
      await current()
        .sql`update members.teacher_messages set body='Conteúdo novo não revisado' where id=${f.firstId}`
      const changed = await f.reader.read(f.inspection, f.query)
      expect(changed.state).toBe('changed')
      expect('messages' in changed).toBe(false)
      expect('identity' in changed).toBe(false)
      expect(changed.currentSourceHash).not.toBe(f.query.expectedSourceHash)
      await current().db.delete(teacherThreads).where(eq(teacherThreads.id, f.id))
      expect(await f.reader.read(f.inspection, f.query)).toEqual({
        state: 'missing',
        planId: f.query.planId,
        conversationId: f.id,
        capturedSourceHash: f.query.expectedSourceHash,
        currentSourceHash: null,
      })
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
    })

    test('caso histórico lê a revisão global de outra coorte sem mudá-la ou exigir presença atual da identidade', async () => {
      const f = await historicalCaseFixture(),
        command: ClassifyConversationHistory = {
          ...f.classificationCommand,
          planId: f.query.planId,
          expectedPlanHash: f.query.expectedPlanHash,
          expectedSourceHash: f.query.expectedSourceHash,
        },
        decision = await f.classifier.classify(f.inspection, command),
        nextPlan = (await f.repo.capture(f.proof, { ...f.command, id: randomUUID() })).plan,
        absent = rehashInspection({
          ...f.inspection,
          records: [{ id: f.userId, account: null, profile: null, creation: null }],
        }),
        currentCase = await f.reader.read(absent, {
          ...f.query,
          planId: nextPlan.id,
          expectedPlanHash: nextPlan.sourceHash,
        })
      if (currentCase.state !== 'current') throw new Error('Fonte atual esperada.')
      expect(currentCase.currentReview).toEqual({
        classification: decision.classification,
        reason: command.reason,
      })
      expect(currentCase.identity.record.profile).toBeNull()
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassificationHeads)
          .where(eq(conversationHistoryClassificationHeads.conversationId, f.id)),
      ).toMatchObject([{ planId: command.planId, classificationId: command.id }])
    })

    test('caso histórico respeita prazo final e timeout SQL real sem entregar mensagem privada', async () => {
      const f = await historicalCaseFixture()
      let calls = 0
      const expired = new DrizzleConversationHistoryCaseReader(
        current().db,
        () => new Date(base + (++calls < 8 ? 0 : 2000)),
      )
      expect(await rejected(() => expired.read(f.inspection, f.query))).toBeInstanceOf(
        HistoryIdentitySourceUnavailableError,
      )
      const locked = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>(),
        holder = current().db.transaction(async (tx) => {
          await tx.execute(sql`lock table members.teacher_messages in access exclusive mode`)
          locked.resolve()
          await release.promise
        })
      await locked.promise
      const short = {
          ...f.inspection,
          operator: { ...f.inspection.operator, validUntil: new Date(base + 250).toISOString() },
        },
        pending = rejectedOrNull(() => f.reader.read(short, f.query))
      try {
        await waitForDatabaseWait('relation')
        expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      } finally {
        release.resolve()
        await holder
        await pending
      }
    })

    test('classificação histórica escolhe namespace explicitamente e mantém criador real sem importar ou conceder acesso', async () => {
      const f = await historicalClassificationFixture()
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.creator, createdAt: clock() })
      const result = await f.classifier.classify(f.inspection, f.classificationCommand)
      expect(result.state).toBe('recorded')
      expect(result.classification.decision).toEqual({
        state: 'classified',
        scopeKey: 'profile',
        identity: {
          kind: 'learner_profile',
          profileId: f.userId,
          creatorAccountSnapshotId: f.creator,
        },
      })
      expect(result.classification.reviewedBy).toBe(f.proof.request.actor.userId)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toMatchObject([{ creatorAccountSnapshotId: f.creator, deletedAt: null }])
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.id)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(accessGrants)
          .where(eq(accessGrants.beneficiaryId, f.userId)),
      ).toHaveLength(0)
      expect(JSON.stringify(result).includes('identityRecords')).toBe(false)
      expect(JSON.stringify(result).includes(f.proof.request.actor.sessionId)).toBe(false)
    })

    test('classificação histórica mantém ausência em revisão sem materializar e permite escolha adulta explícita após CAS', async () => {
      const f = await historicalClassificationFixture(),
        absent = rehashInspection({
          ...f.inspection,
          records: [{ id: f.userId, account: null, profile: null, creation: null }],
        }),
        pendingCommand: ClassifyConversationHistory = {
          ...f.classificationCommand,
          expectedIdentityHash: absent.snapshotHash,
          decision: { state: 'needs_review' },
        },
        pending = await f.classifier.classify(absent, pendingCommand)
      expect(pending.classification.decision).toEqual({ state: 'needs_review' })
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
      const adultCommand: ClassifyConversationHistory = {
          ...f.classificationCommand,
          id: randomUUID(),
          replaces: pendingCommand.id,
          decision: {
            state: 'classified',
            basis: 'reviewed_personal_history',
            subjectKind: 'adult_account',
          },
        },
        adult = await f.classifier.classify(f.inspection, adultCommand)
      expect(adult.classification.decision).toEqual({
        state: 'classified',
        scopeKey: 'profile',
        identity: { kind: 'adult_account', accountId: f.userId },
      })
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
      expect((await f.classifier.classify(absent, pendingCommand)).state).toBe('replayed')
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassificationHeads)
          .where(eq(conversationHistoryClassificationHeads.conversationId, f.id)),
      ).toMatchObject([{ classificationId: adultCommand.id }])
    })

    test('classificação histórica exige evidência consistente, identidade anterior e hashes exatos com rollback', async () => {
      const f = await historicalClassificationFixture(),
        record = f.inspection.records[0]
      if (!record?.profile || !record.creation) throw new Error('Fonte infantil ausente.')
      const invalid: HistoryIdentityInspection[] = [
        { ...f.inspection, records: [{ ...record, profile: null, creation: null }] },
        {
          ...f.inspection,
          records: [{ ...record, profile: { ...record.profile, status: 'archived' } }],
        },
        {
          ...f.inspection,
          records: [
            { ...record, creation: { ...record.creation, creatorAccountId: randomUUID() } },
          ],
        },
        {
          ...f.inspection,
          records: [
            { ...record, profile: { ...record.profile, createdAt: '2026-12-01T00:00:00.000001Z' } },
          ],
        },
      ]
      for (const item of invalid) {
        const proof = rehashInspection(item)
        expect(
          await rejected(() =>
            f.classifier.classify(proof, {
              ...f.classificationCommand,
              expectedIdentityHash: proof.snapshotHash,
            }),
          ),
        ).toBeInstanceOf(HistoryClassificationReviewRequiredError)
      }
      for (const key of ['expectedPlanHash', 'expectedSourceHash', 'expectedIdentityHash'] as const)
        expect(
          await rejected(() =>
            f.classifier.classify(f.inspection, {
              ...f.classificationCommand,
              [key]: '0'.repeat(64),
            }),
          ),
        ).toBeInstanceOf(HistoryClassificationConflictError)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassifications)
          .where(eq(conversationHistoryClassifications.conversationId, f.id)),
      ).toHaveLength(0)
    })

    test('classificação histórica serializa nonce e mantém recibo original com nova sessão e fatos alterados', async () => {
      const f = await historicalClassificationFixture(),
        results = await Promise.all([
          f.classifier.classify(f.inspection, f.classificationCommand),
          f.classifier.classify(f.inspection, f.classificationCommand),
        ])
      expect(results.map((row) => row.state).sort()).toEqual(['recorded', 'replayed'])
      expect(results[0]?.classification).toEqual(results[1]?.classification)
      const actor = { ...f.proof.request.actor, sessionId: randomUUID() },
        renewed = rehashInspection({
          ...f.inspection,
          request: { actor, ids: [f.userId] },
          operator: { ...f.proof, request: { actor, action: 'manage' }, userVersion: 3 },
          records: [{ id: f.userId, account: null, profile: null, creation: null }],
        })
      await current()
        .db.update(teacherThreads)
        .set({ title: 'Fonte editada após decisão' })
        .where(eq(teacherThreads.id, f.id))
      expect(await f.classifier.classify(renewed, f.classificationCommand)).toEqual({
        state: 'replayed',
        classification: results[0]?.classification,
      })
      expect(
        await rejected(() =>
          f.classifier.classify(renewed, {
            ...f.classificationCommand,
            reason: 'Outro motivo exige nova operação de revisão.',
          }),
        ),
      ).toBeInstanceOf(HistoryClassificationConflictError)
      const other = staffProof('manage'),
        otherSource = {
          ...renewed,
          request: { actor: other.request.actor, ids: [f.userId] },
          operator: { ...other, role: 'admin' as const },
        }
      expect(
        await rejected(() => f.classifier.classify(otherSource, f.classificationCommand)),
      ).toBeInstanceOf(HistoryClassificationConflictError)
    })

    test('classificação histórica exige cabeça global entre coortes e replay não desfaz substituição', async () => {
      const f = await historicalClassificationFixture(),
        first = await f.classifier.classify(f.inspection, f.classificationCommand)
      await current()
        .db.update(teacherThreads)
        .set({ title: 'Nova revisão do histórico' })
        .where(eq(teacherThreads.id, f.id))
      const newPlan = (await f.repo.capture(f.proof, { ...f.command, id: randomUUID() })).plan,
        candidate = newPlan.candidates[0]
      if (!candidate) throw new Error('Nova fonte ausente.')
      const next: ClassifyConversationHistory = {
        ...f.classificationCommand,
        id: randomUUID(),
        planId: newPlan.id,
        expectedPlanHash: newPlan.sourceHash,
        expectedSourceHash: candidate.sourceHash,
        decision: { state: 'needs_review' },
      }
      expect(await rejected(() => f.classifier.classify(f.inspection, next))).toBeInstanceOf(
        HistoryClassificationConflictError,
      )
      const accepted = await f.classifier.classify(f.inspection, {
        ...next,
        replaces: first.classification.id,
      })
      expect((await f.classifier.classify(f.inspection, f.classificationCommand)).state).toBe(
        'replayed',
      )
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassificationHeads)
          .where(eq(conversationHistoryClassificationHeads.conversationId, f.id)),
      ).toMatchObject([{ planId: newPlan.id, classificationId: accepted.classification.id }])
    })

    test('classificação histórica respeita perfil terminal e cerca do operador, sem adotar origem de outra identidade', async () => {
      const f = await historicalClassificationFixture()
      await current().db.insert(canonicalLearnerProfiles).values({
        profileId: f.userId,
        creatorAccountSnapshotId: f.creator,
        createdAt: clock(),
        deletedAt: clock(),
      })
      expect(
        await rejected(() => f.classifier.classify(f.inspection, f.classificationCommand)),
      ).toBeInstanceOf(LearnerProfileConflictError)
      await current()
        .db.delete(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, f.userId))
      await current()
        .db.insert(canonicalLearnerProfiles)
        .values({ profileId: f.userId, creatorAccountSnapshotId: randomUUID(), createdAt: clock() })
      expect(
        await rejected(() => f.classifier.classify(f.inspection, f.classificationCommand)),
      ).toBeInstanceOf(LearnerProfileConflictError)
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.proof.request.actor.userId, createdAt: clock() })
      expect(
        await rejected(() => f.classifier.classify(f.inspection, f.classificationCommand)),
      ).toBeInstanceOf(ForbiddenError)
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassifications)
          .where(eq(conversationHistoryClassifications.conversationId, f.id)),
      ).toHaveLength(0)
    })

    test('classificação histórica recusa contexto vazio incompatível com o destino', async () => {
      const f = await historicalClassificationFixture()
      await current()
        .db.update(teacherThreads)
        .set({ contextType: 'pinta_recovery', contextRef: '' })
        .where(eq(teacherThreads.id, f.id))
      const plan = (await f.repo.capture(f.proof, { ...f.command, id: randomUUID() })).plan,
        candidate = plan.candidates[0]
      if (!candidate) throw new Error('Fonte ausente.')
      const failure = await rejectedOrNull(() =>
        f.classifier.classify(f.inspection, {
          ...f.classificationCommand,
          planId: plan.id,
          expectedPlanHash: plan.sourceHash,
          expectedSourceHash: candidate.sourceHash,
        }),
      )
      expect(failure).toBeInstanceOf(HistoryClassificationReviewRequiredError)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
    })

    test('classificação histórica desfaz tudo quando a fonte muda durante INSERT', async () => {
      const f = await historicalClassificationFixture(),
        locked = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      await current().db.execute(
        sql`create function members.test_block_history_decision() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:history-decision',0)); return NEW; end $$`,
      )
      await current().db.execute(
        sql`create trigger test_block_history_decision before insert on members.conversation_history_classifications for each row execute function members.test_block_history_decision()`,
      )
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('storage-test:history-decision',0))`,
        )
        locked.resolve()
        await release.promise
      })
      await locked.promise
      const pending = rejectedOrNull(() =>
        f.classifier.classify(f.inspection, f.classificationCommand),
      )
      try {
        await waitForDatabaseWait()
        await current()
          .db.update(teacherThreads)
          .set({ title: 'Fonte alterada durante aprovação' })
          .where(eq(teacherThreads.id, f.id))
        release.resolve()
        expect(await pending).toBeInstanceOf(HistoryClassificationConflictError)
      } finally {
        release.resolve()
        await holder
        await pending
        await current().db.execute(
          sql`drop trigger test_block_history_decision on members.conversation_history_classifications`,
        )
        await current().db.execute(sql`drop function members.test_block_history_decision()`)
      }
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassificationHeads)
          .where(eq(conversationHistoryClassificationHeads.conversationId, f.id)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassifications)
          .where(eq(conversationHistoryClassifications.id, f.classificationCommand.id)),
      ).toHaveLength(0)
    })

    test('classificação histórica conserva prazo e comando capturados durante espera SQL', async () => {
      const f = await historicalClassificationFixture(),
        locked = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      let time = base
      const classifier = new DrizzleConversationHistoryClassificationRepository(
        current().db,
        () => new Date(time),
      )
      await current().db.execute(
        sql`create function members.test_expire_history_decision() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:history-expiration',0)); return NEW; end $$`,
      )
      await current().db.execute(
        sql`create trigger test_expire_history_decision before insert on members.conversation_history_classifications for each row execute function members.test_expire_history_decision()`,
      )
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('storage-test:history-expiration',0))`,
        )
        locked.resolve()
        await release.promise
      })
      await locked.promise
      const pending = rejectedOrNull(() =>
        classifier.classify(f.inspection, f.classificationCommand),
      )
      try {
        await waitForDatabaseWait()
        time = base + 2000
        const mutable = f.inspection.operator as ResolvedStaffConversationAuthorization
        mutable.validUntil = new Date(base + 4000).toISOString()
        f.classificationCommand.reason = 'Motivo alterado durante a operação em andamento.'
        release.resolve()
        expect(await pending).toBeInstanceOf(HistoryIdentitySourceUnavailableError)
      } finally {
        release.resolve()
        await holder
        await pending
        await current().db.execute(
          sql`drop trigger test_expire_history_decision on members.conversation_history_classifications`,
        )
        await current().db.execute(sql`drop function members.test_expire_history_decision()`)
      }
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassificationHeads)
          .where(eq(conversationHistoryClassificationHeads.conversationId, f.id)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassifications)
          .where(eq(conversationHistoryClassifications.id, f.classificationCommand.id)),
      ).toHaveLength(0)
    })

    test('classificação histórica não aprova conta adulta removida ou origem legada de outra conta', async () => {
      const f = await historicalClassificationFixture(),
        record = f.inspection.records[0],
        command: ClassifyConversationHistory = {
          ...f.classificationCommand,
          decision: {
            state: 'classified',
            basis: 'reviewed_personal_history',
            subjectKind: 'adult_account',
          },
        }
      if (!record?.account) throw new Error('Fonte adulta ausente.')
      const marked = rehashInspection({
        ...f.inspection,
        records: [{ ...record, account: { ...record.account, removalMarked: true } }],
      })
      expect(
        await rejected(() =>
          f.classifier.classify(marked, { ...command, expectedIdentityHash: marked.snapshotHash }),
        ),
      ).toBeInstanceOf(HistoryClassificationReviewRequiredError)
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.userId, createdAt: clock() })
      expect(await rejected(() => f.classifier.classify(f.inspection, command))).toBeInstanceOf(
        HistoryClassificationReviewRequiredError,
      )
      await current()
        .db.delete(accountDeletionFences)
        .where(eq(accountDeletionFences.accountId, f.userId))
      await current()
        .db.update(teacherThreads)
        .set({ accountId: randomUUID() })
        .where(eq(teacherThreads.id, f.id))
      const plan = (await f.repo.capture(f.proof, { ...f.command, id: randomUUID() })).plan,
        candidate = plan.candidates[0]
      if (!candidate) throw new Error('Fonte ausente.')
      expect(
        await rejected(() =>
          f.classifier.classify(f.inspection, {
            ...command,
            planId: plan.id,
            expectedPlanHash: plan.sourceHash,
            expectedSourceHash: candidate.sourceHash,
          }),
        ),
      ).toBeInstanceOf(HistoryClassificationReviewRequiredError)
      expect(
        await current()
          .db.select()
          .from(conversationHistoryClassifications)
          .where(eq(conversationHistoryClassifications.conversationId, f.id)),
      ).toHaveLength(0)
    })

    test('classificação histórica exige reconciliação quando o ID já existe no destino e FK não aceita outra conversa', async () => {
      const f = await historicalClassificationFixture()
      await current().db.insert(learningConversations).values({
        id: f.id,
        subjectKind: 'adult_account',
        subjectId: f.userId,
        creatorAccountSnapshotId: f.userId,
        audience: 'kids',
        scopeKey: 'profile',
        contextType: 'general',
        contextRef: null,
        workflowStatus: 'resolved',
        lastMessageSequence: 0,
        studentReadSequence: 0,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      try {
        expect(
          await rejected(() => f.classifier.classify(f.inspection, f.classificationCommand)),
        ).toBeInstanceOf(HistoryClassificationConflictError)
        expect(
          await current()
            .db.select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, f.userId)),
        ).toHaveLength(0)
      } finally {
        await current().db.delete(learningConversations).where(eq(learningConversations.id, f.id))
      }
      const receipt = await f.classifier.classify(f.inspection, f.classificationCommand)
      const wrongHead = await rejectedOrNull(() =>
        current().db.insert(conversationHistoryClassificationHeads).values({
          conversationId: randomUUID(),
          planId: f.classificationCommand.planId,
          classificationId: receipt.classification.id,
        }),
      )
      expect(wrongHead === null).toBe(false)
    })

    test('classificação histórica não admite namespace parcial no CHECK', async () => {
      const { id, userId, proof, command, repo } = await historicalCaptureFixture()
      await repo.capture(proof, command)
      const failure = await rejectedOrNull(() =>
        current()
          .db.insert(conversationHistoryClassifications)
          .values({
            id: randomUUID(),
            planId: command.id,
            conversationId: id,
            sourceUserId: userId,
            requestHash: 'a'.repeat(64),
            planHash: 'a'.repeat(64),
            sourceHash: 'a'.repeat(64),
            identityHash: 'a'.repeat(64),
            identityRecords: [{ id: userId, account: null, profile: null, creation: null }],
            state: 'classified',
            subjectKind: null,
            creatorAccountSnapshotId: userId,
            audience: 'kids',
            scopeKey: 'profile',
            reason: 'Revisão explícita da integridade do namespace.',
            replacesId: null,
            actorId: proof.request.actor.userId,
            actorSessionSnapshotId: proof.request.actor.sessionId,
            actorVersion: 0,
            actorRole: 'admin',
            authorityCheckedAt: clock(),
            authorityValidUntil: new Date(base + 2000),
            createdAt: clock(),
          }),
      )
      expect(failure === null).toBe(false)
    })

    test('captura histórica guarda coorte e hashes imutáveis sem classificar, copiar mensagens ou renovar fonte', async () => {
      const { id, userId, proof, command, repo } = await historicalCaptureFixture(),
        first = await repo.capture(proof, command)
      expect(first.state).toBe('recorded')
      expect(first.plan.candidates).toHaveLength(1)
      expect(first.plan.candidates[0]).toMatchObject({
        id,
        subjectId: userId,
        historicalAccountId: null,
      })
      expect(first.plan.sourceHash).toMatch(/^[a-f0-9]{64}$/)
      expect(await repo.read(proof, command.id)).toEqual(first.plan)
      await current()
        .db.update(teacherThreads)
        .set({ title: 'Fonte mudou após captura' })
        .where(eq(teacherThreads.id, id))
      const latest = await new DrizzleConversationHistoryReader(current().db, clock).preview(
        proof,
        { kind: 'start', limit: 2 },
      )
      expect(latest.candidates[0]?.sourceHash).not.toBe(first.plan.candidates[0]?.sourceHash)
      const renewed = {
        ...proof,
        request: { ...proof.request, actor: { ...proof.request.actor, sessionId: randomUUID() } },
        userVersion: 9,
      }
      expect(
        await new DrizzleConversationHistoryPlanRepository(current().db, clock).capture(
          renewed,
          command,
        ),
      ).toEqual({ plan: first.plan, state: 'replayed' })
      await current().db.delete(teacherThreads).where(eq(teacherThreads.id, id))
      expect(await repo.read(renewed, command.id)).toEqual(first.plan)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, userId)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, id)),
      ).toHaveLength(0)
      const [stored] = await current()
        .db.select()
        .from(conversationHistoryPlans)
        .where(eq(conversationHistoryPlans.id, command.id))
      expect(stored).toMatchObject({
        actorId: proof.request.actor.userId,
        actorSessionSnapshotId: proof.request.actor.sessionId,
        actorVersion: 0,
        itemCount: 1,
      })
    })

    test('captura histórica correlaciona nonce, pedido e operador e serializa repetição concorrente', async () => {
      const { proof, command, repo } = await historicalCaptureFixture(),
        outcomes = await Promise.all([repo.capture(proof, command), repo.capture(proof, command)])
      expect(outcomes.map((r) => r.state).sort()).toEqual(['recorded', 'replayed'])
      expect(outcomes[0]?.plan).toEqual(outcomes[1]?.plan)
      for (const changed of [
        { ...command, limit: 1 },
        { ...command, reason: 'Outro motivo de captura.' },
        { ...command, after: randomUUID() },
      ])
        expect(await rejected(() => repo.capture(proof, changed))).toBeInstanceOf(
          LearningConflictError,
        )
      expect(
        await rejected(() => repo.capture({ ...staffProof('manage'), role: 'admin' }, command)),
      ).toBeInstanceOf(LearningConflictError)
      expect((await repo.capture(proof, { ...command, id: command.id.toUpperCase() })).state).toBe(
        'replayed',
      )
      expect(
        await current()
          .db.select()
          .from(conversationHistoryItems)
          .where(eq(conversationHistoryItems.planId, command.id)),
      ).toHaveLength(1)
    })

    test('captura histórica vazia mantém resultado aceito mesmo com nova fonte posterior', async () => {
      const proof = { ...staffProof('manage'), role: 'admin' as const },
        command = {
          id: randomUUID(),
          after: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
          limit: 2,
          reason: 'Conferir faixa sem histórico.',
        },
        repo = new DrizzleConversationHistoryPlanRepository(current().db, clock),
        empty = await repo.capture(proof, command)
      expect(empty.plan).toMatchObject({ after: command.after, upperBound: null, candidates: [] })
      await current().db.insert(teacherThreads).values({
        id: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
        userId: randomUUID(),
        accountId: null,
        audience: 'kids',
        contextType: 'general',
        contextRef: null,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      expect(await repo.capture(proof, command)).toEqual({ plan: empty.plan, state: 'replayed' })
      expect(
        (await repo.capture(proof, { ...command, id: randomUUID() })).plan.candidates,
      ).toHaveLength(1)
    })

    test('captura histórica detecta ledger divergente sem reconstruir ou reparar pela fonte atual', async () => {
      const { proof, command, repo } = await historicalCaptureFixture()
      await repo.capture(proof, command)
      await current()
        .db.update(conversationHistoryItems)
        .set({ messageCount: 1 })
        .where(eq(conversationHistoryItems.planId, command.id))
      expect(await rejected(() => repo.read(proof, command.id))).toBeInstanceOf(
        LearningConflictError,
      )
      expect(await rejected(() => repo.capture(proof, command))).toBeInstanceOf(
        LearningConflictError,
      )
      await current()
        .db.update(conversationHistoryItems)
        .set({ messageCount: 0 })
        .where(eq(conversationHistoryItems.planId, command.id))
      await current()
        .db.update(conversationHistoryPlans)
        .set({ command: { ...command, reason: 'Motivo adulterado após captura.' } })
        .where(eq(conversationHistoryPlans.id, command.id))
      expect(await rejected(() => repo.read(proof, command.id))).toBeInstanceOf(
        LearningConflictError,
      )
    })

    test('captura histórica desfaz plano e itens se o prazo vence durante INSERT, apesar de mutação externa', async () => {
      const { proof, command } = await historicalCaptureFixture()
      let time = base
      const repo = new DrizzleConversationHistoryPlanRepository(current().db, () => new Date(time)),
        locked = Promise.withResolvers<void>(),
        release = Promise.withResolvers<void>()
      await current().db.execute(
        sql`create function members.test_block_history_capture() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:history-capture',0)); return NEW; end $$`,
      )
      await current().db.execute(
        sql`create trigger test_block_history_capture before insert on members.conversation_history_items for each row execute function members.test_block_history_capture()`,
      )
      const holder = current().db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('storage-test:history-capture',0))`,
        )
        locked.resolve()
        await release.promise
      })
      await locked.promise
      const pending = rejectedOrNull(() => repo.capture(proof, command))
      try {
        await waitForDatabaseWait()
        time = base + 2000
        proof.validUntil = new Date(base + 4000).toISOString()
        command.reason = 'Motivo alterado durante espera.'
        release.resolve()
        expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
      } finally {
        release.resolve()
        await holder
        await pending
        await current().db.execute(
          sql`drop trigger test_block_history_capture on members.conversation_history_items`,
        )
        await current().db.execute(sql`drop function members.test_block_history_capture()`)
      }
      expect(
        await current()
          .db.select()
          .from(conversationHistoryPlans)
          .where(eq(conversationHistoryPlans.id, command.id)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(conversationHistoryItems)
          .where(eq(conversationHistoryItems.planId, command.id)),
      ).toHaveLength(0)
    })
  })

  async function teamInboxFixture() {
    const c = child(),
      learner = conversations(),
      receipt = await learner.post(
        c.scope,
        conversationScope,
        conversationPost('Texto da pergunta'),
        conversationMetadata,
      )
    return {
      c,
      learner,
      receipt,
      target: staffTarget(c),
      proof: staffProof(),
      staff: new DrizzleStaffConversationRepository(current().db, clock),
      inbox: new DrizzleSystemTeamConversationInboxReader(current().db, clock),
      query: {
        audience: 'kids' as const,
        subject: { kind: 'learner_profile' as const, profileId: c.profileId },
      },
    }
  }

  test('caixa canônica da equipe preserva preview, filtros e contadores por staff sem marcar lido', async () => {
    const f = await teamInboxFixture(),
      first = await f.inbox.read(f.proof, f.query)
    expect(first).toMatchObject({
      total: 1,
      unreadCount: 1,
      nextCursor: null,
      conversations: [
        {
          id: f.receipt.conversationId,
          unread: true,
          messageCount: 1,
          lastMessagePreview: 'Texto da pergunta',
          lastMessageRole: 'student',
        },
      ],
    })
    expect((await f.inbox.read(f.proof, { ...f.query, workflowStatus: 'resolved' })).total).toBe(0)
    expect((await f.inbox.read(f.proof, { ...f.query, contextType: 'general' })).total).toBe(0)
    expect((await f.inbox.read(f.proof, { ...f.query, courseId: randomUUID() })).total).toBe(0)
    expect(
      await current()
        .db.select()
        .from(learningConversationStaffReads)
        .where(eq(learningConversationStaffReads.conversationId, f.receipt.conversationId)),
    ).toHaveLength(0)
    await f.staff.markRead(f.proof, f.target, f.receipt.conversationId)
    expect(await f.inbox.read(f.proof, { ...f.query, unreadOnly: true })).toMatchObject({
      total: 0,
      unreadCount: 0,
      conversations: [],
    })
    expect((await f.inbox.read(staffProof(), f.query)).unreadCount).toBe(1)
  })

  test('caixa canônica da equipe pagina com microssegundos e mantém totais além do cursor', async () => {
    const f = await teamInboxFixture(),
      second = await f.learner.post(
        f.c.scope,
        conversationScope,
        {
          ...conversationPost('x'.repeat(200)),
          target: { kind: 'context', contextType: 'general', contextRef: null },
        },
        conversationMetadata,
      )
    await current()
      .sql`update members.learning_conversations set last_message_at='2026-12-01T00:00:00.123456Z' where id=${f.receipt.conversationId}`
    await current()
      .sql`update members.learning_conversations set last_message_at='2026-12-01T00:00:00.123457Z' where id=${second.conversationId}`
    const first = await f.inbox.read(f.proof, { ...f.query, limit: 1 })
    expect(first).toMatchObject({
      total: 2,
      unreadCount: 2,
      nextCursor: { lastMessageAt: '2026-12-01T00:00:00.123457Z', id: second.conversationId },
      conversations: [
        { id: second.conversationId, messageCount: 1, lastMessagePreview: 'x'.repeat(140) },
      ],
    })
    if (!first.nextCursor) throw new Error('Cursor ausente.')
    expect(
      await f.inbox.read(f.proof, { ...f.query, limit: 1, before: first.nextCursor }),
    ).toMatchObject({
      total: 2,
      unreadCount: 2,
      nextCursor: null,
      conversations: [
        { id: f.receipt.conversationId, lastMessageAt: '2026-12-01T00:00:00.123456Z' },
      ],
    })
  })

  test('caixa canônica da equipe separa UUID adulto/criança, escopo e lifecycle sem cerca do criador', async () => {
    const f = await teamInboxFixture(),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: f.c.profileId,
      },
      adultReceipt = await f.learner.post(
        adult,
        conversationScope,
        conversationPost('Pergunta adulta'),
        conversationMetadata,
      )
    await f.learner.post(
      f.c.scope,
      { ...conversationScope, scopeKey: 'workshop:outra' },
      conversationPost('Outra oficina'),
      conversationMetadata,
    )
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.c.creator, createdAt: clock() })
    expect((await f.inbox.read(f.proof, f.query)).conversations.map((row) => row.id)).toEqual([
      f.receipt.conversationId,
    ])
    expect(
      (
        await f.inbox.read(f.proof, {
          ...f.query,
          subject: { kind: 'adult_account', accountId: f.c.profileId },
        })
      ).conversations.map((row) => row.id),
    ).toEqual([adultReceipt.conversationId])
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.c.profileId, createdAt: clock() })
    expect(
      (
        await f.inbox.read(f.proof, {
          ...f.query,
          subject: { kind: 'adult_account', accountId: f.c.profileId },
        })
      ).total,
    ).toBe(0)
    expect((await f.inbox.read(f.proof, f.query)).total).toBe(1)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, f.c.profileId))
    expect((await f.inbox.read(f.proof, f.query)).total).toBe(0)
  })

  test('caixa canônica da equipe omite broadcast sem resposta e conserva o filtro após resposta do aluno', async () => {
    const f = await teamInboxFixture()
    // Simulates the persisted shape of a delivered broadcast; no synthetic worker authority.
    await current()
      .sql`update members.learning_conversations set broadcast_id=${randomUUID()} where id=${f.receipt.conversationId}`
    await current()
      .sql`update members.learning_conversation_messages set author_role='teacher',author_id=${f.proof.request.actor.userId} where conversation_id=${f.receipt.conversationId}`
    expect((await f.inbox.read(f.proof, f.query)).total).toBe(0)
    await f.learner.post(
      f.c.scope,
      conversationScope,
      {
        ...conversationPost('Respondendo ao recado'),
        target: { kind: 'conversation', conversationId: f.receipt.conversationId },
      },
      conversationMetadata,
    )
    expect(await f.inbox.read(f.proof, f.query)).toMatchObject({
      total: 1,
      unreadCount: 1,
      conversations: [{ messageCount: 2, lastMessageRole: 'student' }],
    })
  })

  legacySourceTest(
    'caixa canônica da equipe bloqueia histórico pendente em vez de apresentar caixa parcial',
    async () => {
      const f = await pendingInboxFixture()
      await freezeUnreviewedConversationSource()
      expect(await rejected(() => f.inbox.read(f.proof, f.query))).toBeInstanceOf(
        ConversationSourceUnavailableError,
      )
      expect(await current().db.select().from(learningConversations)).toMatchObject([
        { id: f.conversationId, lastMessageSequence: 1, studentReadSequence: 0 },
      ])
      expect(await current().db.select().from(learningConversationStaffReads)).toHaveLength(0)
    },
  )

  test('caixa canônica da equipe exige finalidade, prazo e operador ativo', async () => {
    const f = await teamInboxFixture()
    expect(await rejected(() => f.inbox.read(staffProof('reply'), f.query))).toBeInstanceOf(
      ForbiddenError,
    )
    expect(
      await rejected(() =>
        f.inbox.read(
          {
            ...f.proof,
            checkedAt: new Date(base - 1000).toISOString(),
            validUntil: new Date(base).toISOString(),
          },
          f.query,
        ),
      ),
    ).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.proof.request.actor.userId, createdAt: clock() })
    expect(await rejected(() => f.inbox.read(f.proof, f.query))).toBeInstanceOf(ForbiddenError)
  })

  test('workflow canônico da equipe compara estado observado sem alterar mensagens ou watermarks', async () => {
    const f = await teamInboxFixture(),
      command = {
        conversationId: f.receipt.conversationId,
        expected: { lastMessageSequence: 1, workflowStatus: 'waiting_teacher' as const },
        workflowStatus: 'resolved' as const,
      },
      before = await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, f.receipt.conversationId)),
      result = await f.staff.setWorkflow(
        staffProof('manage', f.proof.request.actor),
        f.target,
        command,
      )
    expect(result).toMatchObject({ workflowStatus: 'resolved', unread: true })
    expect(
      await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, f.receipt.conversationId)),
    ).toEqual(before.map((row) => ({ ...row, workflowStatus: 'resolved' })))
    expect(
      await current()
        .db.select()
        .from(learningConversationStaffReads)
        .where(eq(learningConversationStaffReads.conversationId, f.receipt.conversationId)),
    ).toHaveLength(0)
    expect(
      await rejected(() =>
        f.staff.setWorkflow(staffProof('manage', f.proof.request.actor), f.target, command),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(await rejected(() => f.staff.setWorkflow(f.proof, f.target, command))).toBeInstanceOf(
      ForbiddenError,
    )
  })

  test('workflow canônico da equipe não resolve sobre nova mensagem e rejeita sujeito diferente', async () => {
    const f = await teamInboxFixture(),
      proof = staffProof('manage', f.proof.request.actor),
      command = {
        conversationId: f.receipt.conversationId,
        expected: { lastMessageSequence: 1, workflowStatus: 'waiting_teacher' as const },
        workflowStatus: 'resolved' as const,
      }
    await f.learner.post(
      f.c.scope,
      conversationScope,
      {
        ...conversationPost('Pergunta nova'),
        target: { kind: 'conversation', conversationId: f.receipt.conversationId },
      },
      conversationMetadata,
    )
    expect(await rejected(() => f.staff.setWorkflow(proof, f.target, command))).toBeInstanceOf(
      LearningConflictError,
    )
    const other = child()
    await f.learner.post(other.scope, conversationScope, conversationPost(), conversationMetadata)
    expect(
      await rejected(() =>
        f.staff.setWorkflow(proof, staffTarget(other), {
          ...command,
          expected: { ...command.expected, lastMessageSequence: 2 },
        }),
      ),
    ).toBeInstanceOf(ContentNotFoundError)
    expect(
      (await f.staff.read(f.proof, f.target, f.receipt.conversationId)).conversation.workflowStatus,
    ).toBe('waiting_teacher')
  })

  test('caixa canônica da equipe mostra título atual sem reclassificar conversa quando curso muda ou é apagado', async () => {
    const f = await teamInboxFixture(),
      courseId = randomUUID()
    await current()
      .db.insert(courses)
      .values({
        id: courseId,
        slug: `inbox-${courseId}`,
        title: 'Curso original',
        audience: 'kids',
        status: 'published',
        createdAt: clock(),
        updatedAt: clock(),
      })
    await current()
      .db.update(learningConversations)
      .set({ courseId })
      .where(eq(learningConversations.id, f.receipt.conversationId))
    expect(
      (await f.inbox.read(f.proof, { ...f.query, courseId })).conversations[0]?.courseTitle,
    ).toBe('Curso original')
    await current()
      .db.update(courses)
      .set({ audience: 'adult', title: 'Título atual' })
      .where(eq(courses.id, courseId))
    expect((await f.inbox.read(f.proof, f.query)).conversations[0]).toMatchObject({
      courseTitle: 'Título atual',
      subject: f.query.subject,
      audience: 'kids',
    })
    await current().db.delete(courses).where(eq(courses.id, courseId))
    expect((await f.inbox.read(f.proof, { ...f.query, courseId })).conversations[0]).toMatchObject({
      courseTitle: null,
      courseId,
      subject: f.query.subject,
    })
  })

  test('workflow canônico da equipe reverte UPDATE se autorização vence durante efeito SQL', async () => {
    const f = await teamInboxFixture(),
      command = {
        conversationId: f.receipt.conversationId,
        expected: { lastMessageSequence: 1, workflowStatus: 'waiting_teacher' as const },
        workflowStatus: 'resolved' as const,
      },
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleStaffConversationRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_staff_workflow() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:staff-workflow',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_staff_workflow before update on members.learning_conversations for each row execute function members.test_block_staff_workflow()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('storage-test:staff-workflow',0))`,
      )
      entered.resolve()
      await release.promise
    })
    await entered.promise
    const pending = rejectedOrNull(() =>
      repo.setWorkflow(staffProof('manage', f.proof.request.actor), f.target, command),
    )
    try {
      await waitForDatabaseWait()
      time = base + 2000
      command.workflowStatus = 'resolved'
      release.resolve()
      expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_staff_workflow on members.learning_conversations`,
      )
      await current().db.execute(sql`drop function members.test_block_staff_workflow()`)
    }
    expect(
      (await f.staff.read(f.proof, f.target, f.receipt.conversationId)).conversation.workflowStatus,
    ).toBe('waiting_teacher')
    expect(
      await current()
        .db.select()
        .from(learningConversationStaffReads)
        .where(eq(learningConversationStaffReads.conversationId, f.receipt.conversationId)),
    ).toHaveLength(0)
  })

  function teamReadFixture(f: Awaited<ReturnType<typeof teamInboxFixture>>) {
    return {
      repo: new DrizzleSystemTeamConversationReadRepository(current().db, clock),
      command: {
        audience: 'kids' as const,
        items: [
          {
            subject: f.query.subject,
            conversationId: f.receipt.conversationId,
            throughSequence: 1,
          },
        ],
      },
    }
  }

  test.skipIf(process.env.SZ_FAMILY_TEAM_READ_PROFILE !== '1')(
    'perfil de consultas da leitura em lote da equipe com PostgreSQL real',
    async () => {
      const fixtures = []
      for (let index = 0; index < 50; index++) fixtures.push(await teamInboxFixture())
      const proof = staffProof(),
        queries: string[] = [],
        observed = drizzle(current().sql, {
          schema,
          casing: 'snake_case',
          logger: {
            logQuery(query) {
              queries.push(query)
            },
          },
        }),
        repo = new DrizzleSystemTeamConversationReadRepository(observed, clock)
      for (const size of [1, 10, 50]) {
        const command = {
          audience: 'kids' as const,
          items: fixtures.slice(0, size).map((f) => ({
            subject: f.query.subject,
            conversationId: f.receipt.conversationId,
            throughSequence: 1,
          })),
        }
        for (let warmup = 0; warmup < 3; warmup++) await repo.mark(proof, command)
        const samples: {
          ms: number
          queries: number
          ownershipQueries: number
          groups: Record<string, number>
        }[] = []
        let golden: string | null = null
        for (let run = 0; run < 10; run++) {
          queries.length = 0
          const start = performance.now(),
            result = await repo.mark(proof, command),
            elapsed = performance.now() - start,
            digest = sha256Hex(
              JSON.stringify(
                result.conversations
                  .map((row) => ({
                    index: command.items.findIndex((item) => item.conversationId === row.id),
                    readSequence: row.readSequence,
                    changed: row.changed,
                  }))
                  .sort((a, b) => a.index - b.index),
              ),
            )
          expect(result.conversations).toHaveLength(size)
          expect(result.conversations.map((row) => row.id)).toEqual(
            command.items.map((item) => item.conversationId).sort(),
          )
          expect(result.conversations.every((row) => row.readSequence === 1 && !row.changed)).toBe(
            true,
          )
          if (golden === null) golden = digest
          else expect(digest).toBe(golden)
          const groups: Record<string, number> = {}
          for (const raw of queries) {
            const query = raw.trim()
            const group = query.includes('help_routes')
              ? 'school_ownership'
              : query.includes('pg_advisory_xact_lock')
                ? 'account_lock'
                : query.includes('insert into') &&
                    query.includes('learning_conversation_staff_reads')
                  ? 'read_upsert'
                  : query.startsWith('select') &&
                      query.includes('learning_conversation_staff_reads')
                    ? 'previous_read'
                    : query.includes('learning_conversation_messages')
                      ? 'message_cut'
                      : query.includes('canonical_learner_profiles')
                        ? 'profile_lock'
                        : 'other'
            groups[group] = (groups[group] ?? 0) + 1
          }
          samples.push({
            ms: elapsed,
            queries: queries.length,
            ownershipQueries: groups.school_ownership ?? 0,
            groups,
          })
        }
        const elapsed = samples.map((sample) => sample.ms).sort((a, b) => a - b)
        console.log(
          JSON.stringify({
            kind: 'family-team-read-profile',
            size,
            warmups: 3,
            runs: 10,
            medianMs: elapsed[4],
            maxMs: elapsed.at(-1),
            golden,
            samples,
          }),
        )
        expect(samples.every((sample) => sample.ownershipQueries <= 1)).toBe(true)
        expect(samples.every((sample) => (sample.groups.read_upsert ?? 0) <= 1)).toBe(true)
      }
    },
    60_000,
  )

  test('leitura em lote da equipe marca só o corte observado e mantém mensagens novas não lidas', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f)
    await f.learner.post(
      f.c.scope,
      conversationScope,
      {
        ...conversationPost('Pergunta chegou depois de abrir a caixa'),
        target: { kind: 'conversation', conversationId: f.receipt.conversationId },
      },
      conversationMetadata,
    )
    expect(await g.repo.mark(f.proof, g.command)).toEqual({
      conversations: [{ id: f.receipt.conversationId, readSequence: 1, changed: true }],
    })
    expect((await f.inbox.read(f.proof, f.query)).unreadCount).toBe(1)
    expect(
      await g.repo.mark(f.proof, {
        ...g.command,
        items: g.command.items.map((item) => ({ ...item, throughSequence: 2 })),
      }),
    ).toEqual({ conversations: [{ id: f.receipt.conversationId, readSequence: 2, changed: true }] })
    expect((await f.inbox.read(f.proof, f.query)).unreadCount).toBe(0)
    expect((await f.inbox.read(staffProof(), f.query)).unreadCount).toBe(1)
    expect(
      (await f.staff.read(f.proof, f.target, f.receipt.conversationId)).conversation.workflowStatus,
    ).toBe('waiting_teacher')
  })

  test('leitura em lote da equipe não reduz watermark individual superior e repetir estado é idempotente', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f)
    await f.learner.post(
      f.c.scope,
      conversationScope,
      {
        ...conversationPost('Mais uma mensagem'),
        target: { kind: 'conversation', conversationId: f.receipt.conversationId },
      },
      conversationMetadata,
    )
    await f.staff.markRead(f.proof, f.target, f.receipt.conversationId)
    const [before] = await current()
      .db.select()
      .from(learningConversations)
      .where(eq(learningConversations.id, f.receipt.conversationId))
    expect(await g.repo.mark(f.proof, g.command)).toEqual({
      conversations: [{ id: f.receipt.conversationId, readSequence: 2, changed: false }],
    })
    expect(await g.repo.mark(f.proof, g.command)).toEqual({
      conversations: [{ id: f.receipt.conversationId, readSequence: 2, changed: false }],
    })
    expect(
      (
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.id, f.receipt.conversationId))
      )[0],
    ).toEqual(before)
  })

  test('leitura em lote da equipe preserva timestamp SQL com microssegundos sem tocar leitura infantil', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f),
      exact = '2026-12-01T00:00:00.123456Z'
    await current()
      .sql`update members.learning_conversation_messages set created_at=${exact} where id=${f.receipt.messageId}`
    await g.repo.mark(f.proof, g.command)
    const [row] = await current()
      .sql`select to_char(read_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as exact from members.learning_conversation_staff_reads where conversation_id=${f.receipt.conversationId} and staff_user_id=${f.proof.request.actor.userId}`
    expect(row?.exact).toBe(exact)
    const [conversation] = await current()
      .db.select()
      .from(learningConversations)
      .where(eq(learningConversations.id, f.receipt.conversationId))
    expect(conversation).toMatchObject({
      studentReadSequence: 1,
      lastMessageSequence: 1,
      studentLastReadAt: clock(),
      workflowStatus: 'waiting_teacher',
    })
  })

  test('leitura em lote da equipe separa namespaces UUIDigual e ignora cerca do criador para criança', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: f.c.profileId,
      },
      adultReceipt = await f.learner.post(
        adult,
        conversationScope,
        conversationPost('Adulto'),
        conversationMetadata,
      )
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.c.creator, createdAt: clock() })
    const result = await g.repo.mark(f.proof, {
      audience: 'kids',
      items: [
        ...g.command.items,
        {
          subject: { kind: 'adult_account', accountId: f.c.profileId },
          conversationId: adultReceipt.conversationId,
          throughSequence: 1,
        },
      ],
    })
    expect(result.conversations).toHaveLength(2)
    expect(result.conversations.every((item) => item.readSequence === 1)).toBe(true)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.c.profileId, createdAt: clock() })
    expect(await g.repo.mark(f.proof, g.command)).toMatchObject({
      conversations: [{ changed: false }],
    })
    expect(
      await rejected(() =>
        g.repo.mark(f.proof, {
          audience: 'kids',
          items: [
            {
              subject: { kind: 'adult_account', accountId: f.c.profileId },
              conversationId: adultReceipt.conversationId,
              throughSequence: 1,
            },
          ],
        }),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('leitura em lote da equipe desfaz primeiro watermark quando outra sequência do lote é inválida', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f),
      second = await f.learner.post(
        f.c.scope,
        conversationScope,
        {
          ...conversationPost(),
          target: { kind: 'context', contextType: 'general', contextRef: null },
        },
        conversationMetadata,
      ),
      ordered = [f.receipt.conversationId, second.conversationId].sort(),
      command = {
        audience: 'kids' as const,
        items: ordered.map((id, index) => ({
          subject: f.query.subject,
          conversationId: id,
          throughSequence: index === 0 ? 1 : 2,
        })),
      }
    expect(await rejected(() => g.repo.mark(f.proof, command))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      await current()
        .db.select()
        .from(learningConversationStaffReads)
        .where(
          sql`${learningConversationStaffReads.conversationId} in(${f.receipt.conversationId}::uuid,${second.conversationId}::uuid)`,
        ),
    ).toHaveLength(0)
  })

  test('leitura em lote da equipe recusa alvo de outro sujeito e perfil terminal sem materializar', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f),
      other = child()
    expect(
      await rejected(() =>
        g.repo.mark(f.proof, {
          ...g.command,
          items: g.command.items.map((item) => ({
            ...item,
            subject: { kind: 'learner_profile', profileId: other.profileId },
          })),
        }),
      ),
    ).toBeInstanceOf(ContentNotFoundError)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, other.profileId)),
    ).toHaveLength(0)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, f.c.profileId))
    expect(await rejected(() => g.repo.mark(f.proof, g.command))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(
      await current()
        .db.select()
        .from(learningConversationStaffReads)
        .where(eq(learningConversationStaffReads.conversationId, f.receipt.conversationId)),
    ).toHaveLength(0)
  })

  test('leitura em lote da equipe serializa concorrência inversa e preserva o maior corte', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f),
      second = await f.learner.post(
        f.c.scope,
        conversationScope,
        {
          ...conversationPost(),
          target: { kind: 'context', contextType: 'general', contextRef: null },
        },
        conversationMetadata,
      )
    await f.learner.post(
      f.c.scope,
      conversationScope,
      {
        ...conversationPost(),
        target: { kind: 'conversation', conversationId: f.receipt.conversationId },
      },
      conversationMetadata,
    )
    const item = {
        subject: f.query.subject,
        conversationId: second.conversationId,
        throughSequence: 1,
      },
      lower = { ...g.command, items: [...g.command.items, item] },
      higher = {
        ...g.command,
        items: [item, ...g.command.items.map((row) => ({ ...row, throughSequence: 2 }))],
      }
    await Promise.all([g.repo.mark(f.proof, lower), g.repo.mark(f.proof, higher)])
    expect(
      (
        await current()
          .db.select()
          .from(learningConversationStaffReads)
          .where(eq(learningConversationStaffReads.conversationId, f.receipt.conversationId))
      )[0]?.readSequence,
    ).toBe(2)
    expect((await f.inbox.read(f.proof, f.query)).unreadCount).toBe(0)
  })

  legacySourceTest(
    'leitura em lote da equipe exige finalidade atual, ator sem cerca e nenhuma fonte pendente',
    async () => {
      const f = await pendingInboxFixture(),
        g = {
          repo: new DrizzleSystemTeamConversationReadRepository(current().db, clock),
          command: {
            audience: 'kids' as const,
            items: [
              { subject: f.query.subject, conversationId: f.conversationId, throughSequence: 1 },
            ],
          },
        }
      expect(await rejected(() => g.repo.mark(staffProof('reply'), g.command))).toBeInstanceOf(
        ForbiddenError,
      )
      await freezeUnreviewedConversationSource()
      expect(await rejected(() => g.repo.mark(f.proof, g.command))).toBeInstanceOf(
        ConversationSourceUnavailableError,
      )
      await current()
        .db.insert(accountDeletionFences)
        .values({ accountId: f.proof.request.actor.userId, createdAt: clock() })
      expect(await rejected(() => g.repo.mark(f.proof, g.command))).toBeInstanceOf(ForbiddenError)
      expect(
        await current()
          .db.select()
          .from(learningConversationStaffReads)
          .where(eq(learningConversationStaffReads.conversationId, f.conversationId)),
      ).toHaveLength(0)
    },
  )

  test('leitura em lote da equipe conserva conversa vazia sem inventar leitor de mensagens', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f),
      id = randomUUID()
    await current().db.insert(learningConversations).values({
      id,
      subjectKind: 'learner_profile',
      subjectId: f.c.profileId,
      creatorAccountSnapshotId: f.c.creator,
      audience: 'kids',
      scopeKey: 'profile',
      contextType: 'general',
      workflowStatus: 'waiting_teacher',
      lastMessageSequence: 0,
      studentReadSequence: 0,
      lastMessageAt: clock(),
      createdAt: clock(),
    })
    const command = {
      ...g.command,
      items: [{ subject: f.query.subject, conversationId: id, throughSequence: 0 }],
    }
    expect(await g.repo.mark(f.proof, command)).toEqual({
      conversations: [{ id, readSequence: 0, changed: true }],
    })
    expect(await g.repo.mark(f.proof, command)).toEqual({
      conversations: [{ id, readSequence: 0, changed: false }],
    })
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.conversationId, id)),
    ).toHaveLength(0)
  })

  test('leitura em lote da equipe aceita cinquenta cortes explícitos sem misturar outras conversas', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f),
      items = [...g.command.items]
    for (let i = 1; i < 50; i++) {
      const receipt = await f.learner.post(
        f.c.scope,
        conversationScope,
        {
          ...conversationPost(`Recado ${i}`),
          target: { kind: 'context', contextType: 'general', contextRef: null },
        },
        conversationMetadata,
      )
      items.push({
        subject: f.query.subject,
        conversationId: receipt.conversationId,
        throughSequence: 1,
      })
    }
    expect((await g.repo.mark(f.proof, { ...g.command, items })).conversations).toHaveLength(50)
    expect((await f.inbox.read(f.proof, f.query)).unreadCount).toBe(0)
  })

  test('leitura em lote da equipe reverte lote inteiro quando prazo vence durante gravação e captura o corte original', async () => {
    const f = await teamInboxFixture(),
      g = teamReadFixture(f),
      entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      proof = staffProof(),
      command = structuredClone(g.command)
    let time = base
    const repo = new DrizzleSystemTeamConversationReadRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_team_bulk_read() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:team-bulk-read',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_team_bulk_read before insert on members.learning_conversation_staff_reads for each row execute function members.test_block_team_bulk_read()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('storage-test:team-bulk-read',0))`,
      )
      entered.resolve()
      await release.promise
    })
    await entered.promise
    const pending = rejectedOrNull(() => repo.mark(proof, command))
    try {
      await waitForDatabaseWait()
      time = base + 2000
      proof.validUntil = new Date(base + 4000).toISOString()
      const item = command.items[0]
      if (item) item.throughSequence = 0
      release.resolve()
      expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_team_bulk_read on members.learning_conversation_staff_reads`,
      )
      await current().db.execute(sql`drop function members.test_block_team_bulk_read()`)
    }
    expect(
      await current()
        .db.select()
        .from(learningConversationStaffReads)
        .where(eq(learningConversationStaffReads.conversationId, f.receipt.conversationId)),
    ).toHaveLength(0)
  })

  test('armazenamento staff lê e responde com autoria própria, sem sessão infantil ou watermark do aluno', async () => {
    const c = child(),
      learner = conversations(),
      receipt = await learner.post(
        c.scope,
        conversationScope,
        conversationPost(),
        conversationMetadata,
      ),
      repo = new DrizzleStaffConversationRepository(current().db, clock),
      read = staffProof(),
      target = staffTarget(c)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const initial = await repo.read(read, target, receipt.conversationId)
    expect(initial.conversation.unread).toBe(true)
    expect(initial.messages).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(learningConversationStaffReads)
        .where(eq(learningConversationStaffReads.conversationId, receipt.conversationId)),
    ).toHaveLength(0)
    const command = {
        id: randomUUID(),
        conversationId: receipt.conversationId,
        body: 'Vamos conferir juntos.',
        authorName: 'Professora',
      },
      reply = staffProof('reply', read.request.actor)
    expect((await repo.reply(reply, target, command)).state).toBe('recorded')
    const own = await repo.read(read, target, receipt.conversationId),
      childView = await learner.read(c.scope, conversationScope, receipt.conversationId)
    expect(own.conversation.unread).toBe(false)
    expect(own.messages[1]).toMatchObject({
      authorRole: 'teacher',
      authorId: read.request.actor.userId,
      body: command.body,
    })
    expect(childView.conversation.unread).toBe(true)
    expect(
      (await repo.read(staffProof(), target, receipt.conversationId)).conversation.unread,
    ).toBe(true)
    const [row] = await current()
      .db.select()
      .from(learningConversations)
      .where(eq(learningConversations.id, receipt.conversationId))
    expect(row).toMatchObject({
      studentReadSequence: 1,
      lastMessageSequence: 2,
      creatorAccountSnapshotId: c.creator,
      workflowStatus: 'waiting_student',
    })
  })

  test('armazenamento staff isola sujeito, vitrine, escopo e finalidade e não assume namespace pelo UUID', async () => {
    const c = child(true),
      learner = conversations(),
      receipt = await learner.post(
        c.scope,
        conversationScope,
        conversationPost(),
        conversationMetadata,
      ),
      repo = new DrizzleStaffConversationRepository(current().db, clock),
      proof = staffProof(),
      target = staffTarget(c)
    for (const wrong of [
      { ...target, subject: { kind: 'adult_account' as const, accountId: c.profileId } },
      { ...target, scope: { ...conversationScope, scopeKey: 'outra-execucao' } },
    ])
      expect(await rejected(() => repo.read(proof, wrong, receipt.conversationId))).toBeInstanceOf(
        ContentNotFoundError,
      )
    expect(
      await rejected(() =>
        repo.read(
          proof,
          { ...target, scope: { ...conversationScope, audience: 'adult' } },
          receipt.conversationId,
        ),
      ),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await rejected(() =>
        repo.reply(proof, target, {
          id: randomUUID(),
          conversationId: receipt.conversationId,
          body: 'Resposta',
          authorName: null,
        }),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('armazenamento staff preserva nonce completo e leitura individual após mensagem nova do aluno', async () => {
    const c = child(),
      learner = conversations(),
      receipt = await learner.post(
        c.scope,
        conversationScope,
        conversationPost(),
        conversationMetadata,
      ),
      repo = new DrizzleStaffConversationRepository(current().db, clock),
      read = staffProof(),
      target = staffTarget(c),
      reply = staffProof('reply', read.request.actor),
      command = {
        id: randomUUID(),
        conversationId: receipt.conversationId,
        body: 'Primeira resposta',
        authorName: 'Equipe',
      }
    const results = await Promise.all([
      repo.reply(reply, target, command),
      repo.reply(reply, target, command),
    ])
    expect(results.map((r) => r.state).sort()).toEqual(['recorded', 'replayed'])
    for (const change of [{ body: 'Outro texto' }, { authorName: 'Outro nome' }])
      expect(
        await rejected(() => repo.reply(reply, target, { ...command, ...change })),
      ).toBeInstanceOf(LearningConflictError)
    expect(await rejected(() => repo.reply(staffProof('reply'), target, command))).toBeInstanceOf(
      LearningConflictError,
    )
    await learner.post(
      c.scope,
      conversationScope,
      {
        ...conversationPost('Ainda tenho dúvida'),
        target: { kind: 'conversation', conversationId: receipt.conversationId },
      },
      conversationMetadata,
    )
    expect((await repo.reply(reply, target, command)).state).toBe('replayed')
    expect((await repo.read(read, target, receipt.conversationId)).conversation.unread).toBe(true)
    await repo.markRead(read, target, receipt.conversationId)
    expect((await repo.read(read, target, receipt.conversationId)).conversation.unread).toBe(false)
    expect(
      (await repo.read(staffProof(), target, receipt.conversationId)).conversation.unread,
    ).toBe(true)
    const [row] = await current()
      .db.select()
      .from(learningConversations)
      .where(eq(learningConversations.id, receipt.conversationId))
    expect(row).toMatchObject({
      studentReadSequence: 3,
      lastMessageSequence: 3,
      workflowStatus: 'waiting_teacher',
    })
  })

  test('armazenamento staff recusa classificação ausente, origem divergente, ator excluído e criança terminal', async () => {
    const c = child(),
      repo = new DrizzleStaffConversationRepository(current().db, clock),
      read = staffProof(),
      target = staffTarget(c)
    expect(await rejected(() => repo.read(read, target, randomUUID()))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    const receipt = await conversations().post(
      c.scope,
      conversationScope,
      conversationPost(),
      conversationMetadata,
    )
    await current()
      .db.update(learningConversations)
      .set({ creatorAccountSnapshotId: randomUUID() })
      .where(eq(learningConversations.id, receipt.conversationId))
    expect(await rejected(() => repo.read(read, target, receipt.conversationId))).toBeInstanceOf(
      LearningConflictError,
    )
    await current()
      .db.update(learningConversations)
      .set({ creatorAccountSnapshotId: c.creator })
      .where(eq(learningConversations.id, receipt.conversationId))
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: read.request.actor.userId, createdAt: clock() })
    expect(await rejected(() => repo.read(read, target, receipt.conversationId))).toBeInstanceOf(
      ForbiddenError,
    )
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(
      await rejected(() => repo.read(staffProof(), target, receipt.conversationId)),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      await rejected(() =>
        repo.reply(staffProof('reply'), target, {
          id: randomUUID(),
          conversationId: receipt.conversationId,
          body: 'Não gravar',
          authorName: null,
        }),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
  })

  test('armazenamento staff revalida terminalidade depois de aguardar quota, sem recriar perfil', async () => {
    const c = child(),
      receipt = await conversations().post(
        c.scope,
        conversationScope,
        conversationPost(),
        conversationMetadata,
      ),
      repo = new DrizzleStaffConversationRepository(current().db, clock),
      proof = staffProof('reply'),
      target = staffTarget(c),
      command = {
        id: randomUUID(),
        conversationId: receipt.conversationId,
        body: 'Resposta atrasada',
        authorName: null,
      },
      failure = await failureWhileQuotaHeld(
        c.profileId,
        () => repo.reply(proof, target, command),
        async () => {
          await current()
            .db.update(canonicalLearnerProfiles)
            .set({ deletedAt: clock() })
            .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
        },
      )
    expect(failure).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.id, command.id)),
    ).toHaveLength(0)
  })

  test('armazenamento staff desfaz resposta e watermark quando prazo vence no INSERT, sem renovar prova mutada', async () => {
    const c = child(),
      receipt = await conversations().post(
        c.scope,
        conversationScope,
        conversationPost(),
        conversationMetadata,
      )
    let time = base
    const repo = new DrizzleStaffConversationRepository(current().db, () => new Date(time)),
      proof = staffProof('reply'),
      target = staffTarget(c),
      command = {
        id: randomUUID(),
        conversationId: receipt.conversationId,
        body: 'Resposta atrasada',
        authorName: null,
      },
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await current().db.execute(
      sql`create function members.test_block_staff_reply() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:staff-reply',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_staff_reply before insert on members.learning_conversation_messages for each row execute function members.test_block_staff_reply()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('storage-test:staff-reply',0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => repo.reply(proof, target, command))
    try {
      await waitForDatabaseWait()
      time = base + 2000
      proof.validUntil = new Date(base + 4000).toISOString()
      command.body = 'Texto alterado durante espera'
      release.resolve()
      expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_staff_reply on members.learning_conversation_messages`,
      )
      await current().db.execute(sql`drop function members.test_block_staff_reply()`)
    }
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningConversationStaffReads)
        .where(eq(learningConversationStaffReads.conversationId, receipt.conversationId)),
    ).toHaveLength(0)
    const [row] = await current()
      .db.select()
      .from(learningConversations)
      .where(eq(learningConversations.id, receipt.conversationId))
    expect(row).toMatchObject({
      lastMessageSequence: 1,
      studentReadSequence: 1,
      workflowStatus: 'waiting_teacher',
    })
  })

  test('armazenamento staff e aluno mantêm sequência única quando respondem concorrentemente', async () => {
    const c = child(),
      learner = conversations(),
      receipt = await learner.post(
        c.scope,
        conversationScope,
        conversationPost(),
        conversationMetadata,
      ),
      repo = new DrizzleStaffConversationRepository(current().db, clock),
      proof = staffProof('reply'),
      target = staffTarget(c),
      command = {
        id: randomUUID(),
        conversationId: receipt.conversationId,
        body: 'Resposta concorrente',
        authorName: null,
      },
      result = await Promise.all([
        repo.reply(proof, target, command),
        learner.post(
          c.scope,
          conversationScope,
          {
            ...conversationPost('Novo recado'),
            target: { kind: 'conversation', conversationId: receipt.conversationId },
          },
          conversationMetadata,
        ),
      ])
    expect(result.map((r) => r.state)).toEqual(['recorded', 'recorded'])
    const rows = await current()
      .db.select()
      .from(learningConversationMessages)
      .where(eq(learningConversationMessages.conversationId, receipt.conversationId))
      .orderBy(learningConversationMessages.sequence)
    expect(rows.map((r) => r.sequence)).toEqual([1, 2, 3])
    expect(rows.filter((r) => r.authorId === proof.request.actor.userId)).toHaveLength(1)
    expect(rows.filter((r) => r.authorId === c.profileId)).toHaveLength(2)
  })

  test('armazenamento staff limita espera SQL real ao prazo e não conserva resposta parcial', async () => {
    const c = child(),
      receipt = await conversations().post(
        c.scope,
        conversationScope,
        conversationPost(),
        conversationMetadata,
      ),
      repo = new DrizzleStaffConversationRepository(current().db, clock),
      proof = { ...staffProof('reply'), validUntil: new Date(base + 250).toISOString() },
      command = {
        id: randomUUID(),
        conversationId: receipt.conversationId,
        body: 'Não gravar',
        authorName: null,
      },
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${c.profileId}`},0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => repo.reply(proof, staffTarget(c), command))
    try {
      await waitForDatabaseWait()
      expect(await pending).toBeInstanceOf(StaffConversationAuthorityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.id, command.id)),
    ).toHaveLength(0)
    const [row] = await current()
      .db.select()
      .from(learningConversations)
      .where(eq(learningConversations.id, receipt.conversationId))
    expect(row).toMatchObject({ lastMessageSequence: 1, studentReadSequence: 1 })
  })

  test('conversa canônica distingue criança, adulto e responsável no Kids com o mesmo UUID real', async () => {
    const c = child(true),
      repo = conversations(),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      },
      childReceipt = await repo.post(
        c.scope,
        conversationScope,
        conversationPost('Criança'),
        conversationMetadata,
      ),
      adultReceipt = await repo.post(
        adult,
        { audience: 'adult', scopeKey: 'profile' },
        conversationPost('Adulto'),
        conversationMetadata,
      ),
      parentReceipt = await repo.post(
        adult,
        conversationScope,
        conversationPost('Responsável'),
        conversationMetadata,
      )
    expect(
      new Set([
        childReceipt.conversationId,
        adultReceipt.conversationId,
        parentReceipt.conversationId,
      ]).size,
    ).toBe(3)
    expect(
      (await repo.read(c.scope, conversationScope, childReceipt.conversationId)).messages.map(
        (m) => m.body,
      ),
    ).toEqual(['Criança'])
    expect(
      (await repo.read(adult, conversationScope, parentReceipt.conversationId)).messages.map(
        (m) => m.body,
      ),
    ).toEqual(['Responsável'])
    expect(
      await rejected(() => repo.read(adult, conversationScope, childReceipt.conversationId)),
    ).toBeInstanceOf(ContentNotFoundError)
    expect(
      await rejected(() =>
        repo.post(
          c.scope,
          { audience: 'adult', scopeKey: 'profile' },
          conversationPost(),
          conversationMetadata,
        ),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('conversa canônica preserva origem e recibo na troca de autorizador e no encerramento do login criador', async () => {
    const c = child(),
      repo = conversations(),
      command = conversationPost(),
      first = await repo.post(c.scope, conversationScope, command, conversationMetadata)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const next = withAnotherAuthorizer(c.scope, 2)
    expect(
      await repo.post(next, conversationScope, command, {
        ...conversationMetadata,
        title: 'Novo título',
      }),
    ).toEqual({ ...first, state: 'replayed' })
    const second = await repo.post(
      next,
      conversationScope,
      conversationPost('Outro recado'),
      conversationMetadata,
    )
    expect(second.conversationId).toBe(first.conversationId)
    expect((await repo.read(next, conversationScope, first.conversationId)).messages).toHaveLength(
      2,
    )
    expect(
      await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, first.conversationId)),
    ).toMatchObject([
      {
        subjectKind: 'learner_profile',
        subjectId: c.profileId,
        creatorAccountSnapshotId: c.creator,
        title: 'Ajuda',
        lastMessageSequence: 2,
        studentReadSequence: 2,
      },
    ])
  })

  test('conversa canônica correlaciona nonce com texto, fala, contexto, autoria e escopo completos', async () => {
    const c = child(),
      repo = conversations(),
      command = conversationPost(),
      first = await repo.post(c.scope, conversationScope, command, conversationMetadata)
    for (const altered of [
      { ...command, body: 'Outro' },
      { ...command, spoken: true },
      { ...command, authorName: 'Outra pessoa' },
      {
        ...command,
        target: { kind: 'conversation' as const, conversationId: first.conversationId },
      },
      {
        ...command,
        helpContext: {
          courseSlug: 'curso',
          lessonId: randomUUID(),
          sectionId: randomUUID(),
          sectionTitle: 'Parte',
          revision: null,
          pending: ['critério'],
        },
      },
    ])
      expect(
        await rejected(() => repo.post(c.scope, conversationScope, altered, conversationMetadata)),
      ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        repo.post(child().scope, conversationScope, command, conversationMetadata),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        repo.post(
          c.scope,
          { ...conversationScope, scopeKey: 'outra-execucao' },
          command,
          conversationMetadata,
        ),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      (await repo.read(c.scope, conversationScope, first.conversationId)).messages,
    ).toHaveLength(1)
  })

  test('conversa canônica tem criação contextual concorrente única, gerais independentes e recibo idempotente', async () => {
    const c = child(),
      repo = conversations(),
      command = conversationPost('Um')
    const receipts = await Promise.all([
      repo.post(c.scope, conversationScope, command, conversationMetadata),
      repo.post(withAnotherAuthorizer(c.scope), conversationScope, command, conversationMetadata),
      repo.post(c.scope, conversationScope, conversationPost('Dois'), conversationMetadata),
    ])
    expect(new Set(receipts.map((r) => r.conversationId)).size).toBe(1)
    expect(receipts.map((r) => r.state).filter((state) => state === 'replayed')).toHaveLength(1)
    const generals = await Promise.all(
      [1, 2].map(() =>
        repo.post(
          c.scope,
          conversationScope,
          {
            ...conversationPost(),
            target: { kind: 'context', contextType: 'general', contextRef: null },
          },
          conversationMetadata,
        ),
      ),
    )
    expect(new Set(generals.map((r) => r.conversationId)).size).toBe(2)
    expect(
      await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.subjectId, c.profileId)),
    ).toHaveLength(3)
  })

  test('conversa canônica pagina e marca leitura por sequência mesmo com horários idênticos', async () => {
    const c = child(),
      repo = conversations(),
      firstCommand = conversationPost('1'),
      first = await repo.post(c.scope, conversationScope, firstCommand, conversationMetadata),
      conversationId = first.conversationId,
      teacher = randomUUID()
    await current()
      .db.insert(learningConversationMessages)
      .values(
        Array.from({ length: 51 }, (_, index) => ({
          id: randomUUID(),
          conversationId,
          sequence: index + 2,
          authorRole: 'teacher' as const,
          authorId: teacher,
          authorName: 'Professora',
          body: String(index + 2),
          spoken: false,
          createdAt: clock(),
        })),
      )
    await current()
      .db.update(learningConversations)
      .set({ lastMessageSequence: 52 })
      .where(eq(learningConversations.id, conversationId))
    const recent = await repo.read(c.scope, conversationScope, conversationId)
    expect(recent.messages.map((m) => m.body)).toEqual(
      Array.from({ length: 50 }, (_, i) => String(i + 3)),
    )
    expect(recent.nextCursor).toEqual({ sequence: 3 })
    expect(recent.conversation.unread).toBe(true)
    if (!recent.nextCursor) throw new Error('Cursor ausente.')
    const older = await repo.read(c.scope, conversationScope, conversationId, recent.nextCursor)
    expect(older.messages.map((m) => m.body)).toEqual(['1', '2'])
    expect(older.nextCursor).toBeNull()
    await repo.markRead(c.scope, conversationScope, conversationId)
    expect((await repo.read(c.scope, conversationScope, conversationId)).conversation.unread).toBe(
      false,
    )
    await current().db.insert(learningConversationMessages).values({
      id: randomUUID(),
      conversationId,
      sequence: 53,
      authorRole: 'teacher',
      authorId: teacher,
      body: '53',
      spoken: false,
      createdAt: clock(),
    })
    await current()
      .db.update(learningConversations)
      .set({ lastMessageSequence: 53 })
      .where(eq(learningConversations.id, conversationId))
    expect((await repo.read(c.scope, conversationScope, conversationId)).conversation.unread).toBe(
      true,
    )
    expect(
      (await repo.post(c.scope, conversationScope, firstCommand, conversationMetadata)).state,
    ).toBe('replayed')
    expect(
      await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.id, conversationId)),
    ).toMatchObject([{ studentReadSequence: 52 }])
  })

  legacySourceTest(
    'conversa canônica bloqueia história não classificada sem importar ou abrir thread nova',
    async () => {
      const c = child(),
        repo = conversations(),
        legacyId = randomUUID()
      await current().db.insert(teacherThreads).values({
        id: legacyId,
        userId: c.profileId,
        accountId: null,
        audience: 'kids',
        contextType: 'general',
        contextRef: null,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      await freezeUnreviewedConversationSource()
      expect(await rejected(() => repo.read(c.scope, conversationScope, legacyId))).toBeInstanceOf(
        ConversationSourceUnavailableError,
      )
      expect(
        await rejected(() =>
          repo.post(c.scope, conversationScope, conversationPost(), conversationMetadata),
        ),
      ).toBeInstanceOf(ConversationSourceUnavailableError)
      expect(
        await current()
          .db.select()
          .from(learningConversations)
          .where(eq(learningConversations.subjectId, c.profileId)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
      ).toHaveLength(0)
    },
  )

  legacySourceTest(
    'conversa canônica não regulariza histórico por ID copiado para sujeito ou vitrine divergente',
    async () => {
      const c = child(),
        repo = conversations(),
        legacyId = randomUUID()
      await current().db.insert(teacherThreads).values({
        id: legacyId,
        userId: c.profileId,
        accountId: null,
        audience: 'kids',
        contextType: 'general',
        contextRef: null,
        lastMessageAt: clock(),
        createdAt: clock(),
      })
      await current()
        .db.insert(learningConversations)
        .values({
          id: legacyId,
          subjectKind: 'learner_profile',
          subjectId: randomUUID(),
          creatorAccountSnapshotId: randomUUID(),
          ...conversationScope,
          ...conversationMetadata,
          contextType: 'general',
          contextRef: null,
          workflowStatus: 'waiting_teacher',
          lastMessageAt: clock(),
          createdAt: clock(),
          lastMessageSequence: 0,
          studentReadSequence: 0,
        })
      await freezeUnreviewedConversationSource()
      expect(
        await rejected(() =>
          repo.post(c.scope, conversationScope, conversationPost(), conversationMetadata),
        ),
      ).toBeInstanceOf(ConversationSourceUnavailableError)
      await current()
        .db.update(learningConversations)
        .set({
          subjectKind: 'adult_account',
          subjectId: c.profileId,
          creatorAccountSnapshotId: c.profileId,
          audience: 'adult',
        })
        .where(eq(learningConversations.id, legacyId))
      expect(
        await rejected(() =>
          repo.post(c.scope, conversationScope, conversationPost(), conversationMetadata),
        ),
      ).toBeInstanceOf(ConversationSourceUnavailableError)
      expect(await current().db.select().from(learningConversationMessages)).toHaveLength(0)
      expect(await current().db.select().from(conversationHistoryImports)).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
      ).toHaveLength(0)
    },
  )

  test('inbox canônica é readonly e pagina microssegundos sem perder conversas ou misturar sujeitos', async () => {
    const c = child(),
      other = child(),
      repo = conversations()
    expect(await repo.list(c.scope, conversationScope)).toEqual({
      conversations: [],
      nextCursor: null,
    })
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    const ids: string[] = []
    for (let i = 1; i <= 3; i++) {
      const result = await repo.post(
        c.scope,
        conversationScope,
        {
          ...conversationPost(`Recado ${i}`),
          target: { kind: 'context', contextType: 'general', contextRef: null },
        },
        conversationMetadata,
      )
      ids.push(result.conversationId)
      const exactTime = `2026-12-01T00:00:00.00000${i}Z`
      await current()
        .sql`update members.learning_conversations set last_message_at=${exactTime} where id=${result.conversationId}`
    }
    const [oldest, middle, newest] = ids
    if (!oldest || !middle || !newest) throw new Error('Conversas de teste ausentes.')
    await repo.post(
      other.scope,
      conversationScope,
      conversationPost('Outro perfil'),
      conversationMetadata,
    )
    const first = await repo.list(withAnotherAuthorizer(c.scope), conversationScope, { limit: 1 })
    expect(first.conversations.map((r) => r.id)).toEqual([newest])
    expect(first.nextCursor?.lastMessageAt).toBe('2026-12-01T00:00:00.000003Z')
    if (!first.nextCursor) throw new Error('Cursor ausente.')
    const second = await repo.list(c.scope, conversationScope, {
      limit: 1,
      before: first.nextCursor,
    })
    expect(second.conversations.map((r) => r.id)).toEqual([middle])
    if (!second.nextCursor) throw new Error('Cursor ausente.')
    const third = await repo.list(c.scope, conversationScope, {
      limit: 1,
      before: second.nextCursor,
    })
    expect(third.conversations.map((r) => r.id)).toEqual([oldest])
    expect(third.nextCursor).toBeNull()
    expect(first.conversations[0]).toMatchObject({
      lastMessagePreview: 'Recado 3',
      lastMessageRole: 'student',
      messageCount: 1,
      unread: false,
    })
  })

  test('inbox canônica projeta não lidas pela sequência, sem alterar workflow ou watermark', async () => {
    const c = child(),
      repo = conversations(),
      receipt = await repo.post(
        c.scope,
        conversationScope,
        conversationPost(),
        conversationMetadata,
      )
    await current().db.insert(learningConversationMessages).values({
      id: randomUUID(),
      conversationId: receipt.conversationId,
      sequence: 2,
      authorRole: 'teacher',
      authorId: randomUUID(),
      body: 'Resposta da professora',
      spoken: false,
      createdAt: clock(),
    })
    await current()
      .db.update(learningConversations)
      .set({ lastMessageSequence: 2, workflowStatus: 'waiting_student' })
      .where(eq(learningConversations.id, receipt.conversationId))
    expect((await repo.list(c.scope, conversationScope)).conversations).toMatchObject([
      {
        id: receipt.conversationId,
        messageCount: 2,
        lastMessageRole: 'teacher',
        lastMessagePreview: 'Resposta da professora',
        unread: true,
        workflowStatus: 'waiting_student',
      },
    ])
    await repo.markRead(c.scope, conversationScope, receipt.conversationId)
    expect((await repo.list(c.scope, conversationScope)).conversations[0]?.unread).toBe(false)
    expect(
      (await repo.list(c.scope, { ...conversationScope, scopeKey: 'outra-execucao' }))
        .conversations,
    ).toHaveLength(0)
  })

  test('conversa canônica recusa origem divergente, conversa de outro escopo e encerramento infantil', async () => {
    const c = child(),
      repo = conversations(),
      receipt = await repo.post(
        c.scope,
        conversationScope,
        conversationPost(),
        conversationMetadata,
      )
    expect(
      await rejected(() =>
        repo.read(
          c.scope,
          { ...conversationScope, scopeKey: 'outra-execucao' },
          receipt.conversationId,
        ),
      ),
    ).toBeInstanceOf(ContentNotFoundError)
    await current()
      .db.update(learningConversations)
      .set({ creatorAccountSnapshotId: randomUUID() })
      .where(eq(learningConversations.id, receipt.conversationId))
    expect(
      await rejected(() => repo.read(c.scope, conversationScope, receipt.conversationId)),
    ).toBeInstanceOf(LearningConflictError)
    await current()
      .db.update(learningConversations)
      .set({ creatorAccountSnapshotId: c.creator })
      .where(eq(learningConversations.id, receipt.conversationId))
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(
      await rejected(() =>
        repo.post(c.scope, conversationScope, conversationPost(), conversationMetadata),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      await rejected(() => repo.markRead(c.scope, conversationScope, receipt.conversationId)),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      await rejected(() => repo.read(c.scope, conversationScope, receipt.conversationId)),
    ).toBeInstanceOf(LearnerProfileConflictError)
  })

  test('conversa canônica desfaz mensagem, sequência, conversa e perfil se a sessão vence no INSERT', async () => {
    let time = base
    const c = child(),
      repo = conversations(() => new Date(time)),
      command = conversationPost(),
      context = {
        ...c.scope,
        scope: { ...c.scope.scope, validUntil: new Date(base + 1000).toISOString() },
      },
      lock = 'storage-test:conversation-insert',
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await current().db.execute(
      sql`create function members.test_block_conversation() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:conversation-insert',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_conversation before insert on members.learning_conversation_messages for each row execute function members.test_block_conversation()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() =>
      repo.post(context, conversationScope, command, conversationMetadata),
    )
    try {
      await waitForDatabaseWait()
      time = base + 1001
      context.scope.validUntil = new Date(base + 2000).toISOString()
      command.body = 'Tentativa alterada'
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_conversation on members.learning_conversation_messages`,
      )
      await current().db.execute(sql`drop function members.test_block_conversation()`)
    }
    expect(
      await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.subjectId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  test('reabertura do ensaio espera desconexão real e mantém recusa de outro cliente sem terminá-lo', async () => {
    if (!target || !admin) throw new Error('Banco próprio ausente.')
    const authority = admin,
      url = new URL(target),
      ownedName = `kids_journey_disconnect_${randomUUID().replaceAll('-', '')}`
    if (!/^kids_journey_disconnect_[a-f0-9]{32}$/.test(ownedName))
      throw new Error('Banco não próprio.')
    url.pathname = `/${ownedName}`
    await authority.unsafe(`create database "${ownedName}"`)
    const held = postgres(url.toString(), { max: 1, onnotice: () => {} })
    let pending: Promise<unknown> | undefined,
      settled = false
    try {
      await held`select 1`
      pending = waitForKidsJourneyTestDatabaseDisconnect(url.toString()).then(
        () => {
          settled = true
          return null
        },
        (error: unknown) => {
          settled = true
          return error
        },
      )
      let observed = false
      for (let i = 0; i < 100; i++) {
        const [row] =
          await authority`select exists(select 1 from pg_stat_activity where application_name=${`kids-journey-disconnect:${ownedName.slice(-16)}`}) as present`
        if (row?.present) {
          observed = true
          break
        }
        await new Promise((resolve) => setTimeout(resolve, 5))
      }
      expect(observed).toBe(true)
      expect(settled).toBe(false)
      expect(
        String(await rejected(() => openKidsJourneyTestDatabase(url.toString(), 0))),
      ).toContain('another database client is connected')
      expect(await held`select 1 as alive`).toMatchObject([{ alive: 1 }])
      await held.end({ timeout: 2 })
      expect(await pending).toBeNull()
      const [row] = await authority`select count(*)::int as count from pg_stat_activity
        where datname=${ownedName} and backend_type='client backend'`
      expect(row?.count).toBe(0)
      const reopened = await openKidsJourneyTestDatabase(url.toString(), 0)
      await reopened.close()
      await waitForKidsJourneyTestDatabaseDisconnect(url.toString())
    } finally {
      await held.end({ timeout: 2 })
      await pending
      await waitForKidsJourneyTestDatabaseDisconnect(url.toString())
      await authority.unsafe(`drop database "${ownedName}"`)
    }
  })

  test('upgrade populado 192 para controle da fonte preserva histórico e inicia legacy com triggers reais', async () => {
    if (!target || !admin) throw new Error('Banco isolado ausente.')
    const authority = admin,
      url = new URL(target),
      upgradeName = `kids_journey_source_upgrade_${randomUUID().replaceAll('-', '')}`,
      threadId = randomUUID(),
      subjectId = randomUUID(),
      messageId = randomUUID(),
      staffId = randomUUID(),
      exactTime = '2026-11-30T12:34:56.123456Z'
    if (!/^kids_journey_source_upgrade_[0-9a-f]{32}$/.test(upgradeName))
      throw new Error('Nome inválido.')
    url.pathname = `/${upgradeName}`
    let upgrade: DbConnection | null = null,
      owned = false
    const snapshot = async (client: DbConnection) => ({
      threads:
        await client.sql`select to_jsonb(t) as row from members.teacher_threads t order by id`,
      messages:
        await client.sql`select to_jsonb(m) as row from members.teacher_messages m order by id`,
      reads:
        await client.sql`select to_jsonb(r) as row from members.teacher_thread_staff_reads r order by thread_id,staff_user_id`,
      indexes:
        await client.sql`select tablename,indexname,indexdef from pg_indexes where schemaname='members' and tablename in ('teacher_threads','teacher_messages','teacher_thread_staff_reads') order by tablename,indexname`,
    })
    try {
      await authority.unsafe(`create database "${upgradeName}"`)
      owned = true
      upgrade = await openKidsJourneyTestDatabase(url.toString(), 192)
      await upgrade.sql`insert into members.teacher_threads(id,user_id,account_id,audience,context_type,context_ref,last_message_at,created_at)
        values(${threadId},${subjectId},NULL,'kids','general',NULL,${exactTime},${exactTime})`
      await upgrade.sql`insert into members.teacher_messages(id,thread_id,author_role,author_id,body,created_at)
        values(${messageId},${threadId},'student',${subjectId},'Histórico anterior preservado',${exactTime})`
      await upgrade.sql`insert into members.teacher_thread_staff_reads(thread_id,staff_user_id,read_at) values(${threadId},${staffId},${exactTime})`
      const before = await snapshot(upgrade)
      await upgrade.close()
      upgrade = null
      await waitForKidsJourneyTestDatabaseDisconnect(url.toString())
      upgrade = await openKidsJourneyTestDatabase(url.toString(), 194)
      expect(await snapshot(upgrade)).toEqual(before)
      expect(await upgrade.db.select().from(conversationSourceControls)).toEqual([
        { source: 'teacher-conversations-v1', mode: 'legacy', version: 0, operationId: null },
      ])
      expect(await upgrade.db.select().from(conversationSourceOperations)).toHaveLength(0)
      expect(
        await upgrade.sql`select tgname from pg_trigger where tgname in ('teacher_threads_source_guard','teacher_messages_source_guard','teacher_thread_staff_reads_source_guard') and not tgisinternal`,
      ).toHaveLength(3)
      expect(
        await upgrade.sql`select provolatile from pg_proc where pronamespace='members'::regnamespace and proname='guard_legacy_conversation_source'`,
      ).toMatchObject([{ provolatile: 'v' }])
      expect(
        Array.from(
          await upgrade.sql`select to_regclass('members.adult_removal_peer_receipts') as dependency`,
        ),
      ).toEqual([{ dependency: null }])
      // Current services also query later lifecycle/receipt tables: complete the real journal first.
      await upgrade.close()
      upgrade = null
      await waitForKidsJourneyTestDatabaseDisconnect(url.toString())
      upgrade = await openKidsJourneyTestDatabase(url.toString())
      expect(await snapshot(upgrade)).toEqual(withAudienceThreadKey(before))
      await new DrizzleTeacherThreadRepository(upgrade.db).setWorkflowStatus(threadId, 'resolved')
      expect(
        await upgrade.sql`select workflow_status from members.teacher_threads where id=${threadId}`,
      ).toMatchObject([{ workflow_status: 'resolved' }])
      await new DrizzleConversationSourceControlRepository(upgrade.db, clock).freeze(
        { ...staffProof('manage'), role: 'admin' },
        {
          id: randomUUID(),
          action: 'freeze',
          expectedVersion: 0,
          reason: 'Pausa explícita no ensaio de atualização populada.',
        },
      )
      const client = upgrade
      expect(
        await rejected(() =>
          new DrizzleTeacherThreadRepository(client.db).setWorkflowStatus(
            threadId,
            'waiting_teacher',
          ),
        ),
      ).toBeInstanceOf(ConversationSourceUnavailableError)
    } finally {
      await upgrade?.close()
      if (owned) await authority.unsafe(`drop database "${upgradeName}"`)
    }
  }, 60_000)

  test('upgrade populado 189 para conversas canônicas preserva mensagens, origens ausentes, microssegundos e índices antigos', async () => {
    if (!target || !admin) throw new Error('Banco isolado ausente.')
    const authority = admin,
      url = new URL(target),
      c = child(),
      upgradeName = `kids_journey_conversation_upgrade_${randomUUID().replaceAll('-', '')}`,
      threadId = randomUUID(),
      messageId = randomUUID(),
      staffId = randomUUID(),
      exactTime = '2026-11-30T12:34:56.123456Z'
    if (!/^kids_journey_conversation_upgrade_[0-9a-f]{32}$/.test(upgradeName))
      throw new Error('Nome inválido.')
    url.pathname = `/${upgradeName}`
    let upgrade: DbConnection | null = null,
      owned = false
    const snapshot = async (client: DbConnection) => ({
      threads:
        await client.sql`select to_jsonb(t) as row from members.teacher_threads t order by id`,
      messages:
        await client.sql`select to_jsonb(m) as row from members.teacher_messages m order by id`,
      reads:
        await client.sql`select to_jsonb(r) as row from members.teacher_thread_staff_reads r order by thread_id,staff_user_id`,
      indexes:
        await client.sql`select indexname,indexdef from pg_indexes where schemaname='members' and tablename='teacher_threads' order by indexname`,
    })
    try {
      await authority.unsafe(`create database "${upgradeName}"`)
      owned = true
      upgrade = await openKidsJourneyTestDatabase(url.toString(), 189)
      await upgrade.sql`insert into members.teacher_threads
        (id,user_id,account_id,audience,context_type,context_ref,workflow_status,title,last_message_at,student_last_read_at,teacher_last_read_at,created_at)
        values (${threadId},${c.profileId},null,'kids','studio_submission','old-block','waiting_teacher','Histórico preservado',${exactTime},${exactTime},${exactTime},${exactTime})`
      await upgrade.sql`insert into members.teacher_messages
        (id,thread_id,author_role,author_id,author_name,body,spoken,help_context,created_at)
        values (${messageId},${threadId},'student',${c.profileId},'Pessoa de teste','Recado com acentuação',true,
          ${JSON.stringify({ courseSlug: 'curso', lessonId: randomUUID(), sectionId: randomUUID(), sectionTitle: 'Parte', revision: null, pending: ['critério'] })}::jsonb,${exactTime})`
      await upgrade.sql`insert into members.teacher_thread_staff_reads(thread_id,staff_user_id,read_at) values(${threadId},${staffId},${exactTime})`
      const before = await snapshot(upgrade)
      expect(
        await upgrade.sql`select to_regclass('members.learning_conversations') as target`,
      ).toMatchObject([{ target: null }])
      await upgrade.close()
      upgrade = null
      await waitForKidsJourneyTestDatabaseDisconnect(url.toString())
      upgrade = await openKidsJourneyTestDatabase(url.toString(), 190)
      expect(await snapshot(upgrade)).toEqual(before)
      const [row] =
        await upgrade.sql`select account_id,extract(microseconds from created_at)::int as micros from members.teacher_threads where id=${threadId}`
      expect(row?.account_id).toBeNull()
      expect(row?.micros).toBe(56_123_456)
      // Observe only columns present in 190; current schema fields arrive in later migrations.
      expect(
        await upgrade.db.select({ id: learningConversations.id }).from(learningConversations),
      ).toHaveLength(0)
      expect(
        await upgrade.db
          .select({ id: learningConversationMessages.id })
          .from(learningConversationMessages),
      ).toHaveLength(0)
      // Keep the boundary190 preservation proof above; runtime needs all its current dependencies.
      expect(
        Array.from(
          await upgrade.sql`select to_regclass('members.conversation_source_controls') as dependency`,
        ),
      ).toEqual([{ dependency: null }])
      await upgrade.close()
      upgrade = null
      await waitForKidsJourneyTestDatabaseDisconnect(url.toString())
      upgrade = await openKidsJourneyTestDatabase(url.toString())
      const client = upgrade
      await historyDatabase.run(client, freezeUnreviewedConversationSource)
      expect(
        await rejected(() =>
          new DrizzleLearningConversationRepository(client.db, clock).post(
            c.scope,
            conversationScope,
            conversationPost(),
            conversationMetadata,
          ),
        ),
      ).toBeInstanceOf(ConversationSourceUnavailableError)
      expect(await snapshot(upgrade)).toEqual(withAudienceThreadKey(before))
      expect(await upgrade.db.select().from(learningConversations)).toHaveLength(0)
      expect(await upgrade.db.select().from(learningConversationMessages)).toHaveLength(0)
      expect(await upgrade.db.select().from(canonicalLearnerProfiles)).toHaveLength(0)
    } finally {
      await upgrade?.close()
      if (owned) await authority.unsafe(`drop database "${upgradeName}"`)
    }
  }, 60_000)

  function guardianSelection(c: ReturnType<typeof child>): GuardianActionAuthorization {
    return {
      actor: { userId: randomUUID(), sessionId: randomUUID() },
      profileId: c.profileId,
      permission: 'read_progress',
      validUntil: new Date(base + 1000).toISOString(),
      authorizationVersion: 3,
    }
  }

  async function seedGuardianDashboardJourney(c: ReturnType<typeof child>) {
    // Synthetic published source in this file's own disposable database, never a runtime policy seed.
    await current()
      .db.insert(kidsJourneyPolicy)
      .values({
        id: 'kids',
        version: 1,
        phase: 'published',
        policy: initialKidsJourneyPolicy(),
        updatedAt: clock(),
      })
      .onConflictDoNothing()
    await current()
      .db.insert(kidsJourneyEarned)
      .values({
        userId: c.profileId,
        accountId: c.creator,
        level: 'coder',
        capabilities: ['studio', 'pinta'],
        policyVersion: 1,
        updatedAt: clock(),
      })
  }

  test('dashboard por guarda conserva fatos infantis com A cercado e UUID adulto igual, sem reclassificar pelo catálogo', async () => {
    const c = child(true),
      lesson = await platformActionFixture(),
      delivery = await submissionFixture(),
      adult = await submissionFixture('studio', 'adult')
    await preferences().setPalette(c.scope, 'green')
    await seedGuardianDashboardJourney(c)
    await nativeSections().checkAction(c.scope, lesson.lesson, lesson.command)
    await nativeLessonState().complete(c.scope, lesson.lesson)
    const submissions = new DrizzleLearningSubmissionRepository(current().db, clock)
    await submissions.save(c.scope, delivery.command(), delivery.publication)
    await submissions.save(
      { kind: 'adult_account', accountId: c.profileId },
      adult.command(),
      adult.publication,
    )
    // Os escritores nativos já gravam os prêmios e badges atomicamente. Uma
    // conclusão adulta real mantém o sentinela de XP distinto no mesmo UUID.
    const adultScope: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      },
      adultLesson = await serverLesson(adult.lessonId)
    await preferences().setPalette(adultScope, 'green')
    await nativeSections().checkAction(adultScope, adultLesson, {
      id: randomUUID(),
      sectionId: adult.sectionId,
      revision: adult.input.structureRevision,
    })
    await nativeLessonState().complete(adultScope, adultLesson)
    expect(
      await current()
        .db.select({ audience: gamificationProfiles.audience, xp: gamificationProfiles.xp })
        .from(gamificationProfiles)
        .where(eq(gamificationProfiles.userId, c.profileId)),
    ).toEqual(
      expect.arrayContaining([
        { audience: 'kids', xp: 10 },
        { audience: 'adult', xp: 35 },
      ]),
    )
    // The adult fact remains adult even after today's catalogue moves to Kids.
    await current()
      .db.update(courses)
      .set({ audience: 'kids' })
      .where(eq(courses.id, adult.courseId))
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const reader = new DrizzleGuardianDashboardReader(current().db, () => new Date(base + 500)),
      selection = guardianSelection(c)
    const view = await reader.read(selection)
    expect(view).toMatchObject({
      profileId: c.profileId,
      gamification: { xp: 10 },
      badgesCount: 2,
      coursesCompleted: 1,
      submissionsCount: 1,
      week: { xpEarned: 10, lessonsCompleted: 1, badgesUnlocked: 2, submissionsSubmitted: 1 },
    })
    // Child delivery history survives a subsequent catalogue-audience change.
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, delivery.courseId))
    expect((await reader.read(selection)).submissionsCount).toBe(1)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toMatchObject([{ creatorAccountSnapshotId: c.creator, deletedAt: null }])
  })

  test('dashboard público reautoriza B sem compra e publica só projeção mínima, sem dados de origem ou prova', async () => {
    const c = child(),
      fixture = await platformActionFixture(),
      selection = guardianSelection(c)
    await preferences().setPalette(c.scope, 'green')
    await seedGuardianDashboardJourney(c)
    await nativeSections().checkAction(c.scope, fixture.lesson, fixture.command)
    await nativeLessonState().complete(c.scope, fixture.lesson)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    let allowed = true,
      calls = 0
    const service = new GetGuardianDashboardService({
      authority: {
        async authorize(request) {
          calls++
          expect(request).toEqual({
            actor: selection.actor,
            profileId: c.profileId,
            permission: 'read_progress',
          })
          return {
            ...request,
            allowed,
            authorizationVersion: allowed ? 3 : null,
            validUntil: selection.validUntil,
          }
        },
      },
      reader: new DrizzleGuardianDashboardReader(current().db, clock),
      tracks: { forChild: async () => CHILD_TRACKS },
      clock,
    })
    const view = await service.execute(selection.actor, c.profileId)
    expect(ParentDashboardSchema.safeParse(JSON.parse(JSON.stringify(view))).success).toBe(true)
    expect(view).toMatchObject({
      profileId: c.profileId,
      gamification: { state: 'recorded', xp: 10 },
      counts: { coursesCompleted: 1, badges: 2 },
      limits: { skills: false, topics: false },
    })
    const serialized = JSON.stringify(view)
    for (const forbidden of [
      'accountId',
      'creatorAccountSnapshotId',
      'actor',
      'sessionId',
      'authorizationVersion',
      'validUntil',
    ])
      expect(serialized.includes(`"${forbidden}"`)).toBe(false)
    expect(serialized.includes(c.creator)).toBe(false)
    const [purchases] = await current()
      .sql`select count(*)::int as count from members.entitlements where user_id=${selection.actor.userId}::uuid`
    expect(purchases?.count).toBe(0)
    allowed = false
    expect(await rejected(() => service.execute(selection.actor, c.profileId))).toBeInstanceOf(
      ContentNotFoundError,
    )
    expect(calls).toBe(2)
  })

  test('dashboard por guarda mantém agregado infantil ausente sem copiar adulto nem criar XP zero', async () => {
    const c = child(true)
    await preferences().setPalette(c.scope, 'green')
    await seedGuardianDashboardJourney(c)
    await current().db.insert(gamificationProfiles).values({
      id: randomUUID(),
      userId: c.profileId,
      accountId: c.profileId,
      audience: 'adult',
      xp: 99,
      createdAt: clock(),
      updatedAt: clock(),
    })
    const view = await new DrizzleGuardianDashboardReader(current().db, clock).read(
      guardianSelection(c),
    )
    expect(view.gamification).toBeNull()
    expect(view).toMatchObject({
      badgesCount: 0,
      coursesInProgress: 0,
      coursesCompleted: 0,
      submissionsCount: 0,
      learningTopics: [],
    })
    expect(
      await current()
        .db.select()
        .from(gamificationProfiles)
        .where(
          and(
            eq(gamificationProfiles.userId, c.profileId),
            eq(gamificationProfiles.audience, 'kids'),
          ),
        ),
    ).toHaveLength(0)
  })

  test('dashboard por guarda recusa fato sem classificação em vez de omiti-lo como ausência de atividade', async () => {
    const c = child(),
      fixture = await sectionFixture()
    await preferences().setPalette(c.scope, 'green')
    await seedGuardianDashboardJourney(c)
    await current()
      .db.insert(lessonCompletions)
      .values({
        id: randomUUID(),
        subjectKind: 'learner_profile' as const,
        userId: c.profileId,
        lessonId: fixture.lessonId,
        courseId: fixture.courseId,
        completedAt: clock(),
      })
    expect(
      await rejected(() =>
        new DrizzleGuardianDashboardReader(current().db, clock).read(guardianSelection(c)),
      ),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test('dashboard por guarda filtra habilidades pelo binding antes do limite, sem somar fatos adultos retaguados', async () => {
    const c = child(true),
      childLesson = await sectionFixture(),
      adultLesson = await sectionFixture('adult')
    await preferences().setPalette(c.scope, 'green')
    await seedGuardianDashboardJourney(c)
    for (const [fixture, skill] of [
      [childLesson, 'planejar'],
      [adultLesson, 'criar'],
    ] as const) {
      await current()
        .db.update(lessonStructures)
        .set({
          sections: [
            {
              ...defaultLessonSection(fixture.sectionId, 'Parte', []),
              skills: [skill],
              completion: { version: 1, blockIds: [], platformAction: 'change-theme' },
            },
          ],
        })
        .where(eq(lessonStructures.lessonId, fixture.lessonId))
    }
    const sections = new DrizzleLearningSectionProgressRepository(current().db, clock)
    await sections.save(c.scope, childLesson.input, childLesson.publication)
    await sections.save(
      { kind: 'adult_account', accountId: c.profileId },
      adultLesson.input,
      adultLesson.publication,
    )
    await current()
      .db.update(courses)
      .set({ audience: 'kids' })
      .where(eq(courses.id, adultLesson.courseId))
    const view = await new DrizzleGuardianDashboardReader(
      current().db,
      () => new Date(base + 500),
    ).read(guardianSelection(c))
    expect(view.skills.week).toEqual([{ skill: 'planejar', count: 1 }])
    expect(view.skills.month).toEqual([{ skill: 'planejar', count: 1 }])
  })

  test('dashboard por guarda não esconde proveniência divergente por filtrar a conta atual antes da qualificação', async () => {
    const c = child(),
      fixture = await platformActionFixture()
    await preferences().setPalette(c.scope, 'green')
    await seedGuardianDashboardJourney(c)
    await nativeSections().checkAction(c.scope, fixture.lesson, fixture.command)
    await current()
      .db.update(lessonEvidence)
      .set({ accountId: randomUUID() })
      .where(eq(lessonEvidence.userId, c.profileId))
    expect(
      await rejected(() =>
        new DrizzleGuardianDashboardReader(current().db, clock).read(guardianSelection(c)),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })

  test.each([
    'lesson',
    'module',
  ] as const)('dashboard por guarda não conclui curso com %s arquivado no numerador', async (kind) => {
    const c = child(),
      fixture = await platformActionFixture(),
      activeModule = randomUUID(),
      activeLesson = randomUUID()
    await preferences().setPalette(c.scope, 'green')
    await seedGuardianDashboardJourney(c)
    await nativeSections().checkAction(c.scope, fixture.lesson, fixture.command)
    await nativeLessonState().complete(c.scope, fixture.lesson)
    await current().db.insert(modules).values({
      id: activeModule,
      courseId: fixture.courseId,
      title: 'Módulo ativo',
      sortOrder: 1,
      createdAt: clock(),
      updatedAt: clock(),
    })
    await current()
      .db.insert(lessons)
      .values({
        id: activeLesson,
        moduleId: activeModule,
        courseId: fixture.courseId,
        slug: `active-${activeLesson}`,
        title: 'Aula ativa ainda não concluída',
        sortOrder: 0,
        isPublished: true,
        createdAt: clock(),
        updatedAt: clock(),
      })
    if (kind === 'lesson')
      await current()
        .db.update(lessons)
        .set({ archivedAt: clock() })
        .where(eq(lessons.id, fixture.lessonId))
    else
      await current()
        .db.update(modules)
        .set({ archivedAt: clock() })
        .where(eq(modules.id, fixture.lesson.moduleId))
    const view = await new DrizzleGuardianDashboardReader(current().db, clock).read(
      guardianSelection(c),
    )
    const legacy = new DrizzleProgressRepository(current().db)
    expect(
      await legacy.countCompletedPublishedByCourseIds(c.profileId, [fixture.courseId]),
    ).toEqual(new Map())
    expect(await legacy.countCompletedPublished(c.profileId, fixture.courseId)).toBe(0)
    expect({ completed: view.coursesCompleted, inProgress: view.coursesInProgress }).toEqual({
      completed: 0,
      inProgress: 0,
    })
  })

  test('dashboard por guarda identifica recorte de habilidades sem transformar teto em total integral', async () => {
    const c = child(),
      fixture = await platformActionFixture()
    await preferences().setPalette(c.scope, 'green')
    await seedGuardianDashboardJourney(c)
    await nativeSections().checkAction(c.scope, fixture.lesson, fixture.command)
    const rows = Array.from({ length: 2000 }, (_, index): typeof lessonEvidence.$inferInsert => ({
      id: randomUUID(),
      subjectKind: 'learner_profile' as const,
      userId: c.profileId,
      accountId: c.creator,
      lessonId: fixture.lessonId,
      sectionId: fixture.sectionId,
      kind: 'section_project',
      revision: 'f'.repeat(32),
      payload: { results: [{ checkId: 'synthetic-goal', passed: true }] },
      createdAt: new Date(base - 2001 + index),
    }))
    await current().db.insert(lessonEvidence).values(rows)
    const reader = new DrizzleGuardianDashboardReader(current().db, () => new Date(base + 500)),
      selection = guardianSelection(c)
    expect((await reader.read(selection)).limits).toEqual({ skills: false, topics: false })
    await current()
      .db.insert(lessonEvidence)
      .values({
        id: randomUUID(),
        subjectKind: 'learner_profile' as const,
        userId: c.profileId,
        accountId: c.creator,
        lessonId: fixture.lessonId,
        sectionId: fixture.sectionId,
        kind: 'section_project',
        revision: 'f'.repeat(32),
        payload: { results: [{ checkId: 'synthetic-goal', passed: true }] },
        createdAt: clock(),
      })
    expect((await reader.read(selection)).limits).toEqual({ skills: true, topics: false })
    const [stored] = await current()
      .sql`select count(*)::int as count from members.lesson_evidence where user_id=${c.profileId}::uuid and kind='section_project'`
    expect(stored?.count).toBe(2001)
  })

  test('dashboard por guarda mantém prazo original durante a leitura conjunta e não publica snapshot tardio', async () => {
    const c = child(),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await preferences().setPalette(c.scope, 'green')
    await seedGuardianDashboardJourney(c)
    let time = base
    const reader = new DrizzleGuardianDashboardReader(current().db, () => new Date(time))
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`lock table members.gamification_profiles in access exclusive mode`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => reader.read(guardianSelection(c)))
    try {
      await waitForDatabaseWait('relation')
      time = base + 1001
      release.resolve()
      expect(await pending).toBeInstanceOf(ParentAuthorityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
  })

  test('responsável lê progresso com sessão própria após expirar estudo e cercar criador, sem assumir origem ou expor conteúdo', async () => {
    const c = child(),
      fixture = await platformActionFixture(),
      selection = guardianSelection(c)
    await preferences().setPalette(c.scope, 'green')
    await nativeSections().checkAction(c.scope, fixture.lesson, fixture.command)
    await nativeLessonState().complete(c.scope, fixture.lesson)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    let calls = 0
    const now = () => new Date(base + 2001),
      authority: GuardianAuthorizationAuthority = {
        async authorize(request) {
          calls++
          expect(request).toEqual({
            actor: selection.actor,
            profileId: c.profileId,
            permission: 'read_progress',
          })
          return {
            ...request,
            allowed: true,
            authorizationVersion: 3,
            validUntil: new Date(base + 3001).toISOString(),
          }
        },
      }
    const service = new GetGuardianCourseProgressService({
      authority,
      reader: new DrizzleGuardianCourseProgressReader(current().db, now),
      clock: now,
    })
    expect(await service.execute(selection.actor, c.profileId, fixture.courseId)).toEqual({
      profileId: c.profileId,
      courseId: fixture.courseId,
      title: 'Aula sintética',
      totalLessons: 1,
      completedLessons: 1,
      lastCompletedAt: clock().toISOString(),
      lastAccess: null,
      lessons: [{ id: fixture.lessonId, title: 'Aula', completed: true }],
    })
    expect(calls).toBe(1)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toMatchObject([{ creatorAccountSnapshotId: c.creator }])
  })

  test('relatório parental conserva namespace infantil com UUID adulto igual e nega mudança de audiência do catálogo', async () => {
    const c = child(true),
      fixture = await platformActionFixture(),
      selection = guardianSelection(c)
    await preferences().setPalette(c.scope, 'green')
    await nativeSections().checkAction(c.scope, fixture.lesson, fixture.command)
    await nativeLessonState().complete(c.scope, fixture.lesson)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.profileId, createdAt: clock() })
    const service = new GetGuardianCourseProgressService({
      authority: {
        async authorize(request) {
          return {
            ...request,
            allowed: true,
            authorizationVersion: 3,
            validUntil: selection.validUntil,
          }
        },
      },
      reader: new DrizzleGuardianCourseProgressReader(current().db, clock),
      clock,
    })
    expect(await service.execute(selection.actor, c.profileId, fixture.courseId)).toMatchObject({
      profileId: c.profileId,
      completedLessons: 1,
    })
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, fixture.courseId))
    expect(
      await rejected(() => service.execute(selection.actor, c.profileId, fixture.courseId)),
    ).toBeInstanceOf(ForbiddenError)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toMatchObject([{ creatorAccountSnapshotId: c.creator, deletedAt: null }])
  })

  test('relatório parental trata fonte incoerente como indisponibilidade, sem atribuir erro de validação à família', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      selection = guardianSelection(c)
    await preferences().setPalette(c.scope, 'green')
    await current().db.update(courses).set({ title: '' }).where(eq(courses.id, fixture.courseId))
    const service = new GetGuardianCourseProgressService({
      authority: {
        async authorize(request) {
          return {
            ...request,
            allowed: true,
            authorizationVersion: 3,
            validUntil: selection.validUntil,
          }
        },
      },
      reader: new DrizzleGuardianCourseProgressReader(current().db, clock),
      clock,
    })
    expect(
      await rejected(() => service.execute(selection.actor, c.profileId, fixture.courseId)),
    ).toBeInstanceOf(ParentAuthorityUnavailableError)
  })

  test('relatório parental reautoriza a cada leitura e nunca materializa identidade ausente no GET', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      selection = guardianSelection(c)
    let allowed = false,
      calls = 0
    const authority: GuardianAuthorizationAuthority = {
      async authorize(request) {
        calls++
        return {
          ...request,
          allowed,
          authorizationVersion: allowed ? 3 : null,
          validUntil: selection.validUntil,
        }
      },
    }
    const service = new GetGuardianCourseProgressService({
      authority,
      reader: new DrizzleGuardianCourseProgressReader(current().db, clock),
      clock,
    })
    expect(
      await rejected(() => service.execute(selection.actor, c.profileId, fixture.courseId)),
    ).toBeInstanceOf(ContentNotFoundError)
    allowed = true
    expect(
      await rejected(() => service.execute(selection.actor, c.profileId, fixture.courseId)),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    await preferences().setPalette(c.scope, 'green')
    expect(
      (await service.execute(selection.actor, c.profileId, fixture.courseId)).completedLessons,
    ).toBe(0)
    allowed = false
    expect(
      await rejected(() => service.execute(selection.actor, c.profileId, fixture.courseId)),
    ).toBeInstanceOf(ContentNotFoundError)
    expect(calls).toBe(4)
  })

  test('leitor parental exige finalidade exata e cerca guardião atual e criança separadamente do criador histórico', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      selection = guardianSelection(c),
      reader = new DrizzleGuardianCourseProgressReader(current().db, clock)
    await preferences().setPalette(c.scope, 'green')
    expect(
      await rejected(() =>
        reader.read({ ...selection, permission: 'manage_consents' }, fixture.courseId),
      ),
    ).toBeInstanceOf(ContentNotFoundError)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    expect((await reader.read(selection, fixture.courseId)).totalLessons).toBe(1)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: selection.actor.userId, createdAt: clock() })
    expect(await rejected(() => reader.read(selection, fixture.courseId))).toBeInstanceOf(
      ContentNotFoundError,
    )
    const next = { ...selection, actor: { userId: randomUUID(), sessionId: randomUUID() } }
    expect((await reader.read(next, fixture.courseId)).totalLessons).toBe(1)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => reader.read(next, fixture.courseId))).toBeInstanceOf(
      ContentNotFoundError,
    )
  })

  test('leitor parental não devolve snapshot após janela vencer no SQL nem aceita renovação do objeto do chamador', async () => {
    let time = base
    const c = child(),
      fixture = await sectionFixture(),
      selection = { ...guardianSelection(c) },
      reader = new DrizzleGuardianCourseProgressReader(current().db, () => new Date(time)),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await preferences().setPalette(c.scope, 'green')
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`lock table members.lesson_completions in access exclusive mode`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => reader.read(selection, fixture.courseId))
    try {
      await waitForDatabaseWait('relation')
      time = base + 1001
      selection.validUntil = new Date(base + 2000).toISOString()
      release.resolve()
      expect(await pending).toBeInstanceOf(ParentAuthorityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
  })

  test('leitor parental converte timeout SQL real em indisponibilidade sem devolver progresso', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      selection = { ...guardianSelection(c), validUntil: new Date(base + 250).toISOString() },
      reader = new DrizzleGuardianCourseProgressReader(current().db, clock),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await preferences().setPalette(c.scope, 'green')
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`lock table members.lesson_completions in access exclusive mode`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => reader.read(selection, fixture.courseId))
    try {
      await waitForDatabaseWait('relation')
      expect(await pending).toBeInstanceOf(ParentAuthorityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
  })

  test('adulto e criança com mesmo UUID conservam preferências independentes', async () => {
    const c = child(true),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      },
      repo = preferences()
    await repo.setPalette(adult, 'pink')
    await repo.setPalette(c.scope, 'green')
    expect(await repo.getPalette(adult)).toBe('pink')
    expect(await repo.getPalette(c.scope)).toBe('green')
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, c.profileId)),
    ).toHaveLength(2)
    await repo.setPalette(c.scope, null)
    expect(await repo.getPalette(c.scope)).toBeNull()
    expect(await repo.getPalette(adult)).toBe('pink')
  })

  test.each([
    false,
    true,
  ])('cerca do login não impede escrita infantil, UUID compartilhado=%s', async (shared) => {
    const c = child(shared),
      repo = preferences()
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const adult: AccountSessionLearningStorageContext = {
      kind: 'adult_account',
      accountId: c.creator,
    }
    expect(await rejected(() => repo.setPalette(adult, 'orange'))).toBeInstanceOf(ForbiddenError)
    expect(await rejected(() => repo.getPalette(adult))).toBeInstanceOf(ForbiddenError)
    await repo.setPalette(c.scope, 'teal')
    expect(await repo.getPalette(c.scope)).toBe('teal')
    expect(
      (
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
      )[0]?.creatorAccountSnapshotId,
    ).toBe(c.creator)
    expect(await current().db.select().from(accessGrants)).toHaveLength(0)
  })

  test('cerca infantil terminal não fecha a identidade adulta com UUID igual', async () => {
    const c = child(true),
      repo = preferences(),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      }
    await repo.setPalette(c.scope, 'green')
    await repo.setPalette(adult, 'pink')
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => repo.setPalette(c.scope, 'orange'))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(await rejected(() => repo.getPalette(c.scope))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    await repo.setPalette(adult, 'purple')
    expect(await repo.getPalette(adult)).toBe('purple')
    expect(
      (
        await current()
          .db.select()
          .from(learningPreferences)
          .where(eq(learningPreferences.subjectId, c.profileId))
      ).find((r) => r.subjectKind === 'learner_profile')?.palette,
    ).toBe('green')
  })

  test('outro guardião conserva mesma proveniência e mudança do criador é recusada', async () => {
    const c = child(),
      repo = preferences()
    await repo.setPalette(c.scope, 'green')
    const next = withAnotherAuthorizer(c.scope, 2)
    await repo.setPalette(next, 'orange')
    expect(await repo.getPalette(c.scope)).toBe('orange')
    expect(
      await rejected(() =>
        repo.setPalette(
          {
            ...next,
            scope: {
              ...next.scope,
              identity: { ...next.scope.identity, creatorAccountSnapshotId: randomUUID() },
            },
          },
          'pink',
        ),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      (
        await current()
          .db.select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
      )[0]?.creatorAccountSnapshotId,
    ).toBe(c.creator)
  })

  test('janela vencida antes da gravação não classifica nem altera o perfil', async () => {
    const c = child(),
      repo = new DrizzleLearningPreferencesRepository(current().db, () => new Date(base + 2000))
    expect(await rejected(() => repo.setPalette(c.scope, 'pink'))).toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test('preferência antiga de teste não vira origem, namespace ou cópia implícita', async () => {
    const c = child(),
      repo = preferences()
    await current()
      .db.insert(profilePreferences)
      .values({ userId: c.profileId, accountId: c.creator, palette: 'orange', updatedAt: clock() })
    expect(await repo.getPalette(c.scope)).toBeNull()
    await repo.setPalette(c.scope, 'teal')
    expect(
      (
        await current()
          .db.select()
          .from(profilePreferences)
          .where(eq(profilePreferences.userId, c.profileId))
      )[0]?.palette,
    ).toBe('orange')
  })

  test('purga antiga recusa dados canônicos antes de instalar cerca do login', async () => {
    const c = child(),
      repo = preferences()
    await repo.setPalette(c.scope, 'green')
    expect(
      await rejected(() =>
        new DrizzleUserDataPurgeRepository(current().db).purgeForUser({
          accountId: c.creator,
          userIds: [c.creator, c.profileId],
          cleanup: {
            id: randomUUID(),
            prefixes: ['synthetic/'],
            createdAt: clock(),
            notBefore: clock(),
          },
        }),
      ),
    ).toBeInstanceOf(CanonicalAccountRemovalRequiredError)
    expect(await repo.getPalette(c.scope)).toBe('green')
    expect(
      await current()
        .db.select()
        .from(accountDeletionFences)
        .where(eq(accountDeletionFences.accountId, c.creator)),
    ).toHaveLength(0)
  })

  legacySourceTest(
    'purga legada de adulto sem criança canônica remove somente suas novas preferências',
    async () => {
      const accountId = randomUUID(),
        c = child(),
        repo = preferences()
      await repo.setPalette({ kind: 'adult_account', accountId }, 'orange')
      await repo.setPalette(c.scope, 'green')
      await new DrizzleUserDataPurgeRepository(current().db).purgeForUser({
        accountId,
        userIds: [accountId],
        cleanup: {
          id: randomUUID(),
          prefixes: ['synthetic/'],
          createdAt: clock(),
          notBefore: clock(),
        },
      })
      expect(
        await current()
          .db.select()
          .from(learningPreferences)
          .where(eq(learningPreferences.subjectId, accountId)),
      ).toHaveLength(0)
      expect(await repo.getPalette(c.scope)).toBe('green')
    },
  )

  async function waitForDatabaseWait(
    waitEvent: 'advisory' | 'relation' | 'transactionid' = 'advisory',
  ) {
    for (let i = 0; i < 200; i++) {
      const rows = await current().db.execute(
        sql`select 1 from pg_stat_activity where datname = current_database() and wait_event = ${waitEvent}`,
      )
      if (rows.length) return
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    throw new Error('Consulta não esperou a trava real.')
  }

  async function sectionFixture(
    audience: 'kids' | 'adult' = 'kids',
    learner: 'child' | 'parents' = 'child',
  ) {
    const courseId = randomUUID(),
      moduleId = randomUUID(),
      lessonId = randomUUID(),
      sectionId = randomUUID(),
      revision = randomUUID()
    await current()
      .db.insert(courses)
      .values({
        id: courseId,
        slug: `subject-${courseId}`,
        title: 'Aula sintética',
        audience,
        learner,
        status: 'published',
        createdAt: clock(),
        updatedAt: clock(),
      })
    await current().db.insert(modules).values({
      id: moduleId,
      courseId,
      title: 'Módulo',
      sortOrder: 0,
      createdAt: clock(),
      updatedAt: clock(),
    })
    await current()
      .db.insert(lessons)
      .values({
        id: lessonId,
        moduleId,
        courseId,
        slug: `section-${lessonId}`,
        title: 'Aula',
        sortOrder: 0,
        isPublished: true,
        createdAt: clock(),
        updatedAt: clock(),
      })
    await current()
      .db.insert(lessonStructures)
      .values({
        lessonId,
        revision,
        sections: [
          {
            ...defaultLessonSection(sectionId, 'Cor', []),
            completion: { version: 1, blockIds: [], platformAction: 'change-theme' },
          },
        ],
      })
    const input: SaveLearningSectionProgress = {
      lessonId,
      structureRevision: revision,
      records: [
        {
          sectionId,
          revision: 'f'.repeat(32),
          completedAt: clock().toISOString(),
          projectPassed: false,
        },
      ],
      blockRevisions: [],
      evidence: {
        id: randomUUID(),
        kind: 'platform_action',
        blockId: null,
        sectionId,
        revision: 'f'.repeat(32),
        createdAt: clock().toISOString(),
        payload: { action: 'change-theme', passed: true, palette: 'green' },
      },
    }
    return {
      courseId,
      lessonId,
      sectionId,
      input,
      publication: {
        courseId,
        modality: 'recorded' as const,
        structureRevision: revision,
        blocks: [],
      },
    }
  }

  function nativeSections(now: () => Date = clock) {
    return new LearnerSectionProgressionService({
      facts: new DrizzleLearningSectionFactsReader(current().db, now),
      sections: new DrizzleLearningSectionProgressRepository(current().db, now),
      actions: new DrizzleLearningPlatformActionRepository(current().db, now),
      appearance: new DrizzleLearningAppearanceReader(current().db, now),
      preferences: new DrizzleLearningPreferencesRepository(current().db, now),
      clock: now,
    })
  }

  async function platformActionFixture() {
    const fixture = await sectionFixture()
    const lesson = await new DrizzleCourseRepository(current().db).findLessonWithContent(
      fixture.lessonId,
    )
    if (!lesson) throw new Error('Aula sintética ausente.')
    return {
      ...fixture,
      lesson,
      command: {
        id: randomUUID(),
        sectionId: fixture.sectionId,
        revision: fixture.input.structureRevision,
      },
    }
  }

  test.each([
    'kids',
    'adult',
  ] as const)('prévia da equipe em curso %s não consulta nem materializa fatos do aluno', async (audience) => {
    const fixture = await platformActionFixture(),
      accountId = randomUUID(),
      repository = new DrizzleLearningRepository(current().db),
      gate = new LessonSectionGate(
        nativeSections(),
        {
          read: async () => {
            throw new Error('Leitor antigo não pode atender a prévia')
          },
          assertSection: async () => {
            throw new Error('Portão antigo não pode atender a prévia')
          },
          assertBlock: async () => {
            throw new Error('Portão antigo não pode atender a prévia')
          },
        },
        repository,
      )
    if (audience === 'adult')
      await current()
        .db.update(courses)
        .set({ audience: 'adult' })
        .where(eq(courses.id, fixture.lesson.courseId))
    await current()
      .db.update(lessonStructures)
      .set({
        sections: [
          {
            ...defaultLessonSection(fixture.sectionId, 'Conferência editorial', []),
            completion: { version: 1, blockIds: [] },
          },
        ],
      })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    const lesson = await new DrizzleCourseRepository(current().db).findLessonWithContent(
      fixture.lessonId,
    )
    if (!lesson) throw new Error('Aula da prévia ausente')
    const preview = {
      preview: true,
      storage: {
        resolve: async (): Promise<AccountSessionLearningStorageContext> => ({
          kind: 'adult_account',
          accountId,
        }),
      },
    }
    let view: Awaited<ReturnType<LessonSectionGate['assertSection']>>
    const failure = await rejectedOrNull(async () => {
      view = await gate.assertSection(preview, lesson, fixture.sectionId)
    })
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.userId, accountId)),
    ).toHaveLength(0)
    expect(failure).toBeNull()
    expect(view).toBeUndefined()
    expect(await gate.read(preview, lesson)).toBeUndefined()
    expect(await gate.readAccessible(preview, lesson)).toEqual({
      sectionProgress: undefined,
      accessible: null,
    })
    expect(await rejected(() => gate.assertSection(preview, lesson, randomUUID()))).toBeInstanceOf(
      LessonNotFoundError,
    )
    expect(await rejected(() => gate.checkAction(preview, lesson, fixture.command))).toBeInstanceOf(
      ForbiddenError,
    )
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.userId, accountId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.userId, accountId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, accountId)),
    ).toHaveLength(0)
  })

  test('conferência nativa da cor preserva origem, repete recibo e mantém conclusão após limpar preferência', async () => {
    const c = child(),
      fixture = await platformActionFixture(),
      service = nativeSections()
    await preferences().setPalette(c.scope, 'green')
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const first = await service.checkAction(c.scope, fixture.lesson, fixture.command)
    expect(first.passed).toBe(true)
    expect(first.palette).toBe('green')
    expect(first.sectionProgress?.sections[0]?.status).toBe('completed')
    const [evidence] = await current()
      .db.select()
      .from(lessonEvidence)
      .where(eq(lessonEvidence.id, fixture.command.id))
    expect(evidence?.accountId).toBe(c.creator)
    expect(evidence?.userId).toBe(c.profileId)
    await preferences().setPalette(c.scope, null)
    expect(await service.checkAction(c.scope, fixture.lesson, fixture.command)).toEqual(first)
    const next = await service.checkAction(c.scope, fixture.lesson, {
      ...fixture.command,
      id: randomUUID(),
    })
    expect(next.passed).toBe(false)
    expect(next.sectionProgress?.sections[0]?.status).toBe('completed')
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(2)
  })

  test('conferências concorrentes com o mesmo nonce gravam uma evidência e devolvem o resultado aceito', async () => {
    const c = child(),
      fixture = await platformActionFixture(),
      service = nativeSections()
    await preferences().setPalette(c.scope, 'green')
    const results = await Promise.all([
      service.checkAction(c.scope, fixture.lesson, fixture.command),
      service.checkAction(c.scope, fixture.lesson, fixture.command),
    ])
    expect(results[0]).toEqual(results[1])
    expect(results[0]?.passed).toBe(true)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
    const other = child()
    expect(
      await rejected(() => service.checkAction(other.scope, fixture.lesson, fixture.command)),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        service.checkAction(c.scope, fixture.lesson, {
          ...fixture.command,
          revision: randomUUID(),
        }),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })

  test.each([
    'customize-avatar',
    'customize-room',
  ] as const)('conferência nativa %s usa aparência do perfil e conserva o resultado aceito', async (action) => {
    const c = child(),
      fixture = await platformActionFixture(),
      service = nativeSections()
    const structure = [
      {
        ...defaultLessonSection(fixture.sectionId, 'Aparência', []),
        completion: { version: 1 as const, blockIds: [], platformAction: action },
      },
    ]
    await current()
      .db.update(lessonStructures)
      .set({ sections: structure })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    const avatar = { ...defaultAvatarConfig(c.profileId), customized: true }
    if (action === 'customize-avatar')
      await new DrizzleAvatarRepository(current().db).upsertConfig(
        c.profileId,
        c.creator,
        'kids',
        avatar,
        clock(),
      )
    else {
      const rooms = new DrizzleRoomRepository(current().db)
      await rooms.addToInventory(c.profileId, 'kids', 'floresta', clock())
      await rooms.upsertState(
        c.profileId,
        c.creator,
        'kids',
        { ...defaultRoomState(), theme: 'floresta' },
        clock(),
      )
    }
    const first = await service.checkAction(c.scope, fixture.lesson, fixture.command)
    expect(first.action).toBe(action)
    expect(first.passed).toBe(true)
    expect(first.sectionProgress?.sections[0]?.status).toBe('completed')
    if (action === 'customize-avatar') expect(first.avatarSlots).toEqual(avatar.slots)
    expect(
      await service.checkAction(withAnotherAuthorizer(c.scope), fixture.lesson, fixture.command),
    ).toEqual(first)
  })

  test('recibo de conferência aceito permanece consultável após republicação; nonce novo exige revisão atual', async () => {
    const c = child(),
      fixture = await platformActionFixture(),
      service = nativeSections()
    await preferences().setPalette(c.scope, 'green')
    const first = await service.checkAction(c.scope, fixture.lesson, fixture.command)
    await current()
      .db.update(lessonStructures)
      .set({ revision: randomUUID() })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    const replay = await service.checkAction(c.scope, fixture.lesson, fixture.command)
    expect(replay.passed).toBe(first.passed)
    expect(replay.palette).toBe(first.palette)
    expect(
      await rejected(() =>
        service.checkAction(c.scope, fixture.lesson, { ...fixture.command, id: randomUUID() }),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
  })

  test('conferência e recibo tratam UUIDs em maiúsculas como o mesmo pedido canônico', async () => {
    const c = child(),
      fixture = await platformActionFixture(),
      service = nativeSections()
    await preferences().setPalette(c.scope, 'green')
    const uppercase = {
      id: fixture.command.id.toUpperCase(),
      sectionId: fixture.command.sectionId.toUpperCase(),
      revision: fixture.command.revision.toUpperCase(),
    }
    const first = await service.checkAction(c.scope, fixture.lesson, uppercase)
    expect(first.passed).toBe(true)
    expect(await service.checkAction(c.scope, fixture.lesson, fixture.command)).toEqual(first)
    const receipt = await new DrizzleLearningPlatformActionRepository(current().db, clock).find(
      c.scope,
      {
        id: uppercase.id,
        lessonId: fixture.lessonId.toUpperCase(),
        sectionId: uppercase.sectionId,
        structureRevision: uppercase.revision,
      },
    )
    expect(receipt?.state).toBe('replayed')
    expect(receipt?.result.passed).toBe(true)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
  })

  test('conferência nativa recusa prazo vencido após ler a cor mesmo que o chamador amplie seu objeto', async () => {
    const c = child(),
      fixture = await platformActionFixture(),
      lock = 'storage-test:platform-action-insert'
    await preferences().setPalette(c.scope, 'green')
    const context = {
      ...c.scope,
      scope: { ...c.scope.scope, validUntil: new Date(base + 1000).toISOString() },
    }
    let time = base
    const service = nativeSections(() => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_platform_action() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:platform-action-insert',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_platform_action before insert on members.lesson_evidence for each row execute function members.test_block_platform_action()`,
    )
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = service.checkAction(context, fixture.lesson, fixture.command).then(
      () => null,
      (cause) => cause,
    )
    try {
      await waitForDatabaseWait()
      time = base + 1001
      context.scope.validUntil = new Date(base + 2000).toISOString()
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_platform_action on members.lesson_evidence`,
      )
      await current().db.execute(sql`drop function members.test_block_platform_action()`)
    }
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(await preferences().getPalette(c.scope)).toBe('green')
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(1)
  })

  test('leitor de fatos recusa conteúdo de outra aula, bloco desatualizado e aula retirada', async () => {
    const c = child(),
      fixture = await platformActionFixture(),
      reader = new DrizzleLearningSectionFactsReader(current().db, clock)
    expect(
      await rejected(() => reader.read(c.scope, { ...fixture.lesson, courseId: randomUUID() })),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        reader.read(c.scope, {
          ...fixture.lesson,
          blocks: [
            {
              id: randomUUID(),
              lessonId: fixture.lessonId,
              kind: 'video',
              sortOrder: 0,
              contentRevision: randomUUID(),
              content: { kind: 'video', provider: 'file', src: 'synthetic-video' },
            },
          ],
        }),
      ),
    ).toBeInstanceOf(LearningConflictError)
    await current()
      .db.update(lessons)
      .set({ isPublished: false })
      .where(eq(lessons.id, fixture.lessonId))
    expect(await rejected(() => reader.read(c.scope, fixture.lesson))).toBeInstanceOf(
      LessonNotFoundError,
    )
  })

  function nativeLessonState(now: () => Date = clock) {
    return new LearnerLessonStateService({
      states: new DrizzleLearningLessonStateRepository(current().db, now),
      facts: new DrizzleLearningSectionFactsReader(current().db, now),
      sections: nativeSections(now),
    })
  }

  async function serverLesson(lessonId: string) {
    const lesson = await new DrizzleCourseRepository(current().db).findLessonWithContent(lessonId)
    if (!lesson) throw new Error('Aula sintética ausente.')
    return lesson
  }

  test('conclusão nativa exige os critérios, preserva primeiro instante e não reabre aula concluída após edição', async () => {
    const c = child(),
      fixture = await nativeQuizFixture(true),
      service = nativeLessonState()
    expect(await rejected(() => service.complete(c.scope, fixture.lesson))).toBeInstanceOf(
      SectionGateError,
    )
    await fixture.service.check(c.scope, fixture.lesson, fixture.blockId, fixture.command(true))
    const receipts = await Promise.all([
      service.complete(c.scope, fixture.lesson),
      service.complete(withAnotherAuthorizer(c.scope), fixture.lesson),
    ])
    expect(receipts.map((receipt) => receipt.firstCompletion).sort()).toEqual([false, true])
    expect(receipts[0]?.completedAt).toEqual(clock())
    expect(receipts[1]?.completedAt).toEqual(clock())
    await current()
      .db.insert(lessonBlocks)
      .values({
        id: randomUUID(),
        lessonId: fixture.lessonId,
        kind: 'coming_soon',
        content: { kind: 'coming_soon' },
        contentRevision: 'e'.repeat(32),
        sortOrder: 1,
      })
    const retry = await service.complete(
      withAnotherAuthorizer(c.scope),
      await serverLesson(fixture.lessonId),
    )
    expect(retry.firstCompletion).toBe(false)
    expect(retry.completedAt).toEqual(clock())
  })

  test('retomada nativa salva e retrocede posição sem concluir partes ou a aula e conserva instante real da escrita', async () => {
    const c = child(),
      fixture = await platformActionFixture(),
      service = nativeLessonState()
    expect(await service.savePosition(c.scope, fixture.lesson, 72)).toEqual({
      lessonId: fixture.lessonId,
      positionSeconds: 72,
      updatedAt: clock().toISOString(),
    })
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    await service.savePosition(withAnotherAuthorizer(c.scope), fixture.lesson, 18)
    const facts = await new DrizzleLearningSectionFactsReader(current().db, clock).read(
      c.scope,
      fixture.lesson,
    )
    expect(facts.lessonState).toEqual({ completedAt: null, positionSeconds: 18 })
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonCompletions)
        .where(eq(lessonCompletions.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test('conclusão nativa de layout antigo reconhece certificado emitido mesmo sem critério autoral de seção', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      blockId = randomUUID(),
      service = nativeLessonState()
    await current()
      .db.insert(lessonBlocks)
      .values({
        id: blockId,
        lessonId: fixture.lessonId,
        kind: 'certificate',
        content: { kind: 'certificate' },
        contentRevision: 'c'.repeat(32),
        sortOrder: 0,
      })
    await current()
      .db.update(lessonStructures)
      .set({ sections: [defaultLessonSection(fixture.lessonId, 'Certificado', [blockId])] })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    const lesson = await serverLesson(fixture.lessonId)
    expect(await rejected(() => service.complete(c.scope, lesson))).toBeInstanceOf(
      CertificateGateNotIssuedError,
    )
    await new DrizzleLearningCertificateRepository(current().db, clock).issue(c.scope, {
      id: randomUUID(),
      serial: generateSerial(clock()),
      courseId: fixture.courseId,
      studentName: 'Pessoa de teste',
      completedAt: clock(),
    })
    expect((await service.complete(c.scope, lesson)).firstCompletion).toBe(true)
  })

  test.each([
    'complete',
    'position',
  ] as const)('estado nativo %s expira durante INSERT sem guardar conclusão, posição ou binding', async (method) => {
    let time = base
    const c = child(),
      fixture = await sectionFixture(),
      service = nativeLessonState(() => new Date(time)),
      lock = 'storage-test:native-lesson-state'
    await current()
      .db.update(lessonStructures)
      .set({ sections: [defaultLessonSection(fixture.lessonId, 'Aula', [])] })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    const lesson = await serverLesson(fixture.lessonId),
      context = {
        ...c.scope,
        scope: { ...c.scope.scope, validUntil: new Date(base + 1000).toISOString() },
      },
      table = method === 'complete' ? 'lesson_completions' : 'lesson_progress'
    await current().db.execute(
      sql`create function members.test_block_native_lesson_state() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:native-lesson-state',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_native_lesson_state before insert on ${sql.identifier('members')}.${sql.identifier(table)} for each row execute function members.test_block_native_lesson_state()`,
    )
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = (
      method === 'complete'
        ? service.complete(context, lesson)
        : service.savePosition(context, lesson, 66)
    ).then(
      () => null,
      (cause) => cause,
    )
    try {
      await waitForDatabaseWait()
      time = base + 1001
      context.scope.validUntil = new Date(base + 2000).toISOString()
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_native_lesson_state on ${sql.identifier('members')}.${sql.identifier(table)}`,
      )
      await current().db.execute(sql`drop function members.test_block_native_lesson_state()`)
    }
    expect(
      await current()
        .db.select()
        .from(lessonCompletions)
        .where(eq(lessonCompletions.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonProgress)
        .where(eq(lessonProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test('progresso nativo do curso usa catálogo publicado, origem estável e última atividade combinada sem criar estado em GET', async () => {
    let time = base
    const now = () => new Date(time)
    const c = child(),
      fixture = await activityFixture(),
      reader = new DrizzleLearningCourseProgressReader(current().db, now)
    const empty = await reader.read(c.scope, fixture.courseId.toUpperCase())
    expect(empty.totalLessons).toBe(1)
    expect(empty.completedLessons).toBe(0)
    expect(empty.lastAccess).toBeNull()
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    await new DrizzleLearningLessonStateRepository(current().db, clock).complete(
      c.scope,
      fixture.lessonId,
      fixture.publication,
    )
    time = base + 10
    await new DrizzleLearningLessonStateRepository(current().db, now).savePosition(
      c.scope,
      fixture.lessonId,
      72,
      fixture.publication,
    )
    time = base + 20
    await new DrizzleLearningActivityRepository(current().db, now).save(
      c.scope,
      {
        lessonId: fixture.lessonId,
        progress: { ...fixture.progress, updatedAt: now().toISOString() },
      },
      fixture.publication,
    )
    time = base + 30
    await new DrizzleLearningActivityRepository(current().db, now).navigate(
      c.scope,
      fixture.lessonId,
      fixture.sectionId,
      false,
      fixture.publication,
    )
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const state = await reader.read(withAnotherAuthorizer(c.scope), fixture.courseId)
    expect(state.completedLessonIds).toEqual([fixture.lessonId])
    expect(state.completedLessons).toBe(1)
    expect(state.totalLessons).toBe(1)
    expect(state.lastCompletedAt).toEqual(clock())
    expect(state.lastAccess).toEqual({ lessonId: fixture.lessonId, at: now() })
    await current()
      .db.update(lessons)
      .set({ isPublished: false })
      .where(eq(lessons.id, fixture.lessonId))
    const hidden = await reader.read(c.scope, fixture.courseId)
    expect(hidden.totalLessons).toBe(0)
    expect(hidden.completedLessons).toBe(0)
    expect(hidden.lastCompletedAt).toBeNull()
    expect(hidden.lastAccess).toBeNull()
    expect(
      await current()
        .db.select()
        .from(lessonCompletions)
        .where(eq(lessonCompletions.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
  })

  test('mover aula concluída muda a composição atual dos cursos sem regravar o curso histórico da conclusão', async () => {
    const c = child(),
      first = await platformActionFixture(),
      other = await platformActionFixture(),
      reader = new DrizzleLearningCourseProgressReader(current().db, clock)
    await new DrizzleLearningLessonStateRepository(current().db, clock).complete(
      c.scope,
      first.lessonId,
      first.publication,
    )
    await current()
      .db.update(lessons)
      .set({ courseId: other.courseId, moduleId: other.lesson.moduleId, sortOrder: 1 })
      .where(eq(lessons.id, first.lessonId))
    const before = await reader.read(c.scope, first.courseId),
      after = await reader.read(c.scope, other.courseId)
    expect(before.totalLessons).toBe(0)
    expect(before.completedLessons).toBe(0)
    expect(after.totalLessons).toBe(2)
    expect(after.completedLessonIds).toEqual([first.lessonId])
    const [fact] = await current()
      .db.select()
      .from(lessonCompletions)
      .where(eq(lessonCompletions.lessonId, first.lessonId))
    expect(fact?.courseId).toBe(first.courseId)
  })

  test('curso nativo recusa histórico não classificado e não usa binding válido para corrigir origem divergente', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      reader = new DrizzleLearningCourseProgressReader(current().db, clock)
    await current()
      .db.insert(lessonNavigation)
      .values({
        subjectKind: 'learner_profile' as const,
        userId: c.profileId,
        accountId: c.creator,
        lessonId: fixture.lessonId,
        sectionId: fixture.sectionId,
        updatedAt: clock(),
      })
    expect(await rejected(() => reader.read(c.scope, fixture.courseId))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    await current().db.insert(learningLessonSubjects).values({
      subjectId: c.profileId,
      lessonId: fixture.lessonId,
      subjectKind: 'learner_profile',
      creatorAccountSnapshotId: c.creator,
      createdAt: clock(),
    })
    await current()
      .db.update(lessonNavigation)
      .set({ accountId: c.scope.scope.actor.userId })
      .where(eq(lessonNavigation.lessonId, fixture.lessonId))
    expect(await rejected(() => reader.read(c.scope, fixture.courseId))).toBeInstanceOf(
      LearningConflictError,
    )
  })

  test('qualificação nativa em lote recusa uma aula sem binding mesmo quando outra aula do curso já está classificada', async () => {
    const c = child(),
      known = await platformActionFixture(),
      unknown = await sectionFixture(),
      reader = new DrizzleLearningCourseProgressReader(current().db, clock)
    await new DrizzleLearningLessonStateRepository(current().db, clock).complete(
      c.scope,
      known.lessonId,
      known.publication,
    )
    await current()
      .db.update(lessons)
      .set({ courseId: known.courseId, moduleId: known.lesson.moduleId, sortOrder: 1 })
      .where(eq(lessons.id, unknown.lessonId))
    await current()
      .db.insert(lessonNavigation)
      .values({
        subjectKind: 'learner_profile' as const,
        userId: c.profileId,
        accountId: c.creator,
        lessonId: unknown.lessonId,
        sectionId: unknown.sectionId,
        updatedAt: clock(),
      })
    expect(await rejected(() => reader.read(c.scope, known.courseId))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(lessonNavigation)
        .where(eq(lessonNavigation.lessonId, unknown.lessonId)),
    ).toHaveLength(1)
  })

  test('progresso nativo separa UUID adulto infantil e não adota histórico por alterar público do curso', async () => {
    const c = child(true),
      kids = await sectionFixture(),
      adult = await sectionFixture('adult'),
      reader = new DrizzleLearningCourseProgressReader(current().db, clock),
      states = new DrizzleLearningLessonStateRepository(current().db, clock),
      account: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      }
    await states.complete(c.scope, kids.lessonId, kids.publication)
    await states.savePosition(account, adult.lessonId, 13, adult.publication)
    expect((await reader.read(c.scope, kids.courseId)).completedLessons).toBe(1)
    expect((await reader.read(account, adult.courseId)).completedLessons).toBe(0)
    expect((await reader.read(account, adult.courseId)).lastAccess?.lessonId).toBe(adult.lessonId)
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, kids.courseId))
    expect(await rejected(() => reader.read(account, kids.courseId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(await rejected(() => reader.read(c.scope, adult.courseId))).toBeInstanceOf(
      ForbiddenError,
    )
  })

  test('leitura nativa do curso não devolve progresso quando a prova vence durante SELECT bloqueado', async () => {
    let time = base
    const c = child(),
      fixture = await sectionFixture(),
      reader = new DrizzleLearningCourseProgressReader(current().db, () => new Date(time)),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`lock table members.lesson_completions in access exclusive mode`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = reader.read(c.scope, fixture.courseId).then(
      () => null,
      (cause) => cause,
    )
    try {
      await waitForDatabaseWait('relation')
      time = base + 2001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
  })

  function nativeLessonView(now: () => Date = clock) {
    return new LearnerLessonViewService({
      courses: new DrizzleLearningCourseProgressReader(current().db, now),
      sections: nativeSections(now),
      clock: now,
    })
  }

  test('vista nativa oculta blocos futuros e critérios privados e mantém a retomada com outro autorizador', async () => {
    const c = child(),
      fixture = await nativeActivityFixture(),
      viewService = nativeLessonView()
    const locked = await viewService.read(c.scope, fixture.lesson)
    expect(locked.blocks).toEqual([])
    expect(
      locked.sections?.find((section) => section.id === fixture.activitySectionId)?.blockIds,
    ).toEqual([])
    expect(
      locked.sections?.find((section) => section.id === fixture.activitySectionId)?.completion,
    ).toBeUndefined()
    expect(Object.hasOwn(locked, 'commerceAccessSource')).toBe(false)
    await preferences().setPalette(c.scope, 'green')
    await nativeSections().checkAction(c.scope, fixture.lesson, {
      id: randomUUID(),
      sectionId: fixture.sectionId,
      revision: fixture.input.structureRevision,
    })
    await fixture.service.navigate(c.scope, fixture.lesson, fixture.activitySectionId)
    const unlocked = await viewService.read(withAnotherAuthorizer(c.scope), fixture.lesson)
    expect(unlocked.blocks.map((block) => block.id)).toEqual([
      fixture.videoId,
      fixture.materialId,
      fixture.activityId,
    ])
    expect(unlocked.learningProgress?.sectionId).toBe(fixture.activitySectionId)
    expect(JSON.stringify(unlocked).includes('correctChoiceId')).toBe(false)
    expect(JSON.stringify(unlocked).includes(c.creator)).toBe(false)
  })

  test('vista nativa do quiz projeta aprovação e repetições sem entregar gabarito no GET', async () => {
    const c = child(),
      fixture = await nativeQuizFixture(true),
      viewService = nativeLessonView()
    const before = await viewService.read(c.scope, fixture.lesson)
    expect(before.blocks[0]?.quizState?.passed).toBe(false)
    expect(JSON.stringify(before).includes('correctChoiceIds')).toBe(false)
    expect(JSON.stringify(before).includes('explanation')).toBe(false)
    await fixture.service.check(c.scope, fixture.lesson, fixture.blockId, fixture.command(true))
    const after = await viewService.read(withAnotherAuthorizer(c.scope), fixture.lesson)
    expect(after.blocks[0]?.quizState?.passed).toBe(true)
    expect(after.blocks[0]?.quizState?.retryAvailableAt).toBeNull()
    expect(after.sectionProgress?.sections[0]?.status).toBe('completed')
  })

  test('vista nativa respeita sequência do curso e só abre aula seguinte após conclusão real da anterior', async () => {
    const c = child(),
      first = await platformActionFixture(),
      next = await platformActionFixture(),
      viewService = nativeLessonView()
    await current()
      .db.update(lessons)
      .set({ courseId: first.courseId, moduleId: first.lesson.moduleId, sortOrder: 1 })
      .where(eq(lessons.id, next.lessonId))
    await current()
      .db.update(courses)
      .set({ sequentialLock: true })
      .where(eq(courses.id, first.courseId))
    const nextLesson = await serverLesson(next.lessonId)
    expect(await rejected(() => viewService.read(c.scope, nextLesson))).toBeInstanceOf(
      LessonLockedError,
    )
    await preferences().setPalette(c.scope, 'green')
    await nativeSections().checkAction(c.scope, first.lesson, {
      id: randomUUID(),
      sectionId: first.sectionId,
      revision: first.input.structureRevision,
    })
    await nativeLessonState().complete(c.scope, first.lesson)
    expect((await viewService.read(withAnotherAuthorizer(c.scope), nextLesson)).id).toBe(
      next.lessonId,
    )
  })

  test('vista nativa recusa prova que vence na projeção depois das leituras SQL', async () => {
    const c = child(),
      fixture = await nativeQuizFixture(true)
    let time = base,
      projectionCalls = 0
    const now = () => new Date(time)
    const viewService = new LearnerLessonViewService({
      courses: new DrizzleLearningCourseProgressReader(current().db, now),
      sections: nativeSections(now),
      clock: () => {
        if (++projectionCalls === 2) time = base + 2001
        return now()
      },
    })
    expect(await rejected(() => viewService.read(c.scope, fixture.lesson))).toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
  })

  test('conclusão e retomada preservam sujeito e origem entre guardiões sem depender do login do criador', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningLessonStateRepository(current().db, clock),
      next = withAnotherAuthorizer(c.scope)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    expect(await repo.read(c.scope, fixture.lessonId)).toEqual({
      completedAt: null,
      positionSeconds: null,
    })
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
    await repo.savePosition(c.scope, fixture.lessonId, 72, fixture.publication)
    const completed = await Promise.all([
      repo.complete(c.scope, fixture.lessonId, fixture.publication),
      repo.complete(next, fixture.lessonId, fixture.publication),
    ])
    expect(completed.filter((item) => item.firstCompletion)).toHaveLength(1)
    await repo.savePosition(next, fixture.lessonId, 18, fixture.publication)
    expect(await repo.read(next, fixture.lessonId)).toEqual({
      completedAt: clock(),
      positionSeconds: 18,
    })
    expect(
      await current()
        .db.select()
        .from(lessonCompletions)
        .where(eq(lessonCompletions.lessonId, fixture.lessonId)),
    ).toMatchObject([{ userId: c.profileId, courseId: fixture.courseId, completedAt: clock() }])
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toMatchObject([{ subjectKind: 'learner_profile', creatorAccountSnapshotId: c.creator }])
    expect(
      await rejected(() =>
        repo.read({ kind: 'adult_account', accountId: c.creator }, fixture.lessonId),
      ),
    ).toBeInstanceOf(ForbiddenError)
  })

  test('estado da aula não mistura adulto e criança com mesmo UUID após mudar público do catálogo', async () => {
    const c = child(true),
      childLesson = await sectionFixture(),
      adultLesson = await sectionFixture('adult'),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      },
      repo = new DrizzleLearningLessonStateRepository(current().db, clock)
    await repo.savePosition(c.scope, childLesson.lessonId, 12, childLesson.publication)
    await repo.complete(c.scope, childLesson.lessonId, childLesson.publication)
    await repo.savePosition(adult, adultLesson.lessonId, 45, adultLesson.publication)
    expect(await repo.read(adult, adultLesson.lessonId)).toEqual({
      completedAt: null,
      positionSeconds: 45,
    })
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, childLesson.courseId))
    expect(await rejected(() => repo.read(adult, childLesson.lessonId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      await rejected(() => repo.complete(adult, childLesson.lessonId, childLesson.publication)),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        repo.savePosition(adult, childLesson.lessonId, 99, childLesson.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })

  test.each([
    'completion',
    'position',
  ] as const)('fato antigo de %s sem classificação não é adotado pela nova porta', async (kind) => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningLessonStateRepository(current().db, clock)
    const coordinates = {
      id: randomUUID(),
      userId: c.profileId,
      lessonId: fixture.lessonId,
      courseId: fixture.courseId,
    }
    if (kind === 'completion')
      await current()
        .db.insert(lessonCompletions)
        .values({ ...coordinates, subjectKind: 'learner_profile', completedAt: clock() })
    else
      await current()
        .db.insert(lessonProgress)
        .values({
          ...coordinates,
          subjectKind: 'learner_profile',
          positionSeconds: 17,
          updatedAt: clock(),
        })
    expect(await rejected(() => repo.read(c.scope, fixture.lessonId))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await rejected(() => repo.complete(c.scope, fixture.lessonId, fixture.publication)),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    expect(
      await rejected(() => repo.savePosition(c.scope, fixture.lessonId, 77, fixture.publication)),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test('encerramento infantil recusa leitura, conclusão e posição sem encerrar adulto de UUID igual', async () => {
    const c = child(true),
      fixture = await sectionFixture(),
      adultLesson = await sectionFixture('adult'),
      repo = new DrizzleLearningLessonStateRepository(current().db, clock)
    await repo.savePosition(c.scope, fixture.lessonId, 17, fixture.publication)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => repo.read(c.scope, fixture.lessonId))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(
      await rejected(() => repo.complete(c.scope, fixture.lessonId, fixture.publication)),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      await rejected(() => repo.savePosition(c.scope, fixture.lessonId, 50, fixture.publication)),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      await repo.complete(
        { kind: 'adult_account', accountId: c.profileId },
        adultLesson.lessonId,
        adultLesson.publication,
      ),
    ).toMatchObject({ firstCompletion: true })
    expect(
      await current()
        .db.select()
        .from(lessonCompletions)
        .where(eq(lessonCompletions.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test('posição inválida não grava nem classifica o sujeito', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningLessonStateRepository(current().db, clock)
    for (const value of [-1, 1.5, Number.NaN, Infinity, 2_147_483_648]) {
      const failure = await rejected(() =>
        repo.savePosition(c.scope, fixture.lessonId, value, fixture.publication),
      )
      expect(failure).toBeInstanceOf(Error)
      expect(failure).toHaveProperty('code', 'VALIDATION_ERROR')
    }
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  test.each([
    'completion',
    'position',
  ] as const)('prazo vence no INSERT de %s e desfaz fato, namespace e materialização', async (kind) => {
    const c = child(),
      fixture = await sectionFixture(),
      table = kind === 'completion' ? 'lesson_completions' : 'lesson_progress',
      lock = 'storage-test:lesson-state',
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleLearningLessonStateRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_lesson_state() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended(TG_ARGV[0],0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_lesson_state before insert on ${sql.identifier('members')}.${sql.identifier(table)} for each row execute function members.test_block_lesson_state('storage-test:lesson-state')`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() =>
      kind === 'completion'
        ? repo.complete(c.scope, fixture.lessonId, fixture.publication)
        : repo.savePosition(c.scope, fixture.lessonId, 66, fixture.publication),
    )
    try {
      await waitForDatabaseWait()
      time = base + 2001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_lesson_state on ${sql.identifier('members')}.${sql.identifier(table)}`,
      )
      await current().db.execute(sql`drop function members.test_block_lesson_state()`)
    }
    expect(
      await current()
        .db.select()
        .from(lessonCompletions)
        .where(eq(lessonCompletions.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonProgress)
        .where(eq(lessonProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  async function quizFixture(audience: 'kids' | 'adult' = 'kids') {
    const fixture = await sectionFixture(audience),
      blockId = randomUUID(),
      revision = 'd'.repeat(32)
    const definition = {
      kind: 'quiz' as const,
      passingScore: 100,
      questions: [
        {
          id: 'q',
          prompt: 'Qual?',
          choices: [
            { id: 'yes', label: 'Sim' },
            { id: 'no', label: 'Não' },
          ],
          correctChoiceIds: ['yes'],
          explanation: 'Sim.',
        },
      ],
    }
    await current().db.insert(lessonBlocks).values({
      id: blockId,
      lessonId: fixture.lessonId,
      kind: 'quiz',
      sortOrder: 0,
      content: definition,
      contentRevision: revision,
    })
    function command(passed = false): SaveLearningQuizAttempt {
      const answers = { q: [passed ? 'yes' : 'no'] },
        grade = gradeQuizAttempt(definition, answers)
      return {
        id: randomUUID(),
        lessonId: fixture.lessonId,
        blockId,
        revision,
        score: grade.score,
        passed: grade.passed,
        answers,
        cooldownMs: QUIZ_RETRY_COOLDOWN_MS,
      }
    }
    return {
      ...fixture,
      blockId,
      revision,
      command,
      publication: {
        ...fixture.publication,
        blocks: [{ id: blockId, revision, kind: 'quiz', sortOrder: 0 }],
      },
    }
  }

  async function nativeQuizFixture(formative = false, prediction = false) {
    const fixture = await quizFixture()
    await current()
      .db.update(lessonStructures)
      .set({
        sections: [
          {
            ...defaultLessonSection(fixture.sectionId, 'Quiz', [fixture.blockId]),
            ...(formative
              ? { completion: { version: 1 as const, blockIds: [fixture.blockId] } }
              : {}),
          },
        ],
      })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    if (prediction) {
      const [block] = await current()
        .db.select()
        .from(lessonBlocks)
        .where(eq(lessonBlocks.id, fixture.blockId))
      if (block?.content.kind !== 'quiz') throw new Error('Quiz sintético ausente.')
      await current()
        .db.update(lessonBlocks)
        .set({
          content: {
            ...block.content,
            questions: block.content.questions.map((question) => ({
              ...question,
              predictionScene: 'garden-touch',
            })),
          },
        })
        .where(eq(lessonBlocks.id, fixture.blockId))
    }
    const lesson = await new DrizzleCourseRepository(current().db).findLessonWithContent(
      fixture.lessonId,
    )
    if (!lesson) throw new Error('Aula sintética ausente.')
    const service = new LearnerQuizService({
      attempts: new DrizzleLearningQuizAttemptRepository(current().db, clock),
      sections: nativeSections(),
      clock,
    })
    const command = (passed = false) => ({
      id: randomUUID(),
      revision: fixture.revision,
      answers: { q: [passed ? 'yes' : 'no'] },
    })
    return { ...fixture, lesson, service, command }
  }

  test('quiz nativo corrige no servidor, repete reprovação aceita e recusa novo pedido em cooldown', async () => {
    const c = child(),
      fixture = await nativeQuizFixture(),
      command = fixture.command()
    const first = await fixture.service.check(
      c.scope,
      fixture.lesson,
      fixture.blockId.toUpperCase(),
      command,
    )
    expect(first.passed).toBe(false)
    expect(first.score).toBe(0)
    expect(first.attemptsCount).toBe(1)
    expect(first.retryAvailableAt).toBe(new Date(base + QUIZ_RETRY_COOLDOWN_MS).toISOString())
    const replay = await fixture.service.check(
      withAnotherAuthorizer(c.scope),
      fixture.lesson,
      fixture.blockId,
      { ...command, id: command.id.toUpperCase() },
    )
    expect(replay.state).toBe('replayed')
    expect(replay.attemptsCount).toBe(1)
    expect(
      await rejected(() =>
        fixture.service.check(c.scope, fixture.lesson, fixture.blockId, fixture.command(true)),
      ),
    ).toBeInstanceOf(QuizCooldownError)
    expect(
      await current()
        .db.select()
        .from(quizAttempts)
        .where(eq(quizAttempts.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
    const [evidence] = await current()
      .db.select()
      .from(lessonEvidence)
      .where(eq(lessonEvidence.lessonId, fixture.lessonId))
    expect(evidence?.accountId).toBe(c.creator)
  })

  test('quiz nativo como critério permite corrigir sem cooldown e conclui a seção somente após aprovação', async () => {
    const c = child(),
      fixture = await nativeQuizFixture(true)
    const failed = await fixture.service.check(
      c.scope,
      fixture.lesson,
      fixture.blockId,
      fixture.command(),
    )
    if (failed.state === 'observation') throw new Error('Uma tentativa completa virou observação.')
    expect(failed.retryAvailableAt).toBeNull()
    expect(failed.sectionProgress?.sections[0]?.status).not.toBe('completed')
    const passed = await fixture.service.check(
      withAnotherAuthorizer(c.scope),
      fixture.lesson,
      fixture.blockId,
      fixture.command(true),
    )
    if (passed.state === 'observation') throw new Error('Uma tentativa completa virou observação.')
    expect(passed.passed).toBe(true)
    expect(passed.attemptsCount).toBe(2)
    expect(passed.sectionProgress?.sections[0]?.status).toBe('completed')
  })

  test('previsão nativa de uma questão devolve correção sem criar tentativa, evidência ou conclusão', async () => {
    const c = child(),
      fixture = await nativeQuizFixture(false, true)
    const result = await fixture.service.check(c.scope, fixture.lesson, fixture.blockId, {
      ...fixture.command(true),
      questionId: 'q',
    })
    expect(result.state).toBe('observation')
    expect(result.passed).toBe(false)
    expect(result.attemptsCount).toBe(0)
    expect(result.questions[0]?.correct).toBe(true)
    expect(
      await current()
        .db.select()
        .from(quizAttempts)
        .where(eq(quizAttempts.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test('quiz nativo não devolve gabarito quando curso vira rascunho enquanto o efeito espera quota', async () => {
    const c = child(),
      fixture = await nativeQuizFixture(),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${c.profileId}`},0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = fixture.service
      .check(c.scope, fixture.lesson, fixture.blockId, fixture.command(true))
      .then(
        () => null,
        (cause) => cause,
      )
    try {
      await waitForDatabaseWait()
      await current()
        .db.update(courses)
        .set({ status: 'draft' })
        .where(eq(courses.id, fixture.courseId))
      release.resolve()
      expect(await pending).toBeInstanceOf(CourseNotFoundError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect(
      await current()
        .db.select()
        .from(quizAttempts)
        .where(eq(quizAttempts.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test('quiz conserva origem, replay e cooldown entre autorizadores e não expõe outra aula no resumo', async () => {
    const c = child(),
      fixture = await quizFixture(),
      other = await quizFixture(),
      repo = new DrizzleLearningQuizAttemptRepository(current().db, clock),
      command = fixture.command(),
      next = withAnotherAuthorizer(c.scope)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    expect(await repo.summarize(c.scope, fixture.lessonId)).toEqual(new Map())
    expect((await repo.save(c.scope, command, fixture.publication)).state).toBe('recorded')
    expect((await repo.save(next, command, fixture.publication)).state).toBe('replayed')
    expect((await repo.save(next, fixture.command(true), fixture.publication)).state).toBe(
      'cooldown',
    )
    expect((await repo.summarize(next, fixture.lessonId)).get(fixture.blockId)).toMatchObject({
      attemptsCount: 1,
      everPassed: false,
      lastScore: 0,
    })
    const formative = { ...fixture.command(true), cooldownMs: 0 }
    expect((await repo.save(next, formative, fixture.publication)).state).toBe('recorded')
    expect(
      (await repo.save(next, fixture.command(false), fixture.publication)).summary,
    ).toMatchObject({
      attemptsCount: 3,
      everPassed: true,
    })
    expect(await repo.summarize(next, other.lessonId)).toEqual(new Map())
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toMatchObject([
      {
        userId: c.profileId,
        accountId: c.creator,
        lessonId: fixture.lessonId,
        revision: fixture.revision,
      },
    ])
  })

  test('dois submits simultâneos não vencem o cooldown do quiz', async () => {
    const c = child(),
      fixture = await quizFixture(),
      repo = new DrizzleLearningQuizAttemptRepository(current().db, clock)
    const receipts = await Promise.all([
      repo.save(c.scope, fixture.command(), fixture.publication),
      repo.save(withAnotherAuthorizer(c.scope), fixture.command(), fixture.publication),
    ])
    expect(receipts.map((x) => x.state).sort()).toEqual(['cooldown', 'recorded'])
    expect(receipts.every((x) => x.summary.attemptsCount === 1)).toBe(true)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
  })

  test('nonce de quiz não aceita respostas, sujeito ou aula diferentes', async () => {
    const c = child(),
      fixture = await quizFixture(),
      other = await quizFixture(),
      repo = new DrizzleLearningQuizAttemptRepository(current().db, clock),
      command = fixture.command()
    await repo.save(c.scope, command, fixture.publication)
    expect(
      await rejected(() =>
        repo.save(
          c.scope,
          { ...command, ...fixture.command(true), id: command.id },
          fixture.publication,
        ),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() => repo.save(child().scope, command, fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        repo.save(c.scope, { ...other.command(), id: command.id }, other.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await current().db.select().from(quizAttempts).where(eq(quizAttempts.id, command.id)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.lessonId, other.lessonId)),
    ).toHaveLength(0)
  })

  test('quiz exige bloco da aula, tipo e revisão atuais antes de confirmar tentativa', async () => {
    const c = child(),
      fixture = await quizFixture(),
      other = await quizFixture(),
      repo = new DrizzleLearningQuizAttemptRepository(current().db, clock)
    expect(
      await rejected(() =>
        repo.save(c.scope, { ...fixture.command(), blockId: other.blockId }, fixture.publication),
      ),
    ).toBeInstanceOf(QuizBlockNotFoundError)
    expect(
      await rejected(() =>
        repo.save(c.scope, { ...fixture.command(), revision: 'e'.repeat(32) }, fixture.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
    await current()
      .db.update(lessonBlocks)
      .set({ archivedAt: clock() })
      .where(eq(lessonBlocks.id, fixture.blockId))
    expect(
      await rejected(() => repo.save(c.scope, fixture.command(), fixture.publication)),
    ).toBeInstanceOf(QuizBlockNotFoundError)
    expect(
      await current()
        .db.select()
        .from(quizAttempts)
        .where(eq(quizAttempts.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  test('histórico de quiz sem binding exige classificação; encerramento infantil recusa novos efeitos', async () => {
    const c = child(),
      fixture = await quizFixture(),
      repo = new DrizzleLearningQuizAttemptRepository(current().db, clock)
    const command = fixture.command()
    await current()
      .db.insert(quizAttempts)
      .values({
        id: command.id,
        subjectKind: 'learner_profile' as const,
        userId: c.profileId,
        lessonId: fixture.lessonId,
        courseId: fixture.courseId,
        blockId: fixture.blockId,
        answers: command.answers,
        score: command.score,
        passed: command.passed,
        createdAt: clock(),
      })
    expect(await rejected(() => repo.summarize(c.scope, fixture.lessonId))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(await rejected(() => repo.save(c.scope, command, fixture.publication))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    const active = child(),
      nextLesson = await quizFixture()
    await repo.save(active.scope, nextLesson.command(), nextLesson.publication)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, active.profileId))
    expect(await rejected(() => repo.summarize(active.scope, nextLesson.lessonId))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(
      await rejected(() => repo.save(active.scope, nextLesson.command(), nextLesson.publication)),
    ).toBeInstanceOf(LearnerProfileConflictError)
  })

  test('colisão de recibo da evidência não confirma tentativa legada sem sua evidência', async () => {
    const fixture = await quizFixture(),
      userId = randomUUID(),
      accountId = randomUUID(),
      command = fixture.command(),
      repo = new DrizzleQuizAttemptRepository(current().db)
    await current()
      .db.insert(lessonEvidence)
      .values({
        id: command.id,
        subjectKind: 'learner_profile' as const,
        userId: randomUUID(),
        accountId: randomUUID(),
        lessonId: fixture.lessonId,
        blockId: null,
        kind: 'platform_action',
        revision: fixture.revision,
        payload: {},
        createdAt: clock(),
      })
    expect(
      await rejected(() =>
        repo.save(
          {
            id: command.id,
            userId,
            subjectKind: 'learner_profile',
            accountId,
            lessonId: fixture.lessonId,
            courseId: fixture.courseId,
            blockId: fixture.blockId,
            score: command.score,
            passed: command.passed,
            answers: command.answers,
            createdAt: clock(),
          },
          { cooldownMs: QUIZ_RETRY_COOLDOWN_MS, revision: fixture.revision },
        ),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await current().db.select().from(quizAttempts).where(eq(quizAttempts.id, command.id)),
    ).toHaveLength(0)
  })

  test('extração SQL do quiz preserva histórico, cooldown e resumo do contrato legado', async () => {
    const fixture = await quizFixture(),
      userId = randomUUID(),
      accountId = randomUUID(),
      repo = new DrizzleQuizAttemptRepository(current().db)
    const record = (passed: boolean) => {
      const command = fixture.command(passed)
      return {
        id: command.id,
        userId,
        subjectKind: 'learner_profile' as const,
        accountId,
        lessonId: fixture.lessonId,
        courseId: fixture.courseId,
        blockId: fixture.blockId,
        answers: command.answers,
        score: command.score,
        passed: command.passed,
        createdAt: clock(),
      }
    }
    const guard = { cooldownMs: QUIZ_RETRY_COOLDOWN_MS, revision: fixture.revision }
    expect(await repo.save(record(false), guard)).toBe(true)
    expect(await repo.save(record(true), guard)).toBe(false)
    expect(
      (await repo.summarizeByBlockIds(userId, [fixture.blockId])).get(fixture.blockId),
    ).toMatchObject({ attemptsCount: 1, everPassed: false })
    expect(await repo.save(record(true), { ...guard, cooldownMs: 0 })).toBe(true)
    expect(
      (await repo.summarizeByBlockIds(userId, [fixture.blockId])).get(fixture.blockId),
    ).toMatchObject({ attemptsCount: 2, everPassed: true })
    expect(await repo.summarizeByBlockIds(userId, [])).toEqual(new Map())
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(2)
  })

  test('quiz adulto não adota histórico infantil de UUID igual quando o catálogo muda de público', async () => {
    const c = child(true),
      fixture = await quizFixture(),
      adultFixture = await quizFixture('adult'),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      },
      repo = new DrizzleLearningQuizAttemptRepository(current().db, clock)
    await repo.save(c.scope, fixture.command(), fixture.publication)
    await repo.save(adult, adultFixture.command(true), adultFixture.publication)
    expect(
      (await repo.summarize(adult, adultFixture.lessonId)).get(adultFixture.blockId),
    ).toMatchObject({ attemptsCount: 1, everPassed: true })
    expect((await repo.summarize(c.scope, fixture.lessonId)).get(fixture.blockId)).toMatchObject({
      attemptsCount: 1,
      everPassed: false,
    })
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, fixture.courseId))
    expect(await rejected(() => repo.summarize(adult, fixture.lessonId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      await rejected(() => repo.save(adult, fixture.command(true), fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
  })

  test('janela vencida ao inserir evidência de quiz desfaz tentativa, binding e materialização', async () => {
    const c = child(),
      fixture = await quizFixture(),
      command = fixture.command(),
      lock = 'storage-test:quiz-evidence',
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleLearningQuizAttemptRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_quiz_evidence() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:quiz-evidence',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_quiz_evidence before insert on members.lesson_evidence for each row execute function members.test_block_quiz_evidence()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => repo.save(c.scope, command, fixture.publication))
    try {
      await waitForDatabaseWait()
      time = base + 2001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_quiz_evidence on members.lesson_evidence`,
      )
      await current().db.execute(sql`drop function members.test_block_quiz_evidence()`)
    }
    expect(
      await current().db.select().from(quizAttempts).where(eq(quizAttempts.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  async function studioBindingFixture(now: () => Date = clock) {
    const fixture = await sectionFixture(),
      blockId = randomUUID(),
      revision = '7'.repeat(32),
      configuration = { kind: 'studio' as const, initialProject: null }
    await current().db.insert(lessonBlocks).values({
      id: blockId,
      lessonId: fixture.lessonId,
      kind: 'studio',
      content: configuration,
      contentRevision: revision,
      sortOrder: 0,
    })
    await current()
      .db.update(lessonStructures)
      .set({
        sections: [defaultLessonSection(fixture.sectionId, 'Projeto', [blockId])],
      })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    const repo = new DrizzleLearningStudioBindingRepository(current().db, now),
      service = new LearnerStudioBindingService(repo, nativeSections(now)),
      publication = {
        ...fixture.publication,
        blocks: [{ id: blockId, revision, kind: 'studio', sortOrder: 0 }],
      },
      block = { lessonId: fixture.lessonId, blockId },
      baseline = studioLessonBaseline({ ...block, courseId: fixture.courseId, configuration })
    return {
      ...fixture,
      blockId,
      revision,
      publication,
      block,
      baseline,
      repo,
      service,
      lesson: await serverLesson(fixture.lessonId),
      confirmation: { baselineId: baseline.id, environment: baseline.configuration.initialProject },
    }
  }

  test('preparação nativa do Estúdio não vincula projeto nem materializa identidade no GET', async () => {
    const c = child(),
      fixture = await studioBindingFixture()
    expect(await fixture.service.open(c.scope, fixture.lesson, fixture.blockId)).toEqual({
      ...fixture.baseline,
      bound: false,
      readOnly: false,
    })
    for (const table of [studioLessonBaselines, studioLessonBindings])
      expect(await current().db.select().from(table)).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test('Estúdio nativo recusa ambiente incompatível e confirma uma só vez com origem histórica após troca de autorizador', async () => {
    const c = child(),
      fixture = await studioBindingFixture()
    expect(
      await rejected(() =>
        fixture.service.open(c.scope, fixture.lesson, fixture.blockId, {
          ...fixture.confirmation,
          environment: { formatVersion: 3, programmingLanguage: 'python' },
        }),
      ),
    ).toBeInstanceOf(LiveConflictError)
    expect(
      await current()
        .db.select()
        .from(studioLessonBindings)
        .where(eq(studioLessonBindings.userId, c.profileId)),
    ).toHaveLength(0)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const results = await Promise.all([
      fixture.service.open(c.scope, fixture.lesson, fixture.blockId, fixture.confirmation),
      fixture.service.open(
        withAnotherAuthorizer(c.scope, 2),
        fixture.lesson,
        fixture.blockId,
        fixture.confirmation,
      ),
    ])
    expect(results[0]).toEqual({ ...fixture.baseline, bound: true, readOnly: false })
    expect(results[1]).toEqual(results[0])
    const bindings = await current()
      .db.select()
      .from(studioLessonBindings)
      .where(eq(studioLessonBindings.userId, c.profileId))
    expect(bindings).toHaveLength(1)
    expect(bindings[0]?.accountId).toBe(c.creator)
    expect(
      await fixture.repo.prepare(
        withAnotherAuthorizer(c.scope),
        fixture.block,
        fixture.publication,
      ),
    ).toEqual({ ...fixture.baseline, bound: true })
  })

  test('configuração nativa já vinculada permanece imutável após republicação da aula', async () => {
    const c = child(),
      fixture = await studioBindingFixture()
    await fixture.repo.confirm(c.scope, fixture.block, fixture.confirmation, fixture.publication)
    await current()
      .db.update(lessonBlocks)
      .set({
        content: { kind: 'studio', initialProject: null, pythonLevel: 2 },
        contentRevision: '8'.repeat(32),
      })
      .where(eq(lessonBlocks.id, fixture.blockId))
    expect(
      await fixture.service.open(
        withAnotherAuthorizer(c.scope),
        await serverLesson(fixture.lessonId),
        fixture.blockId,
        fixture.confirmation,
      ),
    ).toEqual({ ...fixture.baseline, bound: true, readOnly: false })
    expect(
      await current()
        .db.select()
        .from(studioLessonBaselines)
        .where(eq(studioLessonBaselines.blockId, fixture.blockId)),
    ).toHaveLength(1)
  })

  test('Estúdio nativo não confirma uma configuração preparada antes da republicação', async () => {
    const c = child(),
      fixture = await studioBindingFixture()
    await fixture.repo.prepare(c.scope, fixture.block, fixture.publication)
    await current()
      .db.update(lessonBlocks)
      .set({
        content: { kind: 'studio', initialProject: null, pythonLevel: 2 },
        contentRevision: '8'.repeat(32),
      })
      .where(eq(lessonBlocks.id, fixture.blockId))
    expect(
      await rejected(() =>
        fixture.repo.confirm(c.scope, fixture.block, fixture.confirmation, fixture.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(async () =>
        fixture.service.open(
          c.scope,
          await serverLesson(fixture.lessonId),
          fixture.blockId,
          fixture.confirmation,
        ),
      ),
    ).toBeInstanceOf(LiveConflictError)
    expect(
      await current()
        .db.select()
        .from(studioLessonBindings)
        .where(eq(studioLessonBindings.userId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  test('vínculo nativo não adota configuração histórica não classificada nem oculta origem divergente', async () => {
    const c = child(),
      fixture = await studioBindingFixture()
    await current().db.insert(studioLessonBaselines).values(fixture.baseline)
    await current()
      .db.insert(studioLessonBindings)
      .values({
        subjectKind: 'learner_profile' as const,
        userId: c.profileId,
        accountId: c.creator,
        blockId: fixture.blockId,
        baselineId: fixture.baseline.id,
      })
    expect(
      await rejected(() => fixture.repo.prepare(c.scope, fixture.block, fixture.publication)),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    await current().db.insert(learningLessonSubjects).values({
      subjectId: c.profileId,
      lessonId: fixture.lessonId,
      subjectKind: 'learner_profile',
      creatorAccountSnapshotId: c.creator,
      createdAt: clock(),
    })
    await current()
      .db.update(studioLessonBindings)
      .set({ accountId: randomUUID() })
      .where(eq(studioLessonBindings.userId, c.profileId))
    expect(
      await rejected(() => fixture.repo.prepare(c.scope, fixture.block, fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        new DrizzleLearningCourseProgressReader(current().db, clock).read(
          c.scope,
          fixture.courseId,
        ),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })

  test('Estúdio nativo detecta configuração preservada adulterada e curso movido sem recriar vínculo', async () => {
    const c = child(),
      fixture = await studioBindingFixture(),
      another = await sectionFixture()
    await fixture.repo.confirm(c.scope, fixture.block, fixture.confirmation, fixture.publication)
    await current()
      .db.update(studioLessonBaselines)
      .set({
        configuration: { ...fixture.baseline.configuration, pythonLevel: 2 },
      })
      .where(eq(studioLessonBaselines.id, fixture.baseline.id))
    expect(
      await rejected(() => fixture.repo.prepare(c.scope, fixture.block, fixture.publication)),
    ).toBeInstanceOf(LiveConflictError)
    await current()
      .db.update(studioLessonBaselines)
      .set({ configuration: fixture.baseline.configuration })
      .where(eq(studioLessonBaselines.id, fixture.baseline.id))
    const [module] = await current()
      .db.select()
      .from(modules)
      .where(eq(modules.courseId, another.courseId))
    if (!module) throw new Error('Módulo sintético ausente.')
    await current()
      .db.update(lessons)
      .set({ courseId: another.courseId, moduleId: module.id, sortOrder: 1 })
      .where(eq(lessons.id, fixture.lessonId))
    expect(
      await rejected(async () =>
        fixture.service.open(c.scope, await serverLesson(fixture.lessonId), fixture.blockId),
      ),
    ).toBeInstanceOf(LiveConflictError)
    expect(
      await current()
        .db.select()
        .from(studioLessonBindings)
        .where(eq(studioLessonBindings.userId, c.profileId)),
    ).toHaveLength(1)
  })

  test('Estúdio nativo recusa modalidade ao vivo sem criar identidade ou vínculo', async () => {
    const c = child(),
      fixture = await studioBindingFixture()
    await current()
      .db.update(courses)
      .set({ modality: 'live' })
      .where(eq(courses.id, fixture.courseId))
    expect(
      await rejected(async () =>
        fixture.service.open(
          c.scope,
          await serverLesson(fixture.lessonId),
          fixture.blockId,
          fixture.confirmation,
        ),
      ),
    ).toBeInstanceOf(LiveConflictError)
    expect(
      await current()
        .db.select()
        .from(studioLessonBindings)
        .where(eq(studioLessonBindings.userId, c.profileId)),
    ).toHaveLength(0)
  })

  test('vínculo nativo do Estúdio desfaz baseline e identidade se a janela vence durante o INSERT', async () => {
    let time = base
    const c = child(),
      fixture = await studioBindingFixture(() => new Date(time)),
      lock = 'storage-test:studio-binding-expiry',
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>(),
      context = {
        ...c.scope,
        scope: { ...c.scope.scope, validUntil: new Date(base + 1000).toISOString() },
      }
    await current().db.execute(
      sql`create function members.test_block_studio_binding() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:studio-binding-expiry',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_studio_binding before insert on members.studio_lesson_bindings for each row execute function members.test_block_studio_binding()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() =>
      fixture.service.open(context, fixture.lesson, fixture.blockId, fixture.confirmation),
    )
    try {
      await waitForDatabaseWait()
      time = base + 1001
      context.scope.validUntil = new Date(base + 2000).toISOString()
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_studio_binding on members.studio_lesson_bindings`,
      )
      await current().db.execute(sql`drop function members.test_block_studio_binding()`)
    }
    expect(
      await current()
        .db.select()
        .from(studioLessonBaselines)
        .where(eq(studioLessonBaselines.id, fixture.baseline.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(studioLessonBindings)
        .where(eq(studioLessonBindings.userId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  async function submissionFixture(
    kind: SubmissionBlockKind = 'studio',
    audience: 'kids' | 'adult' = 'kids',
  ) {
    const fixture = await sectionFixture(audience),
      blockId = randomUUID(),
      revision = '9'.repeat(32)
    const content: LessonBlockContent =
      kind === 'studio'
        ? { kind, initialProject: null, gallery: { minItems: 1, maxItems: 1 } }
        : kind === 'pinta'
          ? { kind, initialAsset: null, gallery: { minItems: 1, maxItems: 2 } }
          : kind === 'pensa'
            ? { kind, initialBoard: null }
            : { kind, start: { kind: 'empty' }, modelName: 'meu-modelo' }
    await current().db.insert(lessonBlocks).values({
      id: blockId,
      lessonId: fixture.lessonId,
      kind,
      content,
      contentRevision: revision,
    })
    function command(version = 1): SaveLearningSubmission {
      return {
        id: randomUUID(),
        lessonId: fixture.lessonId,
        blockId,
        revision,
        project: { version, authorWork: true },
        message: 'Meu projeto',
        messageSpoken: false,
        contentFingerprint: `synthetic-${version}`,
      }
    }
    return {
      ...fixture,
      blockId,
      revision,
      command,
      publication: {
        ...fixture.publication,
        blocks: [{ id: blockId, revision, kind, sortOrder: 0 }],
      },
    }
  }

  test('Pensa: SQL confirma quadro, recado e evidência atomicamente, repete ACK e isola o sujeito', async () => {
    const [source] = await current().db.select().from(conversationSourceControls)
    if (source?.mode !== 'canonical')
      await activateEmptyConversationSourceFixture(current().db, clock)
    const c = child(),
      fixture = await submissionFixture('pensa'),
      project = { ...emptyPensaBoard(), title: 'Ideias preservadas' },
      command = {
        ...fixture.command(),
        kind: 'pensa' as const,
        project,
        contentFingerprint: await pensaContentFingerprint(project),
      },
      repo = new DrizzleLearningSubmissionDeliveryRepository(current().db, clock)
    const first = await repo.deliver(c.scope, command, fixture.publication)
    expect(first.state).toBe('recorded')
    expect(
      await current()
        .db.select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.blockId, fixture.blockId)),
    ).toMatchObject([
      { userId: c.profileId, project, contentFingerprint: command.contentFingerprint },
    ])
    expect(await repo.deliver(c.scope, command, fixture.publication)).toMatchObject({
      state: 'replayed',
      submittedAt: first.submittedAt,
    })
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.authorId, c.profileId)),
    ).toMatchObject([{ body: command.message }])
    expect(await rejected(() => repo.findReceipt(child().scope, command))).toBeInstanceOf(
      LearningConflictError,
    )
  })

  test('entrega composta confirma recado e evidência juntos e conserva ACK histórico após outra publicação', async () => {
    const [source] = await current().db.select().from(conversationSourceControls)
    if (source?.mode !== 'canonical')
      await activateEmptyConversationSourceFixture(current().db, clock)
    const c = child(),
      fixture = await submissionFixture(),
      command = { ...fixture.command(), kind: 'studio' as const },
      repo = new DrizzleLearningSubmissionDeliveryRepository(current().db, clock)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const first = await repo.deliver(c.scope, command, fixture.publication)
    expect(first.state).toBe('recorded')
    expect(
      await current()
        .db.select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.blockId, fixture.blockId)),
    ).toMatchObject([{ userId: c.profileId, accountId: c.creator }])
    expect(
      await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.subjectId, c.profileId)),
    ).toMatchObject([{ subjectKind: 'learner_profile', creatorAccountSnapshotId: c.creator }])
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.authorId, c.profileId)),
    ).toMatchObject([{ body: command.message, authorId: c.profileId }])
    await current()
      .db.update(lessonBlocks)
      .set({ contentRevision: 'a'.repeat(32) })
      .where(eq(lessonBlocks.id, fixture.blockId))
    const ack = await repo.findReceipt(withAnotherAuthorizer(c.scope), command)
    expect(ack?.submittedAt).toEqual(first.submittedAt)
    expect(await repo.deliver(c.scope, command, fixture.publication)).toMatchObject({
      state: 'replayed',
      submittedAt: first.submittedAt,
    })
    expect(
      await rejected(() => repo.findReceipt(c.scope, { ...command, message: 'Outro corpo' })),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.authorId, c.profileId)),
    ).toHaveLength(1)
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(1)
  })

  test('prazo no INSERT do recado desfaz entrega, backup, evidência e conversa na mesma transação', async () => {
    const [source] = await current().db.select().from(conversationSourceControls)
    if (source?.mode !== 'canonical')
      await activateEmptyConversationSourceFixture(current().db, clock)
    const c = child(),
      fixture = await submissionFixture(),
      command = { ...fixture.command(), kind: 'studio' as const },
      lock = 'storage-test:submission-note',
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleLearningSubmissionDeliveryRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_submission_note() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:submission-note',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_submission_note before insert on members.learning_conversation_messages for each row execute function members.test_block_submission_note()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => repo.deliver(c.scope, command, fixture.publication))
    try {
      await waitForDatabaseWait()
      time = base + 2001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_submission_note on members.learning_conversation_messages`,
      )
      await current().db.execute(sql`drop function members.test_block_submission_note()`)
    }
    expect(
      await current()
        .db.select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.blockId, fixture.blockId)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.subjectId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.authorId, c.profileId)),
    ).toHaveLength(0)
  })

  test('falha SQL com recado privado é sanitizada depois do rollback da entrega e da conversa', async () => {
    const [source] = await current().db.select().from(conversationSourceControls)
    if (source?.mode !== 'canonical')
      await activateEmptyConversationSourceFixture(current().db, clock)
    const c = child(),
      fixture = await submissionFixture(),
      secret = 'Recado privado da prova que não deve aparecer no diagnóstico.',
      command = { ...fixture.command(), kind: 'studio' as const, message: secret },
      repo = new DrizzleLearningSubmissionDeliveryRepository(current().db, clock)
    await current().db.execute(
      sql`create function members.test_private_note_failure() returns trigger language plpgsql as $$ begin raise exception 'Falha privada: %',NEW.body; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_private_note_failure after insert on members.learning_conversation_messages for each row execute function members.test_private_note_failure()`,
    )
    try {
      for (const operation of [
        () => repo.deliver(c.scope, command, fixture.publication),
        () =>
          conversations().post(c.scope, conversationScope, conversationPost(secret), {
            courseId: null,
            lessonId: null,
            title: null,
          }),
      ]) {
        const error = await rejected(operation)
        expect(error).toHaveProperty('code', 'LEARNING_STORAGE_UNAVAILABLE')
        expect(error).not.toHaveProperty('cause')
        expect(error).not.toHaveProperty('query')
        expect(error).not.toHaveProperty('params')
        expect(
          error instanceof Error ? `${error.message}\n${error.stack}` : String(error),
        ).not.toContain(secret)
      }
    } finally {
      await current().db.execute(
        sql`drop trigger test_private_note_failure on members.learning_conversation_messages`,
      )
      await current().db.execute(sql`drop function members.test_private_note_failure()`)
    }
    expect(
      await current()
        .db.select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.blockId, fixture.blockId)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test.each([
    'course',
    'lesson',
    'structure',
    'modality',
    'move',
    'other-block',
  ] as const)('nova entrega não usa publicação antiga após mudança de %s enquanto aguarda escrita', async (change) => {
    const c = child(),
      fixture = await submissionFixture(),
      another = await sectionFixture(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock),
      command = fixture.command(),
      otherBlockId = randomUUID(),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    await current()
      .db.insert(lessonBlocks)
      .values({
        id: otherBlockId,
        lessonId: fixture.lessonId,
        sortOrder: 1,
        kind: 'rich_text',
        content: { kind: 'rich_text', markdown: 'Publicado' },
        contentRevision: '1'.repeat(32),
      })
    const publication = {
      ...fixture.publication,
      blocks: [
        ...fixture.publication.blocks,
        { id: otherBlockId, revision: '1'.repeat(32), kind: 'rich_text', sortOrder: 1 },
      ],
    }
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${c.profileId}`},0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => repo.save(c.scope, command, publication))
    try {
      await waitForDatabaseWait()
      if (change === 'course')
        await current()
          .db.update(courses)
          .set({ status: 'draft' })
          .where(eq(courses.id, fixture.courseId))
      if (change === 'lesson')
        await current()
          .db.update(lessons)
          .set({ isPublished: false })
          .where(eq(lessons.id, fixture.lessonId))
      if (change === 'structure')
        await current()
          .db.update(lessonStructures)
          .set({ revision: randomUUID() })
          .where(eq(lessonStructures.lessonId, fixture.lessonId))
      if (change === 'modality')
        await current()
          .db.update(courses)
          .set({ modality: 'live' })
          .where(eq(courses.id, fixture.courseId))
      if (change === 'move') {
        const [module] = await current()
          .db.select()
          .from(modules)
          .where(eq(modules.courseId, another.courseId))
        if (!module) throw new Error('Módulo sintético ausente.')
        await current()
          .db.update(lessons)
          .set({ courseId: another.courseId, moduleId: module.id, sortOrder: 1 })
          .where(eq(lessons.id, fixture.lessonId))
      }
      if (change === 'other-block')
        await current()
          .db.update(lessonBlocks)
          .set({ contentRevision: '2'.repeat(32) })
          .where(eq(lessonBlocks.id, otherBlockId))
      release.resolve()
      const failure = await pending
      expect(failure).toBeInstanceOf(
        change === 'course'
          ? CourseNotFoundError
          : change === 'lesson'
            ? LessonNotFoundError
            : LearningConflictError,
      )
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect(
      await current()
        .db.select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.userId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  function galleryCommand(
    c: ReturnType<typeof child>,
    fixture: Awaited<ReturnType<typeof submissionFixture>>,
  ) {
    const id = randomUUID(),
      generation = randomUUID()
    const project: GallerySubmission = {
      kind: 'gallery-delivery',
      version: 1,
      tool: 'studio',
      requestId: id,
      copyGeneration: generation,
      items: [
        {
          itemId: 'synthetic',
          revision: 1,
          name: 'Projeto',
          kind: 'program',
          storageKey: `creations/${c.profileId}/lesson-submissions/${fixture.blockId}/${id}/${generation}/synthetic/project.gz`,
          parts: [],
        },
      ],
    }
    return { ...fixture.command(), id, project: { ...project, copyGeneration: generation } }
  }

  async function galleryFixture(
    c: ReturnType<typeof child>,
    fixture: Awaited<ReturnType<typeof submissionFixture>>,
    origin = c.creator,
    context: AccountSessionLearningStorageContext = c.scope,
  ) {
    const command = galleryCommand(c, fixture)
    await new DrizzleLearningGalleryCopyRepository(current().db, clock).reserve(
      context,
      {
        lessonId: fixture.lessonId,
        blockId: fixture.blockId,
        revision: fixture.revision,
        generation: command.project.copyGeneration,
        snapshot: command.project,
      },
      fixture.publication,
    )
    if (origin !== c.creator)
      await current()
        .db.update(galleryCopyAttempts)
        .set({ accountId: origin })
        .where(eq(galleryCopyAttempts.generation, command.project.copyGeneration))
    return command
  }

  async function failureWhileQuotaHeld(
    profileId: string,
    operation: () => Promise<unknown>,
    whileBlocked: () => Promise<void>,
  ) {
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${profileId}`},0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(operation)
    try {
      await waitForDatabaseWait()
      await whileBlocked()
      release.resolve()
      return await pending
    } finally {
      release.resolve()
      await holder
      await pending
    }
  }

  test.each([
    'course',
    'lesson',
    'structure',
    'modality',
  ] as const)('reserva nativa da galeria recusa publicação alterada em %s enquanto aguarda a quota', async (change) => {
    const c = child(),
      fixture = await submissionFixture(),
      command = galleryCommand(c, fixture),
      repo = new DrizzleLearningGalleryCopyRepository(current().db, clock),
      reservation = {
        lessonId: fixture.lessonId,
        blockId: fixture.blockId,
        revision: fixture.revision,
        generation: command.project.copyGeneration,
        snapshot: command.project,
      }
    const failure = await failureWhileQuotaHeld(
      c.profileId,
      () => repo.reserve(c.scope, reservation, fixture.publication),
      async () => {
        if (change === 'course')
          await current()
            .db.update(courses)
            .set({ status: 'draft' })
            .where(eq(courses.id, fixture.courseId))
        if (change === 'lesson')
          await current()
            .db.update(lessons)
            .set({ isPublished: false })
            .where(eq(lessons.id, fixture.lessonId))
        if (change === 'structure')
          await current()
            .db.update(lessonStructures)
            .set({ revision: randomUUID() })
            .where(eq(lessonStructures.lessonId, fixture.lessonId))
        if (change === 'modality')
          await current()
            .db.update(courses)
            .set({ modality: 'live' })
            .where(eq(courses.id, fixture.courseId))
      },
    )
    expect(failure).toBeInstanceOf(
      change === 'course'
        ? CourseNotFoundError
        : change === 'lesson'
          ? LessonNotFoundError
          : LearningConflictError,
    )
    expect(
      await current()
        .db.select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.userId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  test('reserva nativa não reabre geração que expirou durante espera sem vencer a sessão Auth', async () => {
    let time = base
    const c = child(),
      fixture = await submissionFixture(),
      command = await galleryFixture(c, fixture),
      repo = new DrizzleLearningGalleryCopyRepository(current().db, () => new Date(time)),
      reservation = {
        lessonId: fixture.lessonId,
        blockId: fixture.blockId,
        revision: fixture.revision,
        generation: command.project.copyGeneration,
        snapshot: command.project,
      }
    await current()
      .db.update(galleryCopyAttempts)
      .set({ expiresAt: new Date(base + 25) })
      .where(eq(galleryCopyAttempts.generation, command.project.copyGeneration))
    const failure = await failureWhileQuotaHeld(
      c.profileId,
      () => repo.reserve(c.scope, reservation, fixture.publication),
      async () => {
        time = base + 50
      },
    )
    expect(failure).toBeInstanceOf(LearningConflictError)
  })

  test('revalidação nativa da cópia exige publicação atual mesmo sem mudar a revisão do bloco da galeria', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      command = await galleryFixture(c, fixture),
      repo = new DrizzleLearningGalleryCopyRepository(current().db, clock),
      reservation = {
        lessonId: fixture.lessonId,
        blockId: fixture.blockId,
        revision: fixture.revision,
        generation: command.project.copyGeneration,
        snapshot: command.project,
      }
    await current()
      .db.update(lessonStructures)
      .set({ revision: randomUUID() })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    expect(
      await rejected(() => repo.assertActive(c.scope, reservation, fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
    const publication = (
      await new DrizzleLearningSectionFactsReader(current().db, clock).read(
        c.scope,
        await serverLesson(fixture.lessonId),
      )
    ).publication
    await repo.assertActive(c.scope, reservation, publication)
    await current()
      .db.update(courses)
      .set({ status: 'draft' })
      .where(eq(courses.id, fixture.courseId))
    expect(
      await rejected(() => repo.assertActive(c.scope, reservation, publication)),
    ).toBeInstanceOf(CourseNotFoundError)
    expect(
      await current()
        .db.select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.generation, command.project.copyGeneration)),
    ).toMatchObject([{ retainedAt: null, retiredAt: null }])
  })

  test('sondagem de recibo desconhecido é readonly e não classifica perfil ou namespace', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock),
      command = fixture.command()
    expect(await repo.findReceipt(c.scope, command)).toBeNull()
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(0)
  })

  test.each([
    'inline',
    'gallery',
  ] as const)('sondagem de recibo %s preserva ACK antigo após republicação e correlaciona o pedido inteiro', async (mode) => {
    const c = child(),
      fixture = await submissionFixture(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock),
      command = mode === 'gallery' ? await galleryFixture(c, fixture) : fixture.command()
    await repo.save(c.scope, command, fixture.publication)
    await current()
      .db.update(lessonBlocks)
      .set({ contentRevision: '8'.repeat(32) })
      .where(eq(lessonBlocks.id, fixture.blockId))
    expect(await repo.findReceipt(withAnotherAuthorizer(c.scope, 2), command)).toEqual({
      state: 'replayed',
      submittedAt: clock(),
    })
    for (const change of [
      { message: 'Outro recado' },
      { messageSpoken: true },
      { contentFingerprint: 'outro' },
      { project: { changed: true } },
      { revision: '8'.repeat(32) },
    ])
      expect(
        await rejected(() => repo.findReceipt(c.scope, { ...command, ...change })),
      ).toBeInstanceOf(LearningConflictError)
    expect(await rejected(() => repo.findReceipt(child().scope, command))).toBeInstanceOf(
      LearningConflictError,
    )
    const wrongLesson = await submissionFixture()
    expect(
      await rejected(() =>
        repo.findReceipt(c.scope, { ...command, lessonId: wrongLesson.lessonId }),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      (await repo.find(c.scope, fixture.lessonId, fixture.blockId))?.previousSubmittedAt,
    ).toBeNull()
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(1)
  })

  test('sondagem de recibo normaliza somente UUIDs e recusa sessão vencida ou perfil encerrado', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock),
      command = fixture.command()
    await repo.save(c.scope, command, fixture.publication)
    expect(
      await repo.findReceipt(c.scope, {
        ...command,
        id: command.id.toUpperCase(),
        lessonId: command.lessonId.toUpperCase(),
        blockId: command.blockId.toUpperCase(),
      }),
    ).toEqual({ state: 'replayed', submittedAt: clock() })
    expect(
      await rejected(() =>
        new DrizzleLearningSubmissionRepository(
          current().db,
          () => new Date(base + 2001),
        ).findReceipt(c.scope, command),
      ),
    ).toBeInstanceOf(LearningIdentityUnavailableError)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => repo.findReceipt(c.scope, command))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
  })

  test.each([
    'studio',
    'pinta',
    'molda',
  ] as const)('entrega %s preserva origem e backup em replay anterior ao projeto atual', async (kind) => {
    const c = child(),
      fixture = await submissionFixture(kind),
      next = withAnotherAuthorizer(c.scope)
    let time = base
    const repo = new DrizzleLearningSubmissionRepository(current().db, () => new Date(time)),
      first = fixture.command(),
      second = fixture.command(2)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    expect(await repo.find(c.scope, fixture.lessonId, fixture.blockId)).toBeNull()
    expect((await repo.save(c.scope, first, fixture.publication)).state).toBe('recorded')
    expect((await repo.save(next, first, fixture.publication)).state).toBe('replayed')
    expect(
      (await repo.find(next, fixture.lessonId, fixture.blockId))?.previousSubmittedAt,
    ).toBeNull()
    time = base + 100
    await repo.save(next, second, fixture.publication)
    expect(await repo.save(next, first, fixture.publication)).toEqual({
      state: 'replayed',
      submittedAt: clock(),
    })
    expect(await repo.find(next, fixture.lessonId, fixture.blockId)).toMatchObject({
      project: second.project,
      previousSubmittedAt: clock(),
      submittedAt: new Date(base + 100),
    })
    expect((await repo.summarize(next, fixture.lessonId)).get(fixture.blockId)).toMatchObject({
      contentFingerprint: second.contentFingerprint,
    })
    expect(
      await current()
        .db.select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.blockId, fixture.blockId)),
    ).toMatchObject([
      {
        userId: c.profileId,
        accountId: c.creator,
        previousProject: first.project,
        project: second.project,
      },
    ])
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(2)
  })

  test('entrega repetida simultaneamente guarda um só recibo e mantém o backup vazio', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      command = fixture.command(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock)
    const receipts = await Promise.all([
      repo.save(c.scope, command, fixture.publication),
      repo.save(withAnotherAuthorizer(c.scope), command, fixture.publication),
    ])
    expect(receipts.map((x) => x.state).sort()).toEqual(['recorded', 'replayed'])
    expect(
      (await repo.find(c.scope, fixture.lessonId, fixture.blockId))?.previousSubmittedAt,
    ).toBeNull()
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(1)
  })

  test('recibo da entrega correlaciona conteúdo, recado, sujeito, aula e revisão', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      other = await submissionFixture(),
      command = fixture.command(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock)
    await repo.save(c.scope, command, fixture.publication)
    expect(
      await rejected(() =>
        repo.save(c.scope, { ...command, project: { altered: true } }, fixture.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        repo.save(c.scope, { ...command, message: 'Outro recado' }, fixture.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() => repo.save(child().scope, command, fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        repo.save(c.scope, { ...other.command(), id: command.id }, other.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(await repo.find(c.scope, other.lessonId, fixture.blockId)).toBeNull()
    expect(await repo.summarize(c.scope, other.lessonId)).toEqual(new Map())
    await current()
      .db.update(lessonBlocks)
      .set({ contentRevision: '8'.repeat(32) })
      .where(eq(lessonBlocks.id, fixture.blockId))
    expect(
      await rejected(() =>
        repo.save(c.scope, { ...command, id: randomUUID() }, fixture.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })

  test('origem divergente na entrega não é escondida por binding de outra atividade', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock)
    await repo.save(c.scope, fixture.command(), fixture.publication)
    await current()
      .db.update(studioSubmissions)
      .set({ accountId: randomUUID() })
      .where(eq(studioSubmissions.blockId, fixture.blockId))
    expect(
      await rejected(() => repo.find(c.scope, fixture.lessonId, fixture.blockId)),
    ).toBeInstanceOf(LearningConflictError)
    expect(await rejected(() => repo.summarize(c.scope, fixture.lessonId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      await rejected(() => repo.save(c.scope, fixture.command(2), fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
  })

  test('recibo aceito da entrega confirma replay após nova publicação sem regravar projeto ou backup', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      command = fixture.command(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock)
    await repo.save(c.scope, command, fixture.publication)
    await current()
      .db.update(lessonBlocks)
      .set({ contentRevision: '8'.repeat(32) })
      .where(eq(lessonBlocks.id, fixture.blockId))
    expect(await repo.save(withAnotherAuthorizer(c.scope), command, fixture.publication)).toEqual({
      state: 'replayed',
      submittedAt: clock(),
    })
    expect(
      await rejected(() =>
        repo.save(c.scope, { ...command, id: randomUUID() }, fixture.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      (await repo.find(c.scope, fixture.lessonId, fixture.blockId))?.previousSubmittedAt,
    ).toBeNull()
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
  })

  test('entrega recusa encerramento infantil e não adota mesmo UUID em outro público', async () => {
    const c = child(true),
      fixture = await submissionFixture(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      }
    await repo.save(c.scope, fixture.command(), fixture.publication)
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, fixture.courseId))
    expect(await rejected(() => repo.summarize(adult, fixture.lessonId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      await rejected(() => repo.save(adult, fixture.command(), fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => repo.summarize(c.scope, fixture.lessonId))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(
      await rejected(() => repo.save(c.scope, fixture.command(), fixture.publication)),
    ).toBeInstanceOf(LearnerProfileConflictError)
  })

  test('galeria exige geração registrada, nonce correlacionado e origem Auth antes de reter arquivos', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      repo = new DrizzleLearningSubmissionRepository(current().db, clock),
      command = await galleryFixture(c, fixture),
      foreign = await galleryFixture(c, fixture, randomUUID())
    expect(
      await rejected(() =>
        repo.save(c.scope, { ...command, id: randomUUID() }, fixture.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(await rejected(() => repo.save(c.scope, foreign, fixture.publication))).toBeInstanceOf(
      LearningConflictError,
    )
    expect((await repo.save(c.scope, command, fixture.publication)).state).toBe('recorded')
    expect(
      (await repo.save(withAnotherAuthorizer(c.scope), command, fixture.publication)).state,
    ).toBe('replayed')
    expect(
      await current()
        .db.select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.generation, command.project.copyGeneration)),
    ).toMatchObject([{ userId: c.profileId, accountId: c.creator, retainedAt: expect.any(Date) }])
  })

  test('expiração durante gravação da entrega desfaz também evidência e retenção da galeria', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      command = await galleryFixture(c, fixture),
      lock = 'storage-test:submission-insert',
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleLearningSubmissionRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_submission() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:submission-insert',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_submission before insert on members.studio_submissions for each row execute function members.test_block_submission()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => repo.save(c.scope, command, fixture.publication))
    try {
      await waitForDatabaseWait()
      time = base + 2001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_submission on members.studio_submissions`,
      )
      await current().db.execute(sql`drop function members.test_block_submission()`)
    }
    expect(
      await current()
        .db.select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.blockId, fixture.blockId)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.generation, command.project.copyGeneration)),
    ).toMatchObject([{ retainedAt: null }])
  })

  test('reserva de cópia é idempotente e proíbe reabrir arquivos já retidos', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      command = await galleryFixture(c, fixture),
      repo = new DrizzleLearningGalleryCopyRepository(current().db, clock),
      reservation = {
        lessonId: fixture.lessonId,
        blockId: fixture.blockId,
        revision: fixture.revision,
        generation: command.project.copyGeneration,
        snapshot: command.project,
      }
    expect(
      await repo.reserve(withAnotherAuthorizer(c.scope), reservation, fixture.publication),
    ).toBe('existing')
    await repo.assertActive(c.scope, reservation, fixture.publication)
    expect(
      await rejected(() => repo.reserve(child().scope, reservation, fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        repo.reserve(
          c.scope,
          {
            ...reservation,
            snapshot: { ...command.project, requestId: randomUUID() },
          },
          fixture.publication,
        ),
      ),
    ).toBeInstanceOf(LearningConflictError)
    await new DrizzleLearningSubmissionRepository(current().db, clock).save(
      c.scope,
      command,
      fixture.publication,
    )
    expect(await repo.reserve(c.scope, reservation, fixture.publication)).toBe('retained')
    expect(
      await rejected(() => repo.assertActive(c.scope, reservation, fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await current()
        .db.select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.userId, c.profileId)),
    ).toHaveLength(1)
  })

  test('limite de cópias pendentes distingue adulto e criança com UUID igual', async () => {
    const c = child(true),
      adultFixture = await submissionFixture('studio', 'adult'),
      fixture = await submissionFixture(),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      },
      first = await galleryFixture(c, adultFixture, c.creator, adult)
    const seedPending = async (
      subjectKind: 'adult_account' | 'learner_profile',
      blockId: string,
      count: number,
      snapshot: GallerySubmission,
    ) => {
      await current()
        .db.insert(galleryCopyAttempts)
        .values(
          Array.from({ length: count }, () => {
            const generation = randomUUID(),
              requestId = randomUUID()
            return {
              generation,
              subjectKind,
              userId: c.profileId,
              accountId: c.creator,
              blockId,
              snapshot: {
                ...snapshot,
                requestId,
                copyGeneration: generation,
                items: snapshot.items.map((item) => ({
                  ...item,
                  storageKey: `creations/${c.profileId}/lesson-submissions/${blockId}/${requestId}/${generation}/synthetic/project.gz`,
                })),
              },
              createdAt: clock(),
              expiresAt: new Date(base + 3_600_000),
              notBefore: new Date(base + 86_400_000),
            }
          }),
        )
    }
    await seedPending('adult_account', adultFixture.blockId, 127, first.project)
    const childCopy = await galleryFixture(c, fixture)
    await seedPending('learner_profile', fixture.blockId, 127, childCopy.project)
    const generation = randomUUID(),
      repo = new DrizzleLearningGalleryCopyRepository(current().db, clock)
    const failure = await rejected(() =>
      repo.reserve(
        c.scope,
        {
          lessonId: fixture.lessonId,
          blockId: fixture.blockId,
          revision: fixture.revision,
          generation,
          snapshot: { ...childCopy.project, requestId: randomUUID(), copyGeneration: generation },
        },
        fixture.publication,
      ),
    )
    expect(failure).toHaveProperty('code', 'VALIDATION_ERROR')
    expect(
      await current()
        .db.select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.userId, c.profileId)),
    ).toHaveLength(256)
  })

  test('cópia antiga sem classificação não é escondida no limite por sujeito', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      other = await submissionFixture(),
      command = await galleryFixture(c, fixture),
      generation = randomUUID()
    await current()
      .db.insert(galleryCopyAttempts)
      .values({
        generation: randomUUID(),
        subjectKind: 'learner_profile' as const,
        userId: c.profileId,
        accountId: c.creator,
        blockId: other.blockId,
        snapshot: command.project,
        createdAt: clock(),
        expiresAt: new Date(base + 3_600_000),
        notBefore: clock(),
      })
    const repo = new DrizzleLearningGalleryCopyRepository(current().db, clock)
    expect(
      await rejected(() =>
        repo.reserve(
          c.scope,
          {
            lessonId: fixture.lessonId,
            blockId: fixture.blockId,
            revision: fixture.revision,
            generation,
            snapshot: { ...command.project, requestId: randomUUID(), copyGeneration: generation },
          },
          fixture.publication,
        ),
      ),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    expect(
      await current()
        .db.select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.generation, generation)),
    ).toHaveLength(0)
  })

  async function certificateFixture(audience: 'kids' | 'adult' = 'kids') {
    const fixture = await sectionFixture(audience)
    await current()
      .db.update(courses)
      .set({ workloadHours: 12 })
      .where(eq(courses.id, fixture.courseId))
    function command(): IssueLearningCertificate {
      return {
        id: randomUUID(),
        serial: generateSerial(clock()),
        courseId: fixture.courseId,
        studentName: 'Pessoa de teste',
        completedAt: clock(),
      }
    }
    return { ...fixture, command }
  }

  test('certificado usa origem Auth, preserva validação pública e snapshots depois de mudar catálogo ou guardião', async () => {
    const c = child(),
      fixture = await certificateFixture(),
      repo = new DrizzleLearningCertificateRepository(current().db, clock),
      publicCertificates = new DrizzleCertificateRepository(current().db),
      command = fixture.command()
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const receipts = await Promise.all([
      repo.issue(c.scope, command),
      repo.issue(withAnotherAuthorizer(c.scope), fixture.command()),
    ])
    expect(receipts[0]).toEqual(receipts[1])
    const record = receipts[0]
    if (!record) throw new Error('Certificado ausente.')
    expect(record).toMatchObject({ workloadHours: 12, studentName: 'Pessoa de teste' })
    expect(record).not.toHaveProperty('userId')
    expect(record).not.toHaveProperty('accountId')
    expect(await publicCertificates.findById(record.id)).toMatchObject({
      id: record.id,
      accountId: c.creator,
      userId: c.profileId,
    })
    expect(
      await current()
        .db.select()
        .from(certificatesIssued)
        .where(eq(certificatesIssued.userId, c.profileId)),
    ).toHaveLength(1)
    await current()
      .db.update(courses)
      .set({ title: 'Outro título', workloadHours: 24 })
      .where(eq(courses.id, fixture.courseId))
    expect(await repo.find(withAnotherAuthorizer(c.scope), fixture.courseId)).toEqual(record)
    await current().db.delete(courses).where(eq(courses.id, fixture.courseId))
    expect(await repo.find(c.scope, fixture.courseId)).toEqual(record)
    expect(await repo.issue(c.scope, { ...fixture.command(), studentName: '' })).toEqual(record)
    await publicCertificates.revoke(record.id, clock())
    expect(await repo.find(c.scope, fixture.courseId)).toMatchObject({ revokedAt: clock() })
  })

  test.each([
    false,
    true,
  ])('certificado antigo sem tipo não é classificado pela igualdade de UUIDs, mesmaID=%s', async (shared) => {
    const c = child(shared),
      fixture = await certificateFixture(),
      repo = new DrizzleLearningCertificateRepository(current().db, clock),
      legacy = new DrizzleCertificateRepository(current().db),
      command = fixture.command()
    const old = await legacy.insertIfAbsent({
      ...command,
      userId: c.profileId,
      accountId: c.creator,
      courseRef: 'snapshot',
      courseTitle: 'Certificado anterior',
      issuedAt: clock(),
      revokedAt: null,
      workloadHours: null,
    })
    expect(await rejected(() => repo.find(c.scope, fixture.courseId))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(await rejected(() => repo.issue(c.scope, command))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(await legacy.findById(old.id)).toMatchObject({
      id: old.id,
      serial: old.serial,
      courseTitle: 'Certificado anterior',
      workloadHours: 12,
    })
    expect(
      await current()
        .db.select({ kind: certificatesIssued.subjectKind })
        .from(certificatesIssued)
        .where(eq(certificatesIssued.id, old.id)),
    ).toEqual([{ kind: null }])
  })

  test('certificados adulto e infantil de UUID igual são independentes e o catálogo não transfere o certificado anterior', async () => {
    const c = child(true),
      childCourse = await certificateFixture(),
      adultCourse = await certificateFixture('adult'),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      },
      repo = new DrizzleLearningCertificateRepository(current().db, clock)
    const childCertificate = await repo.issue(c.scope, childCourse.command()),
      adultCertificate = await repo.issue(adult, adultCourse.command())
    expect(childCertificate.id).not.toBe(adultCertificate.id)
    expect(await repo.find(c.scope, childCourse.courseId)).toEqual(childCertificate)
    expect(await repo.find(adult, adultCourse.courseId)).toEqual(adultCertificate)
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, childCourse.courseId))
    expect(await repo.find(c.scope, childCourse.courseId)).toEqual(childCertificate)
    expect(await repo.find(adult, childCourse.courseId)).toBeNull()
    const adultAfterRetag = await repo.issue(adult, {
      ...childCourse.command(),
      id: randomUUID(),
      serial: `SZ-ADULTO-${randomUUID()}`,
    })
    expect(adultAfterRetag.id).not.toBe(childCertificate.id)
    expect(await repo.find(c.scope, childCourse.courseId)).toEqual(childCertificate)
    expect(await repo.find(adult, childCourse.courseId)).toEqual(adultAfterRetag)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => repo.find(c.scope, childCourse.courseId))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(await rejected(() => repo.issue(c.scope, childCourse.command()))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(await repo.find(adult, adultCourse.courseId)).toEqual(adultCertificate)
  })

  test('certificado recusa origem divergente, emissão em outro namespace e datas inválidas', async () => {
    const c = child(),
      fixture = await certificateFixture(),
      other = await certificateFixture('adult'),
      repo = new DrizzleLearningCertificateRepository(current().db, clock)
    expect(await rejected(() => repo.issue(c.scope, other.command()))).toBeInstanceOf(
      ForbiddenError,
    )
    expect(
      await rejected(() =>
        repo.issue(c.scope, { ...fixture.command(), completedAt: new Date(base + 1) }),
      ),
    ).toHaveProperty('code', 'VALIDATION_ERROR')
    expect(
      await rejected(() => repo.issue(c.scope, { ...fixture.command(), studentName: '' })),
    ).toHaveProperty('code', 'VALIDATION_ERROR')
    const issued = await repo.issue(c.scope, fixture.command())
    await current()
      .db.update(certificatesIssued)
      .set({ accountId: randomUUID() })
      .where(eq(certificatesIssued.id, issued.id))
    expect(await rejected(() => repo.find(c.scope, fixture.courseId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(await rejected(() => repo.issue(c.scope, fixture.command()))).toBeInstanceOf(
      LearningConflictError,
    )
  })

  test('colisão do serial continua propagando23505 para a política de repetição do emissor', async () => {
    const fixture = await certificateFixture(),
      first = child(),
      second = child(),
      repo = new DrizzleLearningCertificateRepository(current().db, clock),
      command = fixture.command()
    await repo.issue(first.scope, command)
    const error = await rejected(() =>
      repo.issue(second.scope, { ...fixture.command(), serial: command.serial }),
    )
    expect(error).toHaveProperty('cause.code', '23505')
    expect(
      await current()
        .db.select()
        .from(certificatesIssued)
        .where(eq(certificatesIssued.userId, second.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, second.profileId)),
    ).toHaveLength(0)
  })

  test('prazo vencido durante emissão desfaz certificado tipado e materialização', async () => {
    const c = child(),
      fixture = await certificateFixture(),
      command = fixture.command(),
      lock = 'storage-test:certificate-insert',
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleLearningCertificateRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_certificate() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:certificate-insert',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_certificate before insert on members.certificates_issued for each row execute function members.test_block_certificate()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => repo.issue(c.scope, command))
    try {
      await waitForDatabaseWait()
      time = base + 2001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_certificate on members.certificates_issued`,
      )
      await current().db.execute(sql`drop function members.test_block_certificate()`)
    }
    expect(
      await current()
        .db.select()
        .from(certificatesIssued)
        .where(eq(certificatesIssued.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  test('migração189 preserva certificado anterior e deixa classificação pendente sem mudar snapshot ou serial', async () => {
    const authority = admin
    if (!authority || !target) throw new Error('Banco local ausente.')
    const migrationName = `kids_journey_cert_migration_${randomUUID().replaceAll('-', '')}`,
      url = new URL(target),
      c = child(),
      id = randomUUID(),
      courseId = randomUUID(),
      serial = generateSerial(clock())
    if (!/^kids_journey_cert_migration_[0-9a-f]{32}$/.test(migrationName))
      throw new Error('Nome inválido.')
    url.pathname = `/${migrationName}`
    let upgrade: DbConnection | null = null,
      owned = false
    try {
      await authority.unsafe(`create database "${migrationName}"`)
      owned = true
      upgrade = await openKidsJourneyTestDatabase(url.toString(), 188)
      expect(
        await upgrade.sql`select column_name from information_schema.columns where table_schema='members' and table_name='certificates_issued' and column_name='subject_kind'`,
      ).toHaveLength(0)
      await upgrade.sql`insert into members.certificates_issued
        (id,user_id,account_id,course_id,course_ref,serial,student_name,course_title,completed_at,issued_at,workload_hours)
        values (${id},${c.profileId},${c.creator},${courseId},'curso-anterior',${serial},'Pessoa de teste','Título anterior',${clock().toISOString()},${clock().toISOString()},12)`
      const [before] =
        await upgrade.sql`select to_jsonb(c) as snapshot from members.certificates_issued c where id=${id}`
      await upgrade.close()
      upgrade = null
      await waitForKidsJourneyTestDatabaseDisconnect(url.toString())
      upgrade = await openKidsJourneyTestDatabase(url.toString(), 189)
      const [after] =
        await upgrade.sql`select to_jsonb(c)-'subject_kind' as snapshot,subject_kind from members.certificates_issued c where id=${id}`
      expect(after?.snapshot).toEqual(before?.snapshot)
      expect(after?.subject_kind).toBeNull()
      const client = upgrade
      expect(
        await rejected(
          () =>
            client.sql`update members.certificates_issued set subject_kind='payer' where id=${id}`,
        ),
      ).toHaveProperty('code', '23514')
      // The contemporary reader requires the full additive schema, not only migration 0189.
      // First prove 0189 preserved bytes above, then upgrade this same legacy row through HEAD.
      await upgrade.close()
      upgrade = null
      await waitForKidsJourneyTestDatabaseDisconnect(url.toString())
      upgrade = await openKidsJourneyTestDatabase(url.toString())
      const upgraded = upgrade
      expect(await new DrizzleCertificateRepository(upgraded.db).findById(id)).toMatchObject({
        id,
        serial,
        courseTitle: 'Título anterior',
        workloadHours: 12,
      })
      expect(
        await rejected(() =>
          new DrizzleLearningCertificateRepository(upgraded.db, clock).find(c.scope, courseId),
        ),
      ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    } finally {
      await upgrade?.close()
      if (owned) await authority.unsafe(`drop database "${migrationName}"`)
    }
  }, 30_000)

  test('leitura de avatar e quarto mantém origem entre guardiões e não cria perfil ou estado ausente', async () => {
    const c = child(),
      repo = new DrizzleLearningAppearanceReader(current().db, clock),
      avatars = new DrizzleAvatarRepository(current().db),
      rooms = new DrizzleRoomRepository(current().db),
      avatar = { ...defaultAvatarConfig(c.profileId), customized: true },
      room = defaultRoomState()
    expect(await repo.avatar(c.scope)).toBeNull()
    expect(await repo.room(c.scope)).toEqual({ state: null, inventory: [] })
    await avatars.upsertConfig(c.profileId, c.creator, 'kids', avatar, clock())
    await rooms.upsertState(c.profileId, c.creator, 'kids', room, clock())
    await rooms.addToInventory(c.profileId, 'kids', 'synthetic-chair', clock())
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const next = withAnotherAuthorizer(c.scope)
    expect(await repo.avatar(next)).toEqual(avatar)
    expect(await repo.room(next)).toEqual({ state: room, inventory: ['synthetic-chair'] })
    expect(await avatars.getConfig(c.profileId, 'kids')).toEqual(avatar)
    expect(await rooms.getState(c.profileId, 'kids')).toEqual(room)
    expect(await rooms.listInventory(c.profileId, 'kids')).toEqual(['synthetic-chair'])
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  test('aparência separa UUID adulto/infantil e não usa o autorizador para corrigir proveniência divergente', async () => {
    const c = child(true),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      },
      repo = new DrizzleLearningAppearanceReader(current().db, clock),
      avatars = new DrizzleAvatarRepository(current().db),
      rooms = new DrizzleRoomRepository(current().db),
      childAvatar = { ...defaultAvatarConfig(c.profileId), customized: true },
      adultAvatar = defaultAvatarConfig(c.profileId),
      childRoom = { ...defaultRoomState(), wallColors: { left: '#112233', right: '#445566' } }
    await avatars.upsertConfig(c.profileId, c.creator, 'kids', childAvatar, clock())
    await avatars.upsertConfig(c.profileId, c.profileId, 'adult', adultAvatar, clock())
    await rooms.upsertState(c.profileId, c.creator, 'kids', childRoom, clock())
    await rooms.upsertState(c.profileId, c.profileId, 'adult', defaultRoomState(), clock())
    expect(await repo.avatar(c.scope)).toEqual(childAvatar)
    expect(await repo.avatar(adult)).toEqual(adultAvatar)
    expect((await repo.room(c.scope)).state).toEqual(childRoom)
    expect((await repo.room(adult)).state).toEqual(defaultRoomState())
    await current()
      .db.update(avatarConfigs)
      .set({ accountId: c.scope.scope.actor.userId })
      .where(and(eq(avatarConfigs.audience, 'kids'), eq(avatarConfigs.userId, c.profileId)))
    expect(await rejected(() => repo.avatar(c.scope))).toBeInstanceOf(LearningConflictError)
    await current()
      .db.update(roomState)
      .set({ accountId: c.scope.scope.actor.userId })
      .where(and(eq(roomState.audience, 'kids'), eq(roomState.userId, c.profileId)))
    expect(await rejected(() => repo.room(c.scope))).toBeInstanceOf(LearningConflictError)
    expect(await repo.avatar(adult)).toEqual(adultAvatar)
  })

  test.each([
    'studio',
    'pinta',
    'molda',
  ] as const)('rascunho %s usa só conteúdo confirmado e vivo da aula com origem correta', async (kind) => {
    const c = child(),
      fixture = await submissionFixture(kind),
      missing = await submissionFixture(kind),
      deleted = await submissionFixture(kind),
      repo = new DrizzleLearningLessonDraftReader(current().db, clock),
      tool =
        kind === 'studio' ? 'lesson-studio' : kind === 'pinta' ? 'lesson-pinta' : 'lesson-molda'
    const seed = (
      blockId: string,
      storageRef: string | null,
      deletedAt: Date | null = null,
    ): typeof creations.$inferInsert => ({
      id: randomUUID(),
      userId: c.profileId,
      accountId: c.creator,
      audience: 'kids' as const,
      tool,
      itemId: blockId,
      name: 'Rascunho sintético',
      formatVersion: 1,
      kind,
      itemUpdatedAt: clock(),
      createdAt: clock(),
      syncedAt: clock(),
      storageRef,
      deletedAt,
      contentFingerprint: `v1:${'1'.repeat(64)}`,
      pendingContentFingerprint: `v1:${'2'.repeat(64)}`,
    })
    await current()
      .db.insert(creations)
      .values([
        seed(fixture.blockId, 'synthetic/current.gz'),
        seed(missing.blockId, null),
        seed(deleted.blockId, null, clock()),
      ])
    const expected = [
      {
        itemId: fixture.blockId,
        fingerprint: `v1:${'1'.repeat(64)}`,
        formatVersion: 1,
        syncedAt: clock(),
      },
    ]
    expect(
      await repo.read(c.scope, fixture.lessonId, tool, [fixture.blockId.toUpperCase()]),
    ).toEqual(expected)
    expect(
      await repo.read(withAnotherAuthorizer(c.scope), fixture.lessonId, tool, [
        fixture.blockId.toUpperCase(),
        fixture.blockId,
      ]),
    ).toEqual(expected)
    expect(await repo.read(c.scope, missing.lessonId, tool, [missing.blockId])).toEqual([])
    expect(await repo.read(c.scope, deleted.lessonId, tool, [deleted.blockId])).toEqual([])
    expect(
      await rejected(() => repo.read(c.scope, missing.lessonId, tool, [fixture.blockId])),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await new DrizzleCreationsRepository(current().db).getDraftStates(c.profileId, tool, [
        fixture.blockId,
      ]),
    ).toEqual(expected.map(({ formatVersion: _formatVersion, ...state }) => state))
    await current()
      .db.update(creations)
      .set({ accountId: c.scope.scope.actor.userId })
      .where(eq(creations.itemId, fixture.blockId))
    expect(
      await rejected(() => repo.read(c.scope, fixture.lessonId, tool, [fixture.blockId])),
    ).toBeInstanceOf(LearningConflictError)
  })

  test('rascunhos separam audiência armazenada sem reclassificar pelo curso e encerramento infantil fecha os leitores', async () => {
    const c = child(true),
      fixture = await submissionFixture(),
      repo = new DrizzleLearningLessonDraftReader(current().db, clock),
      adult: AccountSessionLearningStorageContext = {
        kind: 'adult_account',
        accountId: c.profileId,
      }
    await current()
      .db.insert(creations)
      .values(
        ['kids', 'adult'].map((audience) => ({
          id: randomUUID(),
          userId: c.profileId,
          accountId: c.creator,
          audience: audience === 'kids' ? ('kids' as const) : ('adult' as const),
          tool: 'lesson-studio' as const,
          itemId: fixture.blockId,
          name: 'Rascunho',
          kind: 'classic',
          itemUpdatedAt: clock(),
          createdAt: clock(),
          syncedAt: clock(),
          storageRef: `synthetic/${audience}.gz`,
          contentFingerprint: audience,
        })),
      )
    expect(
      (await repo.read(c.scope, fixture.lessonId, 'lesson-studio', [fixture.blockId]))[0]
        ?.fingerprint,
    ).toBe('kids')
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, fixture.courseId))
    expect(
      (await repo.read(adult, fixture.lessonId, 'lesson-studio', [fixture.blockId]))[0]
        ?.fingerprint,
    ).toBe('adult')
    await preferences().setPalette(c.scope, 'green')
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(
      await rejected(() => repo.read(c.scope, fixture.lessonId, 'lesson-studio', [])),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      await rejected(() =>
        new DrizzleLearningAppearanceReader(current().db, clock).avatar(c.scope),
      ),
    ).toBeInstanceOf(LearnerProfileConflictError)
    expect(
      (await repo.read(adult, fixture.lessonId, 'lesson-studio', [fixture.blockId]))[0]
        ?.fingerprint,
    ).toBe('adult')
  })

  test('leitor de avatar não devolve estado quando a autorização vence durante SELECT bloqueado', async () => {
    const c = child(),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleLearningAppearanceReader(current().db, () => new Date(time)),
      holder = current().db.transaction(async (tx) => {
        await tx.execute(sql`lock table members.avatar_configs in access exclusive mode`)
        locked.resolve()
        await release.promise
      })
    await locked.promise
    const pending = rejectedOrNull(() => repo.avatar(c.scope))
    try {
      await waitForDatabaseWait('relation')
      time = base + 2001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
  })

  async function activityFixture(audience: 'kids' | 'adult' = 'kids') {
    const fixture = await sectionFixture(audience),
      videoId = randomUUID(),
      materialId = randomUUID(),
      activityId = randomUUID()
    const activity: InteractiveBlock = {
      kind: 'interactive',
      title: 'Escolha',
      instructions: 'Escolha uma opção.',
      hints: [],
      required: true,
      activity: { type: 'html', html: '<p>Escolha</p>' },
      checkpoint: {
        prompt: 'Qual?',
        choices: [
          { id: 'yes', label: 'Sim' },
          { id: 'no', label: 'Não' },
        ],
        correctChoiceId: 'yes',
        explanation: 'Sim.',
      },
    }
    await current()
      .db.insert(lessonBlocks)
      .values([
        {
          id: videoId,
          lessonId: fixture.lessonId,
          sortOrder: 0,
          kind: 'video',
          content: { kind: 'video', provider: 'file', src: '/synthetic.mp4' },
          contentRevision: 'a'.repeat(32),
        },
        {
          id: materialId,
          lessonId: fixture.lessonId,
          sortOrder: 1,
          kind: 'materials',
          content: { kind: 'materials', items: [] },
          contentRevision: 'b'.repeat(32),
        },
        {
          id: activityId,
          lessonId: fixture.lessonId,
          sortOrder: 2,
          kind: 'interactive',
          content: activity,
          contentRevision: 'c'.repeat(32),
        },
      ])
    const progress: LearningBlockProgress = {
      blockId: videoId,
      revision: 'a'.repeat(32),
      answers: { videoDuration: 100, videoRanges: ['0:45'] },
      positionSeconds: 45,
      hintsUsed: 0,
      attemptsCount: 0,
      result: null,
      updatedAt: clock().toISOString(),
    }
    const answers = { participated: true, checkpoint: 'yes' }
    const attempt: LearningAttemptView = {
      id: randomUUID(),
      blockId: activityId,
      revision: 'c'.repeat(32),
      answers,
      hintsUsed: 0,
      result: evaluateLearning(activity, answers),
      createdAt: clock().toISOString(),
    }
    return {
      ...fixture,
      videoId,
      materialId,
      activityId,
      progress,
      attempt,
      publication: {
        courseId: fixture.courseId,
        modality: 'recorded' as const,
        structureRevision: fixture.input.structureRevision,
        blocks: [
          { id: videoId, revision: 'a'.repeat(32), kind: 'video', sortOrder: 0 },
          { id: materialId, revision: 'b'.repeat(32), kind: 'materials', sortOrder: 1 },
          { id: activityId, revision: 'c'.repeat(32), kind: 'interactive', sortOrder: 2 },
        ],
      },
    }
  }

  async function nativeActivityFixture(now: () => Date = clock) {
    const fixture = await activityFixture(),
      activitySectionId = randomUUID()
    await current()
      .db.update(lessonStructures)
      .set({
        sections: [
          {
            ...defaultLessonSection(fixture.sectionId, 'Cor', []),
            completion: { version: 1, blockIds: [], platformAction: 'change-theme' },
          },
          {
            ...defaultLessonSection(activitySectionId, 'Atividade', [
              fixture.videoId,
              fixture.materialId,
              fixture.activityId,
            ]),
            completion: { version: 1, blockIds: [fixture.activityId] },
          },
        ],
      })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    const lesson = await new DrizzleCourseRepository(current().db).findLessonWithContent(
      fixture.lessonId,
    )
    if (!lesson) throw new Error('Aula sintética ausente.')
    const service = new LearnerActivityService({
      activities: new DrizzleLearningActivityRepository(current().db, now),
      sections: nativeSections(now),
      clock: now,
    })
    return { ...fixture, activitySectionId, lesson, service }
  }

  test('galeria nativa compõe licença real, fonte de A cercado, sessão B/C e ACK composto sem republicar o trabalho', async () => {
    const [control] = await current().db.select().from(conversationSourceControls)
    if (control?.mode !== 'canonical')
      await activateEmptyConversationSourceFixture(current().db, clock)
    const c = child(true),
      fixture = await submissionFixture('pinta'),
      itemId = randomUUID(),
      source = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      beneficiary = { kind: 'profile' as const, profileId: c.profileId },
      rights = new DrizzleAccessRightsRepository(current().db),
      logger = createLogger({ level: 'error' }),
      coursesRepo = new DrizzleCourseRepository(current().db),
      sections = nativeSections()
    await current()
      .db.update(lessonStructures)
      .set({
        sections: [
          {
            ...defaultLessonSection(fixture.sectionId, 'Minha entrega', [fixture.blockId]),
            intent: 'delivery',
            completion: { version: 1, blockIds: [fixture.blockId] },
          },
        ],
      })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    await current()
      .db.insert(creations)
      .values({
        id: randomUUID(),
        audience: 'kids',
        userId: c.profileId,
        accountId: c.creator,
        tool: 'pinta',
        itemId,
        name: 'Desenho preservado',
        kind: 'pixel-sprite',
        itemUpdatedAt: clock(),
        revision: 1,
        storageRef: `creations/${c.profileId}/pinta/${itemId}/1.gz`,
        createdAt: clock(),
        syncedAt: clock(),
      })
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: null,
        state: 'confirmed',
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: { kind: 'course', courseId: fixture.courseId },
            actions: ['execute', 'read', 'continue'],
            startsAt: new Date(base - 1).toISOString(),
            endsAt: new Date(base + 86400000).toISOString(),
            policyVersion: 'native-gallery-sql-v1',
            status: 'active',
          },
        ],
      },
      clock(),
    )
    // Somente as respostas factuais Auth são dublês de contrato; licença, publicação,
    // criações, cópias, entrega, conversa, evidência e recompensa usam SQL real.
    let scope = c.scope,
      pintaReader: PintaLessonSourceService | undefined
    const decisions = new AccessDecisionService({
        identity: {
          scope: async (_actor, selection) => ({
            profileId: selection.profileId,
            actorAllowed: true,
            admission: 'ready',
            authorizationVersion: scope.scope.authorizationVersion,
            validUntil: new Date(base + 2000).toISOString(),
          }),
        },
        policy: {
          policy: async (_actor, selection) => ({
            state: 'available',
            actions: [selection.action],
            validUntil: new Date(base + 2000).toISOString(),
          }),
        },
        rights,
        clock,
        id: randomUUID,
        logger,
      }),
      authorization = new LearningLessonAuthorization({
        own: new LearningOwnIdentityService({
          clock: clock,
          regular: {
            read: async () => {
              throw new Error('Study não consulta sessão adulta.')
            },
          },
        }),
        courses: coursesRepo,
        decisions,
        clock,
        recorded: await recordedAccessFixture(c.scope, fixture.courseId),
        legacy: {
          requireById: async () => {
            throw new Error('Não há matrícula virtual na entrega nativa.')
          },
        },
        live: {
          open: async () => {
            throw new Error('Curso gravado não consulta vaga ao vivo.')
          },
        },
        preview: {
          read: async () => {
            throw new Error('Sessão infantil não usa prévia de equipe.')
          },
        },
      }),
      deliveries = createLearningGalleryExecution({
        db: current().db,
        clock,
        courses: coursesRepo,
        sections,
        execution: {
          authorizeLesson: (request, lessonId, action, slug) => {
            if (isSchoolLearningExecutionRequest(request))
              throw new Error('This fixture only provides account-session authority.')
            return authorization.lesson(request.actor, request.storage, lessonId, action, slug)
          },
        },
        learner: {
          resolve: async (actor) => {
            if (JSON.stringify(actor) !== JSON.stringify(scope.scope.actor))
              throw new ForbiddenError('SID da prova divergente.')
            return scope.scope
          },
        },
        regular: {
          read: async () => {
            throw new Error('Sessão infantil não usa sessão adulta.')
          },
        },
        studioSource: {
          load: async () => {
            throw new Error('Galeria Pinta não baixa projeto Estúdio.')
          },
        },
        pintaSource: {
          load: (...args) => {
            if (!pintaReader) throw new Error('A leitura selada exige o leitor real da prova.')
            return pintaReader.load(...args)
          },
        },
      }),
      gallery = deliveries.gallery,
      request = () => ({
        actor: { userId: c.profileId, accountId: scope.scope.actor.userId, privileged: false },
        storage: { resolve: async () => scope },
      }),
      actor = () => ({
        kind: 'learner_profile' as const,
        actor: scope.scope.actor,
        sessionExpiresAt: new Date(base + 60_000).toISOString(),
      }),
      input = {
        requestId: randomUUID(),
        revision: fixture.revision,
        items: [{ itemId, revision: 1 }],
        message: 'Meu desenho guardado',
        messageSpoken: false,
      },
      plan = await gallery.prepare(request(), fixture.lessonId, fixture.blockId, input)
    if (plan.completed) throw new Error('A primeira preparação não é recibo histórico.')
    expect(plan.copies).toHaveLength(1)
    const receipt = await gallery.commit(
      actor(),
      fixture.lessonId,
      fixture.blockId,
      input,
      plan.snapshot,
      { copyGeneration: plan.copyGeneration },
    )
    expect(receipt.submittedAt).toBe(clock().toISOString())
    expect(
      await current()
        .db.select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.generation, plan.copyGeneration)),
    ).toMatchObject([{ retainedAt: clock(), accountId: c.creator }])
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.id, input.requestId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.authorId, c.profileId)),
    ).toMatchObject([{ body: input.message }])
    expect(
      await current()
        .db.select()
        .from(xpEvents)
        .where(and(eq(xpEvents.userId, c.profileId), eq(xpEvents.sourceType, 'studio_submitted'))),
    ).toMatchObject([{ sourceId: fixture.blockId, amount: 0 }])
    await current()
      .db.update(creations)
      .set({ deletedAt: clock() })
      .where(and(eq(creations.userId, c.profileId), eq(creations.itemId, itemId)))
    await current()
      .db.update(lessonBlocks)
      .set({ contentRevision: 'a'.repeat(32) })
      .where(eq(lessonBlocks.id, fixture.blockId))
    scope = withAnotherAuthorizer(c.scope)
    expect(
      await gallery.commit(actor(), fixture.lessonId, fixture.blockId, input, null, {
        copyGeneration: randomUUID(),
      }),
    ).toEqual(receipt)
    expect(
      await rejected(() =>
        gallery.commit(
          actor(),
          fixture.lessonId,
          fixture.blockId,
          { ...input, message: 'Comando diferente' },
          null,
          { copyGeneration: randomUUID() },
        ),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await current()
        .db.select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.blockId, fixture.blockId)),
    ).toMatchObject([{ userId: c.profileId, accountId: c.creator, previousProject: null }])
    expect(
      await current()
        .db.select()
        .from(learningConversationMessages)
        .where(eq(learningConversationMessages.authorId, c.profileId)),
    ).toHaveLength(1)
    const { map, sheet, book } = await automapFixture(),
      regions = prepareMapRegions(map)
    if (!regions.ok) throw new Error(regions.reason)
    const encoded = await writePintaLessonDocument(
      { ...regions.map, schema: 9, automapping: book },
      [sheet],
    )
    if (!encoded.ok) throw new Error(encoded.reason)
    const decoded = await readPintaLessonDocument(encoded.json)
    if (!decoded.ok) throw new Error(decoded.reason)
    const fingerprint = await pintaLessonDocumentFingerprint(decoded)
    if (!fingerprint) throw new Error('O desenho selado da prova precisa de impressão real.')
    const compressed = gzipSync(encoded.json),
      server = Bun.serve({
        hostname: '127.0.0.1',
        port: 0,
        fetch: () => new Response(Uint8Array.from(compressed)),
      })
    try {
      pintaReader = new PintaLessonSourceService({
        storageBaseURL: server.url.href,
        allowLoopbackHttp: true,
      })
      await current()
        .db.update(lessonBlocks)
        .set({ content: { kind: 'pinta', initialAsset: null } })
        .where(eq(lessonBlocks.id, fixture.blockId))
      await current()
        .db.insert(creations)
        .values({
          id: randomUUID(),
          audience: 'kids',
          userId: c.profileId,
          accountId: c.creator,
          tool: 'lesson-pinta',
          itemId: fixture.blockId,
          name: 'Cenário completo',
          kind: 'tilemap',
          itemUpdatedAt: clock(),
          revision: 1,
          formatVersion: 8,
          contentFingerprint: fingerprint,
          storageRef: pintaLessonDraftSealedKey(c.profileId, fixture.blockId, 1, 'kids'),
          createdAt: clock(),
          syncedAt: clock(),
        })
      const sealedInput = {
          requestId: randomUUID(),
          revision: 'a'.repeat(32),
          sourceRevision: 1,
          message: 'Cenário com todas as peças',
          messageSpoken: false,
        },
        sealed = await deliveries.pintaDelivery.prepare(
          request(),
          fixture.lessonId,
          fixture.blockId,
          sealedInput,
        )
      if (sealed.completed) throw new Error('A primeira preparação selada não é um ACK.')
      const location = {
          storageKey: sealed.snapshot.source.storageKey,
          url: new URL(sealed.snapshot.source.storageKey, server.url).href,
        },
        accepted = await deliveries.pintaDelivery.commit(
          actor(),
          fixture.lessonId,
          fixture.blockId,
          sealedInput,
          location,
          { copyGeneration: sealed.copyGeneration },
        )
      expect(accepted.submittedAt).toBe(clock().toISOString())
      expect(
        await current()
          .db.select()
          .from(galleryCopyAttempts)
          .where(eq(galleryCopyAttempts.generation, sealed.copyGeneration)),
      ).toMatchObject([{ retainedAt: clock() }])
      expect(
        await current()
          .db.select()
          .from(studioSubmissions)
          .where(eq(studioSubmissions.blockId, fixture.blockId)),
      ).toMatchObject([
        {
          contentFingerprint: fingerprint,
          project: sealed.snapshot,
          previousProject: plan.snapshot,
        },
      ])
      await current()
        .db.update(creations)
        .set({ deletedAt: clock() })
        .where(and(eq(creations.userId, c.profileId), eq(creations.tool, 'lesson-pinta')))
      expect(
        await deliveries.pintaDelivery.commit(
          actor(),
          fixture.lessonId,
          fixture.blockId,
          sealedInput,
          null,
          { copyGeneration: randomUUID() },
        ),
      ).toEqual(accepted)
      expect(
        await current()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.authorId, c.profileId)),
      ).toHaveLength(2)
    } finally {
      server.stop(true)
    }
  })

  test.each([
    'revision',
    'origin',
  ] as const)('entrega nativa recusa fonte alterada em %s enquanto aguarda a quota', async (change) => {
    const [control] = await current().db.select().from(conversationSourceControls)
    if (control?.mode !== 'canonical')
      await activateEmptyConversationSourceFixture(current().db, clock)
    const c = child(),
      fixture = await submissionFixture(),
      command = await galleryFixture(c, fixture),
      repo = new DrizzleLearningSubmissionDeliveryRepository(current().db, clock)
    await current()
      .db.insert(creations)
      .values({
        id: randomUUID(),
        audience: 'kids',
        userId: c.profileId,
        accountId: c.creator,
        tool: 'studio',
        itemId:
          command.project.items[0]?.itemId ??
          (() => {
            throw new Error('A fixture da galeria exige um item.')
          })(),
        name: 'Projeto',
        kind: 'program',
        itemUpdatedAt: clock(),
        revision: 1,
        storageRef: 'origem-privada-da-prova',
        createdAt: clock(),
        syncedAt: clock(),
      })
    const error = await failureWhileQuotaHeld(
      c.profileId,
      () => repo.deliver(c.scope, { ...command, kind: 'studio' }, fixture.publication),
      async () => {
        await current()
          .db.update(creations)
          .set(change === 'origin' ? { accountId: randomUUID() } : { revision: 2 })
          .where(and(eq(creations.userId, c.profileId), eq(creations.tool, 'studio')))
      },
    )
    expect(error).toBeInstanceOf(LearningConflictError)
    expect(
      await current()
        .db.select()
        .from(studioSubmissions)
        .where(eq(studioSubmissions.blockId, fixture.blockId)),
    ).toHaveLength(0)
    expect(
      await current().db.select().from(lessonEvidence).where(eq(lessonEvidence.id, command.id)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningConversations)
        .where(eq(learningConversations.subjectId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(galleryCopyAttempts)
        .where(eq(galleryCopyAttempts.generation, command.project.copyGeneration)),
    ).toMatchObject([{ retainedAt: null }])
  })

  test('licença nativa de curso ao vivo exige vaga da sessão e preserva seu prazo até a gravação', async () => {
    const c = child(true),
      fixture = await sectionFixture(),
      cohortId = randomUUID(),
      sessionId = randomUUID(),
      enrollmentId = randomUUID(),
      source = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      beneficiary = { kind: 'profile' as const, profileId: c.profileId },
      rights = new DrizzleAccessRightsRepository(current().db),
      logger = createLogger({ level: 'error' })
    let time = base
    const now = () => new Date(time)
    await current()
      .db.update(courses)
      .set({ modality: 'live' })
      .where(eq(courses.id, fixture.courseId))
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: null,
        state: 'confirmed',
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: { kind: 'course', courseId: fixture.courseId },
            actions: ['execute'],
            startsAt: new Date(base - 1).toISOString(),
            endsAt: new Date(base + 86400000).toISOString(),
            policyVersion: 'native-live-sql-v1',
            status: 'active',
          },
        ],
      },
      now(),
    )
    const decisions = new AccessDecisionService({
        identity: {
          scope: async (_actor, selection) => ({
            profileId: selection.profileId,
            actorAllowed: true,
            admission: 'ready',
            authorizationVersion: 1,
            validUntil: new Date(base + 2000).toISOString(),
          }),
        },
        policy: {
          policy: async (_actor, selection) => ({
            state: 'available',
            actions: [selection.action],
            validUntil: new Date(base + 2000).toISOString(),
          }),
        },
        rights,
        clock: now,
        id: randomUUID,
        logger,
      }),
      live = new DrizzleLearningLiveLessonReader(current().db),
      authorization = new LearningLessonAuthorization({
        own: new LearningOwnIdentityService({
          clock: now,
          regular: {
            read: async () => {
              throw new Error('Study não consulta sessão adulta.')
            },
          },
        }),
        courses: new DrizzleCourseRepository(current().db),
        decisions,
        live,
        clock: now,
        recorded: {
          read: async () => {
            throw new Error('Vaga ao vivo não usa matrícula V1 gravada.')
          },
        },
        legacy: {
          requireById: async () => {
            throw new Error('A vaga não usa matrícula fictícia.')
          },
        },
        preview: {
          read: async () => {
            throw new Error('Perfil infantil não é prévia.')
          },
        },
      }),
      authorize = () =>
        authorization.lesson(
          { userId: c.profileId, accountId: c.scope.scope.actor.userId, privileged: false },
          { resolve: async () => c.scope },
          fixture.lessonId,
          'execute',
        )
    expect(await rejected(authorize)).toHaveProperty('code', 'ACCESS_DENIED')
    await current()
      .db.insert(liveCohorts)
      .values({
        id: cohortId,
        courseId: fixture.courseId,
        document: {
          id: cohortId,
          programId: '',
          title: 'Turma da prova',
          timeZone: 'America/Sao_Paulo',
          capacity: 1,
          accessDays: 1,
          teacherIds: [],
          status: 'open',
          createdAt: now().toISOString(),
          courseId: fixture.courseId,
        },
      })
    await current()
      .db.insert(liveSessions)
      .values({
        id: sessionId,
        cohortId,
        document: {
          id: sessionId,
          cohortId,
          order: 0,
          lessonId: fixture.lessonId,
          plan: {
            title: 'Encontro da prova',
            instructions: '',
            starterProjectId: null,
            materials: [],
          },
          startsAt: new Date(base - 1000).toISOString(),
          endsAt: new Date(base + 100).toISOString(),
          accessEndsAt: new Date(base + 200).toISOString(),
          occurrenceId: randomUUID(),
        },
      })
    await current()
      .db.insert(liveEnrollments)
      .values({
        id: enrollmentId,
        cohortId,
        accountId: c.creator,
        learnerId: c.profileId,
        status: 'active',
        document: {
          id: enrollmentId,
          cohortId,
          accountId: c.creator,
          learnerId: c.profileId,
          learnerName: 'Aprendiz da prova',
          status: 'active',
          source: 'manual',
          createdAt: now().toISOString(),
        },
      })
    const grantId = randomUUID()
    await current()
      .db.insert(liveAccessGrants)
      .values({
        id: grantId,
        enrollmentId,
        sessionId,
        startsAt: new Date(base - 1000),
        endsAt: new Date(base + 200),
      })
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: now() })
    const qualified = await authorize()
    expect(qualified.context.executionWindow?.validUntil).toBe(new Date(base + 200).toISOString())
    expect(
      await live.open({
        profileId: c.scope.scope.actor.userId,
        courseId: fixture.courseId,
        now: now(),
      }),
    ).toHaveLength(0)
    const failure = await failureWhileQuotaHeld(
      c.profileId,
      () =>
        new DrizzleLearningLessonStateRepository(current().db, now).savePosition(
          qualified.context,
          fixture.lessonId,
          10,
          { ...fixture.publication, modality: 'live' },
        ),
      async () => {
        time = base + 250
      },
    )
    expect(failure).toBeInstanceOf(LearningIdentityUnavailableError)
    expect(
      await current()
        .db.select()
        .from(lessonProgress)
        .where(eq(lessonProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    time = base
    await current()
      .db.update(liveAccessGrants)
      .set({ revokedAt: now() })
      .where(eq(liveAccessGrants.id, grantId))
    expect(await rejected(authorize)).toHaveProperty('code', 'ACCESS_DENIED')
    await current()
      .db.update(liveAccessGrants)
      .set({ revokedAt: null })
      .where(eq(liveAccessGrants.id, grantId))
    await current()
      .db.update(liveEnrollments)
      .set({ status: 'revoked' })
      .where(eq(liveEnrollments.id, enrollmentId))
    expect(await rejected(authorize)).toHaveProperty('code', 'ACCESS_DENIED')
  })

  test('Cena Viva retoma só a última montagem aprovada do perfil e da revisão, sem entrega intermediária', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      lessonId = randomUUID(),
      blockId = randomUUID(),
      chain = 'jogo-2d',
      initialProject = {
        formatVersion: 2,
        name: 'Exemplo',
        installedExtensions: [{ id: 'cena-viva' }],
      },
      repo = new DrizzleLearningLessonAssetsReader(current().db, clock),
      db = current().db,
      [previous] = await db.select().from(lessons).where(eq(lessons.id, fixture.lessonId))
    if (!previous) throw new Error('Aula inicial ausente')
    const section = {
      ...defaultLessonSection(fixture.sectionId, 'Monte o jogo', [fixture.blockId]),
      workspaceBlockId: fixture.blockId,
      completion: {
        version: 1 as const,
        blockIds: [],
        projectChecks: [
          {
            id: 'andar',
            label: 'Faça o gato andar',
            rule: { type: 'usesBlock' as const, blockType: 'sz_cv_andar' },
          },
        ],
      },
    }
    await db
      .update(lessonStructures)
      .set({ sections: [section] })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    await db
      .update(lessonBlocks)
      .set({
        content: {
          kind: 'studio',
          purpose: 'experiment',
          initialProject,
          chain,
          level: 'iniciante-2d',
          allowedModes: ['blocks'],
          allowBlocks: ['sz_cv_andar'],
          allowLevelReveal: false,
        },
      })
      .where(eq(lessonBlocks.id, fixture.blockId))
    await db.insert(lessons).values({
      id: lessonId,
      moduleId: previous.moduleId,
      courseId: fixture.courseId,
      slug: `jogo-${lessonId}`,
      title: 'Continuar jogo',
      sortOrder: 1,
      isPublished: true,
      createdAt: clock(),
      updatedAt: clock(),
    })
    await db.insert(lessonBlocks).values({
      id: blockId,
      lessonId,
      kind: 'studio',
      contentRevision: fixture.revision,
      sortOrder: 0,
      content: { kind: 'studio', initialProject, chain, purpose: 'submission' },
    })
    const publication = {
        ...fixture.publication,
        structureRevision: null,
        blocks: [
          { id: blockId, kind: 'studio' as const, revision: fixture.revision, sortOrder: 0 },
        ],
      },
      load = () => repo.carryover(c.scope, { lessonId, blockId, publication }, 'studio'),
      revision = sectionProgressRevision(section, {
        blocks: [{ id: fixture.blockId, contentRevision: fixture.revision }],
      }),
      evidence = (step: number, passed = true): typeof lessonEvidence.$inferInsert => ({
        id: randomUUID(),
        userId: c.profileId,
        accountId: c.creator,
        subjectKind: 'learner_profile',
        lessonId: fixture.lessonId,
        sectionId: fixture.sectionId,
        blockId: fixture.blockId,
        kind: 'section_project',
        revision,
        payload: { project: { formatVersion: 2, name: `Jogo ${step}` }, passed },
        createdAt: new Date(base + step),
      })
    await db.insert(learningLessonSubjects).values({
      subjectId: c.profileId,
      lessonId: fixture.lessonId,
      subjectKind: 'learner_profile',
      creatorAccountSnapshotId: c.creator,
      createdAt: clock(),
    })
    await db
      .insert(lessonEvidence)
      .values([
        { ...evidence(5), userId: randomUUID() },
        { ...evidence(6), revision: '3'.repeat(32) },
        evidence(4, false),
        { ...evidence(7), sectionId: randomUUID() },
      ])
    expect(await load()).toEqual({ project: null })
    await db.insert(lessonEvidence).values([evidence(1), evidence(2)])
    expect(await load()).toEqual({ project: { formatVersion: 2, name: 'Jogo 2' } })
    await db
      .update(lessonBlocks)
      .set({ contentRevision: 'a'.repeat(32) })
      .where(eq(lessonBlocks.id, fixture.blockId))
    expect(await load()).toEqual({ project: null })
    await db.insert(lessonEvidence).values({ ...evidence(8), accountId: randomUUID() })
    expect(await rejected(load)).toBeInstanceOf(LearningConflictError)
  })

  test('assets nativos qualificam cadeia, desenho e vitrine na mesma RR sem usar a conta autorizadora', async () => {
    const c = child(true),
      fixture = await submissionFixture('pinta'),
      lessonId = randomUUID(),
      blockId = randomUUID(),
      pintaId = randomUUID(),
      revision = 'b'.repeat(32),
      source = fixture.command(),
      repo = new DrizzleLearningLessonAssetsReader(current().db, clock),
      [previous] = await current().db.select().from(lessons).where(eq(lessons.id, fixture.lessonId))
    if (!previous) throw new Error('Aula anterior da prova ausente.')
    const sourceProject = source.project
    if (!sourceProject || typeof sourceProject !== 'object')
      throw new Error('A entrega sintética deve conter um objeto.')
    await current()
      .db.update(lessonBlocks)
      .set({
        content: {
          kind: 'pinta',
          initialAsset: null,
          chain: 'meu-projeto',
          artSlot: { name: 'personagem', replaces: 'hero' },
        },
      })
      .where(eq(lessonBlocks.id, fixture.blockId))
    await new DrizzleLearningSubmissionRepository(current().db, clock).save(
      c.scope,
      source,
      fixture.publication,
    )
    await current()
      .db.insert(lessons)
      .values({
        id: lessonId,
        moduleId: previous.moduleId,
        courseId: fixture.courseId,
        slug: `continua-${lessonId}`,
        title: 'Continuar projeto',
        sortOrder: 1,
        estimatedMinutes: 1,
        isPublished: true,
        createdAt: clock(),
        updatedAt: clock(),
      })
    await current()
      .db.insert(lessonBlocks)
      .values([
        {
          id: blockId,
          lessonId,
          kind: 'studio',
          contentRevision: revision,
          sortOrder: 0,
          content: {
            kind: 'studio',
            initialProject: null,
            artSlots: [{ name: 'personagem', mode: 'replace' }],
            showcase: { enabled: true, title: 'Minha vitrine', summary: 'Projeto completo' },
          },
        },
        {
          id: pintaId,
          lessonId,
          kind: 'pinta',
          contentRevision: revision,
          sortOrder: 1,
          content: { kind: 'pinta', initialAsset: null, chain: 'meu-projeto' },
        },
      ])
    const publication = {
        courseId: fixture.courseId,
        modality: 'recorded' as const,
        structureRevision: null,
        blocks: [
          { id: blockId, kind: 'studio' as const, revision, sortOrder: 0 },
          { id: pintaId, kind: 'pinta' as const, revision, sortOrder: 1 },
        ],
      },
      query = { lessonId, blockId, publication }
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    expect(
      await repo.carryover(withAnotherAuthorizer(c.scope), { ...query, blockId: pintaId }, 'pinta'),
    ).toEqual({ project: sourceProject })
    expect(await repo.artSlots(c.scope, query)).toMatchObject({
      slots: [{ name: 'personagem', replaces: 'hero', asset: sourceProject }],
    })
    expect(await repo.showcase(c.scope, query)).toMatchObject({ eligible: false })
    await new DrizzleLearningSubmissionRepository(current().db, clock).save(
      c.scope,
      { ...source, id: randomUUID(), lessonId, blockId, revision, project: sourceProject },
      publication,
    )
    expect(await repo.showcase(withAnotherAuthorizer(c.scope), query)).toMatchObject({
      eligible: true,
      title: 'Minha vitrine',
      summary: 'Projeto completo',
    })
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(2)
    await current()
      .db.update(studioSubmissions)
      .set({ accountId: c.scope.scope.actor.userId })
      .where(eq(studioSubmissions.blockId, fixture.blockId))
    expect(await rejected(() => repo.artSlots(c.scope, query))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      await rejected(() => repo.carryover(c.scope, { ...query, blockId: pintaId }, 'pinta')),
    ).toBeInstanceOf(LearningConflictError)
  })

  test('assets nativos não devolvem projeto após expiração dentro do SELECT de entregas', async () => {
    const c = child(),
      fixture = await submissionFixture(),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleLearningLessonAssetsReader(current().db, () => new Date(time)),
      holder = current().db.transaction(async (tx) => {
        await tx.execute(sql`lock table members.studio_submissions in access exclusive mode`)
        locked.resolve()
        await release.promise
      })
    await locked.promise
    const pending = rejectedOrNull(() =>
      repo.showcase(c.scope, {
        lessonId: fixture.lessonId,
        blockId: fixture.blockId,
        publication: fixture.publication,
      }),
    )
    try {
      await waitForDatabaseWait('relation')
      time = base + 2000
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
  })

  test.each([
    'conclusão',
    'quiz',
    'projeto',
    'entrega',
  ] as const)('prêmio atômico nativo de %s reverte o efeito e aceita retry uma única vez', async (effect) => {
    const c = child(true),
      fixture = await submissionFixture(),
      command = fixture.command(),
      repo = new DrizzleLearningSubmissionDeliveryRepository(current().db, clock),
      quiz = {
        kind: 'quiz' as const,
        passingScore: 100,
        questions: [
          {
            id: 'q',
            prompt: 'Qual?',
            choices: [
              { id: 'yes', label: 'Sim' },
              { id: 'no', label: 'Não' },
            ],
            correctChoiceIds: ['yes'],
          },
        ],
      },
      publication =
        effect === 'quiz'
          ? {
              ...fixture.publication,
              blocks: fixture.publication.blocks.map((row) => ({ ...row, kind: 'quiz' as const })),
            }
          : fixture.publication
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const [control] = await current().db.select().from(conversationSourceControls)
    if (control?.mode !== 'canonical')
      await activateEmptyConversationSourceFixture(current().db, clock)
    if (effect === 'quiz')
      await current()
        .db.update(lessonBlocks)
        .set({ kind: 'quiz', content: quiz })
        .where(eq(lessonBlocks.id, fixture.blockId))
    if (effect === 'entrega')
      await current()
        .db.update(lessonBlocks)
        .set({ content: { kind: 'studio', initialProject: null } })
        .where(eq(lessonBlocks.id, fixture.blockId))
    const execute = async () => {
      if (effect === 'conclusão')
        return new DrizzleLearningLessonStateRepository(current().db, clock).complete(
          c.scope,
          fixture.lessonId,
          publication,
        )
      if (effect === 'quiz') {
        const answers = { q: ['yes'] },
          grade = gradeQuizAttempt(quiz, answers)
        return new DrizzleLearningQuizAttemptRepository(current().db, clock).save(
          c.scope,
          {
            id: command.id,
            lessonId: fixture.lessonId,
            blockId: fixture.blockId,
            revision: fixture.revision,
            score: grade.score,
            passed: grade.passed,
            answers,
            cooldownMs: 0,
          },
          publication,
        )
      }
      if (effect === 'projeto')
        return new DrizzleLearningSectionProgressRepository(current().db, clock).save(
          c.scope,
          {
            ...fixture.input,
            records: fixture.input.records.map((row) => ({
              ...row,
              completedAt: null,
              projectPassed: true,
            })),
            evidence: {
              id: randomUUID(),
              kind: 'section_project',
              sectionId: fixture.sectionId,
              blockId: fixture.blockId,
              revision: 'f'.repeat(32),
              createdAt: clock().toISOString(),
              payload: {
                passed: true,
                results: [{ checkId: 'laco', passed: true, optional: false }],
              },
            },
          },
          publication,
        )
      return repo.deliver(
        c.scope,
        {
          ...command,
          project: { formatVersion: 2, files: {} },
          message: 'Recado privado da prova atômica',
          contentFingerprint: null,
          kind: 'studio',
        },
        publication,
      )
    }
    await current().db.execute(
      sql`create function members.test_atomic_learning_award() returns trigger language plpgsql as $$ begin raise exception 'atomic-learning-award-probe'; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_atomic_learning_award before insert on members.xp_events for each row execute function members.test_atomic_learning_award()`,
    )
    try {
      expect(await rejectedOrNull(execute)).toBeInstanceOf(Error)
      for (const table of [
        'lesson_evidence',
        'lesson_completions',
        'lesson_section_progress',
        'quiz_attempts',
        'studio_submissions',
      ]) {
        const rows = await current().db.execute(
          sql`select user_id from ${sql.identifier('members')}.${sql.identifier(table)} where user_id=${c.profileId}::uuid`,
        )
        expect(rows).toHaveLength(0)
      }
      expect(
        await current()
          .db.select()
          .from(learningConversationMessages)
          .where(eq(learningConversationMessages.authorId, c.profileId)),
      ).toHaveLength(0)
      expect(
        await current().db.select().from(xpEvents).where(eq(xpEvents.userId, c.profileId)),
      ).toHaveLength(0)
      expect(
        await current()
          .db.select()
          .from(gamificationProfiles)
          .where(eq(gamificationProfiles.userId, c.profileId)),
      ).toHaveLength(0)
    } finally {
      await current().db.execute(sql`drop trigger test_atomic_learning_award on members.xp_events`)
      await current().db.execute(sql`drop function members.test_atomic_learning_award()`)
    }
    await execute()
    const awarded = await current()
      .db.select()
      .from(xpEvents)
      .where(eq(xpEvents.userId, c.profileId))
    expect(awarded.length).toBeGreaterThan(0)
    await execute()
    expect(
      await current().db.select().from(xpEvents).where(eq(xpEvents.userId, c.profileId)),
    ).toHaveLength(awarded.length)
    expect(
      await current()
        .db.select()
        .from(gamificationProfiles)
        .where(eq(gamificationProfiles.userId, c.profileId)),
    ).toMatchObject(effect === 'entrega' ? [] : [{ accountId: c.creator }])
  })

  async function recordedAccessFixture(
    scope: ReturnType<typeof child>['scope'],
    courseId: string,
    version = () => scope.scope.authorizationVersion,
  ) {
    const catalogue = new DrizzleCourseRepository(current().db),
      course = await catalogue.findCourseById(courseId),
      entitlements = new DrizzleEntitlementRepository(current().db),
      journey = new DrizzleKidsJourneyRepository(current().db),
      financialOwner = randomUUID(),
      productId = randomUUID(),
      offerId = randomUUID(),
      familyId = scope.scope.verifiedActor.familyId
    if (!course || !familyId) throw new Error('A prova V1 exige curso e família reais da fixture.')
    // Explicit V2 protocol fixture; the real Auth producer is proved in the integrated probe.
    const materialized = await journey.initializeLearnerV2(
      learnerMaterializationV2Fixture({
        creatorAccountSnapshotId: scope.scope.identity.creatorAccountSnapshotId,
        learner: {
          profileId: scope.scope.identity.profileId,
          admission: 'pending',
          custody: { kind: 'family_account', familyId },
        },
      }),
    )
    if (!materialized) throw new Error('A fixture de acesso exige admissão V2 concluída.')
    await preferences().setPalette(scope, 'green')
    await entitlements.save(
      EntitlementAggregate.grant({
        id: randomUUID(),
        userId: financialOwner,
        productId,
        productKind: 'course',
        accessType: 'course',
        courseRef: course.slug,
        offerId,
        sourceKind: 'payment',
        sourceId: randomUUID(),
        grantedAt: clock(),
        expiresAt: new Date(base + 86400000),
        idempotencyKey: randomUUID(),
        snapshot: {
          offerId,
          offerSlug: course.slug,
          productId,
          sku: 'v1-prova',
          name: 'Matrícula V1 da prova',
          kind: 'course',
          accessType: 'course',
          courseRef: course.slug,
          fulfillment: null,
          resolvedAt: clock().toISOString(),
        },
      }),
    )
    // Só a fonte Auth é dublê de contrato. Origem comercial C é distinta do criador A e Study B.
    return new LearnerLegacyRecordedAccessService({
      origin: {
        read: async (request) => ({
          state: 'resolved',
          request,
          identity: scope.scope.identity,
          authorizationVersion: version(),
          family: { familyId, legacyAccountId: financialOwner },
          financialOrigin: { kind: 'family_legacy', familyId, accountId: financialOwner },
          checkedAt: clock().toISOString(),
          validUntil: new Date(base + 2000).toISOString(),
        }),
      },
      courses: catalogue,
      entitlements,
      kidsRegistry: { owners: (ids) => journey.listOwners(ids) },
      shadow: { observeRecordedCourse: () => {} },
      clock,
    })
  }

  async function nativeLiveProjectFixture() {
    const c = child(true),
      fixture = await studioBindingFixture(),
      cohortId = randomUUID(),
      sessionId = randomUUID(),
      occurrenceId = randomUUID(),
      workspaceId = randomUUID(),
      enrollmentId = randomUUID(),
      grantId = randomUUID(),
      deviceId = randomUUID(),
      project = StudioProjectDocumentSchema.parse({
        ...documentFixture('python', 'pro'),
        id: workspaceId,
        assets: [],
      }),
      baseline = studioLessonBaseline({
        blockId: fixture.blockId,
        lessonId: fixture.lessonId,
        courseId: fixture.courseId,
        configuration: { initialProject: project, pythonLevel: 2 },
      })
    await current()
      .db.update(courses)
      .set({ modality: 'live' })
      .where(eq(courses.id, fixture.courseId))
    await current()
      .db.update(lessonBlocks)
      .set({ content: { kind: 'studio', initialProject: project, pythonLevel: 2 } })
      .where(eq(lessonBlocks.id, fixture.blockId))
    await current()
      .db.insert(liveCohorts)
      .values({
        id: cohortId,
        courseId: fixture.courseId,
        document: {
          id: cohortId,
          programId: '',
          title: 'Turma nativa da prova',
          timeZone: 'America/Sao_Paulo',
          capacity: 1,
          accessDays: 1,
          teacherIds: [],
          status: 'open',
          createdAt: clock().toISOString(),
          courseId: fixture.courseId,
        },
      })
    await current()
      .db.insert(liveSessions)
      .values({
        id: sessionId,
        cohortId,
        document: {
          id: sessionId,
          cohortId,
          order: 0,
          lessonId: fixture.lessonId,
          plan: { title: 'Encontro', instructions: '', starterProjectId: null, materials: [] },
          startsAt: new Date(base - 1000).toISOString(),
          endsAt: new Date(base + 60000).toISOString(),
          accessEndsAt: new Date(base + 120000).toISOString(),
          occurrenceId,
        },
      })
    await current()
      .db.insert(liveOccurrences)
      .values({
        id: occurrenceId,
        cohortId,
        sessionId,
        document: {
          id: occurrenceId,
          sessionId,
          startsAt: new Date(base - 1000).toISOString(),
          endsAt: new Date(base + 60000).toISOString(),
          hardEndsAt: new Date(base + 120000).toISOString(),
          state: 'live',
          version: 1,
          speakingMode: 'open',
          chatEnabled: true,
          teachers: {},
          participants: [],
          messages: [],
          recording: { state: 'not_started', published: false, version: 0, storageKey: null },
        },
      })
    await current()
      .db.insert(liveEnrollments)
      .values({
        id: enrollmentId,
        cohortId,
        accountId: c.creator,
        learnerId: c.profileId,
        status: 'active',
        document: {
          id: enrollmentId,
          cohortId,
          accountId: c.creator,
          learnerId: c.profileId,
          learnerName: 'Aprendiz da prova',
          status: 'active',
          source: 'manual',
          createdAt: clock().toISOString(),
        },
      })
    await current()
      .db.insert(liveAccessGrants)
      .values({
        id: grantId,
        enrollmentId,
        sessionId,
        startsAt: new Date(base - 1000),
        endsAt: new Date(base + 1500),
      })
    await current()
      .db.insert(liveWorkspaces)
      .values({
        id: workspaceId,
        sessionId,
        learnerId: c.profileId,
        accountId: c.creator,
        revision: 1,
        writerEpoch: 2,
        writerId: c.profileId,
        writerDeviceId: deviceId,
        leaseExpiresAt: new Date(base + 1000),
        project,
        projectKey: `${fixture.courseId}:${fixture.blockId}`,
        lessonIds: [fixture.lessonId],
        updatedAt: clock(),
      })
    await current().db.insert(studioLessonBaselines).values(baseline)
    await current()
      .db.insert(studioLessonBindings)
      .values({
        subjectKind: 'learner_profile' as const,
        userId: c.profileId,
        accountId: c.creator,
        blockId: fixture.blockId,
        baselineId: baseline.id,
        workspaceId,
      })
    // Classificação explícita já qualificada da ligação histórica; GET não produz binding nem identidade.
    await current().db.insert(learningLessonSubjects).values({
      subjectId: c.profileId,
      lessonId: fixture.lessonId,
      subjectKind: 'learner_profile',
      creatorAccountSnapshotId: c.creator,
      createdAt: clock(),
    })
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    const input = {
      lessonId: fixture.lessonId,
      live: {
        context: {
          kind: 'live' as const,
          workspaceId,
          sessionId,
          blockId: fixture.blockId,
          deviceId,
          writerEpoch: 2,
        },
        expectedWorkspaceRevision: 1,
      },
      subject: studioRuntimeSubject(project),
    }
    return { ...fixture, c, input, baseline, workspaceId, grantId, enrollmentId, occurrenceId }
  }

  test('projeto ao vivo nativo lê autoria real com B/C, origem A cercada e UUID compartilhado, sem materializar', async () => {
    const fixture = await nativeLiveProjectFixture(),
      repo = new DrizzleLearningLiveProjectReader(current().db, clock)
    const first = await repo.read(fixture.c.scope, fixture.input)
    expect(first).toMatchObject({
      baselineId: fixture.baseline.id,
      validUntil: new Date(base + 1000).toISOString(),
      curation: { pythonLevel: 2 },
    })
    expect(await repo.read(withAnotherAuthorizer(fixture.c.scope), fixture.input)).toEqual(first)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, fixture.c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(liveWorkspaces)
        .where(eq(liveWorkspaces.id, fixture.workspaceId)),
    ).toMatchObject([{ revision: 1, writerEpoch: 2, accountId: fixture.c.creator }])
    for (const change of ['device', 'epoch', 'revision', 'session', 'subject'] as const) {
      const invalid = structuredClone(fixture.input)
      if (change === 'device') invalid.live.context.deviceId = randomUUID()
      if (change === 'epoch') invalid.live.context.writerEpoch++
      if (change === 'revision') invalid.live.expectedWorkspaceRevision++
      if (change === 'session') invalid.live.context.sessionId = randomUUID()
      if (change === 'subject') invalid.subject = { ...invalid.subject, id: randomUUID() }
      expect(await rejected(() => repo.read(fixture.c.scope, invalid))).toBeInstanceOf(Error)
    }
    await current()
      .db.update(liveAccessGrants)
      .set({ revokedAt: clock() })
      .where(eq(liveAccessGrants.id, fixture.grantId))
    expect(await rejected(() => repo.read(fixture.c.scope, fixture.input))).toHaveProperty(
      'code',
      'LIVE_ACCESS_DENIED',
    )
    await current()
      .db.update(liveAccessGrants)
      .set({ revokedAt: null })
      .where(eq(liveAccessGrants.id, fixture.grantId))
    await current()
      .db.delete(learningLessonSubjects)
      .where(
        and(
          eq(learningLessonSubjects.subjectId, fixture.c.profileId),
          eq(learningLessonSubjects.lessonId, fixture.lessonId),
        ),
      )
    expect(await rejected(() => repo.read(fixture.c.scope, fixture.input))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
  })

  test('projeto ao vivo nativo recusa lease vencida durante SELECT sem renovar prova Auth ou autoria', async () => {
    const fixture = await nativeLiveProjectFixture(),
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleLearningLiveProjectReader(current().db, () => new Date(time)),
      holder = current().db.transaction(async (tx) => {
        await tx.execute(sql`lock table members.live_occurrences in access exclusive mode`)
        locked.resolve()
        await release.promise
      })
    await locked.promise
    const pending = rejectedOrNull(() => repo.read(fixture.c.scope, fixture.input))
    try {
      await waitForDatabaseWait('relation')
      time = base + 1000
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
      expect(
        await current()
          .db.select()
          .from(liveWorkspaces)
          .where(eq(liveWorkspaces.id, fixture.workspaceId)),
      ).toMatchObject([{ leaseExpiresAt: new Date(base + 1000), revision: 1 }])
    } finally {
      release.resolve()
      await holder
      await pending
    }
  })

  test('composição E1 preserva matrícula V1 factual C e guarda navegação/resposta/tentativa na origem A com B e C', async () => {
    const c = child(),
      fixture = await nativeActivityFixture(),
      rights = new DrizzleAccessRightsRepository(current().db),
      source = { kind: 'purchase' as const, id: randomUUID(), version: 1 },
      beneficiary = { kind: 'profile' as const, profileId: c.profileId },
      logger = createLogger({ level: 'error' })
    await rights.applySource(
      {
        operationId: randomUUID(),
        expectedVersion: 0,
        source,
        beneficiary,
        profileCapacity: null,
        state: 'confirmed',
        grants: [
          {
            id: randomUUID(),
            source,
            beneficiary,
            resource: { kind: 'course', courseId: fixture.lesson.courseId },
            actions: ['execute', 'continue', 'read'],
            startsAt: new Date(base - 1000).toISOString(),
            endsAt: new Date(base + 86400000).toISOString(),
            policyVersion: 'native-execution-test-v1',
            status: 'active',
          },
        ],
      },
      clock(),
    )
    // Only Auth identity/policy are contract doubles here. Decision, license/audit, production
    // composition, course publication and every learning read/write are the real implementations.
    let authorizationVersion = 1
    const lifecycleFixture = new LearningEventLifecycleFixture(clock)
    lifecycleFixture.observe(c.scope)
    const rewardRepository = new DrizzleGamificationRepository(current().db, clock)
    const decisions = new AccessDecisionService({
        identity: {
          scope: async (_actor, selection) => ({
            profileId: selection.profileId,
            actorAllowed: true,
            admission: 'ready',
            authorizationVersion,
            validUntil: new Date(base + 2000).toISOString(),
          }),
        },
        policy: {
          policy: async (_actor, selection) => ({
            state: 'available',
            actions: [selection.action],
            validUntil: new Date(base + 2000).toISOString(),
          }),
        },
        rights,
        clock,
        id: randomUUID,
        logger,
      }),
      service = createLearningExecution({
        regular: {
          read: async () => {
            throw new Error('Study não consulta sessão adulta.')
          },
        },
        lifecycle: lifecycleFixture,
        recorded: await recordedAccessFixture(
          c.scope,
          fixture.courseId,
          () => authorizationVersion,
        ),
        db: current().db,
        clock,
        courses: new DrizzleCourseRepository(current().db),
        decisions,
        preview: {
          read: async () => {
            throw new Error('Fluxo infantil não chama prévia de equipe.')
          },
        },
        legacyAccess: {
          requireById: async () => {
            throw new Error('Licença positiva não inventa matrícula legada')
          },
        },
        sections: nativeSections(),
        content: new DrizzleLearningRepository(current().db),
        projectEvaluator: new SectionProgressionService(
          new DrizzleLearningRepository(current().db),
          new DrizzleProgressRepository(current().db),
          new DrizzleQuizAttemptRepository(current().db),
          new DrizzleStudioSubmissionRepository(current().db),
          clock,
          new DrizzleCertificateRepository(current().db),
          new DrizzleCreationsRepository(current().db),
          async (id) =>
            (await new DrizzleCourseRepository(current().db).findCourseById(id))?.modality ??
            'recorded',
        ),
      }),
      request = (scope: typeof c.scope) => ({
        actor: {
          userId: scope.scope.identity.profileId,
          accountId: scope.scope.actor.userId,
          privileged: false,
        },
        storage: { resolve: async () => scope },
      })
    await preferences().setPalette(c.scope, 'green')
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    await service.checkAction(request(c.scope), fixture.lessonId, fixture.sectionId, {
      operationId: randomUUID(),
      revision: fixture.input.structureRevision,
    })
    await service.navigate(request(c.scope), fixture.lessonId, fixture.activitySectionId)
    const command = {
      revision: fixture.attempt.revision,
      answers: fixture.attempt.answers,
      hintsUsed: 0,
      positionSeconds: null,
    }
    await service.save(request(c.scope), fixture.lessonId, fixture.activityId, command)
    const accepted = await service.attempt(
      request(withAnotherAuthorizer(c.scope)),
      fixture.lessonId,
      fixture.activityId,
      { ...command, id: randomUUID() },
    )
    expect(accepted.attempt.result.passed).toBe(true)
    expect(
      (
        await current()
          .db.select()
          .from(lessonNavigation)
          .where(eq(lessonNavigation.lessonId, fixture.lessonId))
      ).map((row) => row.accountId),
    ).toEqual([c.creator])
    expect(
      (
        await current()
          .db.select()
          .from(lessonBlockProgress)
          .where(eq(lessonBlockProgress.blockId, fixture.activityId))
      ).map((row) => row.accountId),
    ).toEqual([c.creator])
    expect(
      (
        await current()
          .db.select()
          .from(learningAttempts)
          .where(eq(learningAttempts.lessonId, fixture.lessonId))
      ).map((row) => row.accountId),
    ).toEqual([c.creator])
    const course = await new DrizzleCourseRepository(current().db).findCourseById(fixture.courseId)
    if (!course) throw new Error('Curso da prova ausente.')
    const resume = await service.position(request(c.scope), course.slug, fixture.lessonId, 7)
    expect(resume.positionSeconds).toBe(7)
    const completed = await service.complete(
      request(withAnotherAuthorizer(c.scope)),
      fixture.lessonId,
    )
    expect(completed.completedLessons).toBe(1)
    expect(completed.gamification?.xpAwarded).toBe(10)
    const replay = await service.complete(request(c.scope), fixture.lessonId)
    expect(replay.gamification?.xpAwarded).toBe(0)
    expect((await rewardRepository.getProfile(c.profileId, 'kids'))?.accountId).toBe(c.creator)
    const quizId = randomUUID()
    await current()
      .db.insert(lessonBlocks)
      .values({
        id: quizId,
        lessonId: fixture.lessonId,
        kind: 'quiz',
        sortOrder: 3,
        contentRevision: 'd'.repeat(32),
        content: {
          kind: 'quiz',
          passingScore: 100,
          questions: [
            {
              id: 'q1',
              prompt: 'Escolha',
              choices: [
                { id: 'yes', label: 'Sim' },
                { id: 'no', label: 'Não' },
              ],
              correctChoiceIds: ['yes'],
            },
          ],
        },
      })
    const [structure] = await current()
      .db.select()
      .from(lessonStructures)
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    if (!structure) throw new Error('Estrutura da prova ausente.')
    await current()
      .db.update(lessonStructures)
      .set({
        sections: structure.sections.map((section) =>
          section.id === fixture.activitySectionId
            ? { ...section, blockIds: [...section.blockIds, quizId] }
            : section,
        ),
      })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    const quizOperation = randomUUID(),
      wrong = { q1: ['no'] },
      failed = await service.quiz(
        request(c.scope),
        fixture.lessonId,
        quizId,
        wrong,
        quizOperation,
        'd'.repeat(32),
      ),
      repeated = await service.quiz(
        request(c.scope),
        fixture.lessonId,
        quizId,
        wrong,
        quizOperation,
        'd'.repeat(32),
      )
    expect(failed.passed).toBe(false)
    expect(repeated.attemptsCount).toBe(1)
    expect(
      await rejected(() =>
        service.quiz(
          request(c.scope),
          fixture.lessonId,
          quizId,
          { q1: ['yes'] },
          quizOperation,
          'd'.repeat(32),
        ),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        service.quiz(
          request(c.scope),
          fixture.lessonId,
          quizId,
          wrong,
          randomUUID(),
          'd'.repeat(32),
        ),
      ),
    ).toHaveProperty('code', 'QUIZ_COOLDOWN')
    await current()
      .db.update(lessonBlocks)
      .set({ contentRevision: 'e'.repeat(32) })
      .where(eq(lessonBlocks.id, quizId))
    for (const revision of ['d'.repeat(32), 'e'.repeat(32)])
      expect(
        await rejected(() =>
          service.quiz(request(c.scope), fixture.lessonId, quizId, wrong, quizOperation, revision),
        ),
      ).toBeInstanceOf(LearningConflictError)
    expect(
      (await current().db.select().from(quizAttempts).where(eq(quizAttempts.id, quizOperation)))
        .length,
    ).toBe(1)
    const workspaceId = randomUUID(),
      projectSectionId = randomUUID(),
      project = {
        formatVersion: 2,
        name: 'Projeto com laço',
        files: {},
        ir: {
          version: 2,
          html: [],
          css: [],
          extensions: [],
          behavior: {
            molds: [],
            start: [],
            events: [],
            loops: [{ type: 'repeat', times: { type: 'num', value: 3 }, body: [] }],
          },
        },
      }
    await current()
      .db.insert(lessonBlocks)
      .values({
        id: workspaceId,
        lessonId: fixture.lessonId,
        kind: 'studio',
        sortOrder: 4,
        contentRevision: 'f'.repeat(32),
        content: { kind: 'studio', initialProject: project },
      })
    const [beforeProject] = await current()
      .db.select()
      .from(lessonStructures)
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    if (!beforeProject) throw new Error('Estrutura de projetos da prova ausente.')
    await current()
      .db.update(lessonStructures)
      .set({
        sections: [
          ...beforeProject.sections,
          {
            ...defaultLessonSection(projectSectionId, 'Use um laço', []),
            intent: 'application',
            workspaceBlockId: workspaceId,
            completion: {
              version: 1,
              blockIds: [],
              projectChecks: [{ id: 'laco', label: 'Use um laço', rule: { type: 'usesLoop' } }],
            },
          },
        ],
      })
      .where(eq(lessonStructures.lessonId, fixture.lessonId))
    const checkedProject = await service.projectCheck(
      request(c.scope),
      fixture.lessonId,
      projectSectionId,
      beforeProject.revision,
      project,
      {},
    )
    expect(checkedProject).toMatchObject({ passed: true, results: [{ id: 'laco', passed: true }] })
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(
          and(
            eq(lessonEvidence.lessonId, fixture.lessonId),
            eq(lessonEvidence.kind, 'section_project'),
          ),
        ),
    ).toMatchObject([{ userId: c.profileId, accountId: c.creator, sectionId: projectSectionId }])
    const factual = await service.showcaseSource(request(c.scope), {
      actor: {
        kind: 'learner_profile',
        actor: c.scope.scope.actor,
        sessionExpiresAt: new Date(base + 700).toISOString(),
      },
      lessonId: fixture.lessonId,
      blockId: workspaceId,
    })
    expect(factual.validUntil).toBe(new Date(base + 700).toISOString())
    expect(factual.identity).toEqual(c.scope.scope.identity)
    authorizationVersion = 2
    expect(
      await rejected(() =>
        service.save(request(c.scope), fixture.lessonId, fixture.activityId, command),
      ),
    ).toBeInstanceOf(LearningIdentityUnavailableError)
  })

  test('pipeline nativo bloqueia atividade futura, corrige resposta no servidor e mantém progresso entre autorizadores', async () => {
    const c = child(),
      fixture = await nativeActivityFixture()
    const command = {
      revision: fixture.attempt.revision,
      answers: fixture.attempt.answers,
      hintsUsed: 0,
      positionSeconds: null,
    }
    expect(
      await rejected(() =>
        fixture.service.save(c.scope, fixture.lesson, fixture.activityId, command),
      ),
    ).toBeInstanceOf(SectionLockedError)
    await preferences().setPalette(c.scope, 'green')
    await nativeSections().checkAction(c.scope, fixture.lesson, {
      id: randomUUID(),
      sectionId: fixture.sectionId,
      revision: fixture.input.structureRevision,
    })
    await fixture.service.navigate(c.scope, fixture.lesson, fixture.activitySectionId.toUpperCase())
    const saved = await fixture.service.save(
      c.scope,
      fixture.lesson,
      fixture.activityId.toUpperCase(),
      command,
    )
    expect(saved.result).toBeNull()
    const attemptCommand = { ...command, id: randomUUID() }
    const accepted = await fixture.service.attempt(
      c.scope,
      fixture.lesson,
      fixture.activityId,
      attemptCommand,
    )
    expect(accepted.attempt.result.passed).toBe(true)
    expect(
      accepted.sectionProgress?.sections.find((section) => section.id === fixture.activitySectionId)
        ?.status,
    ).toBe('completed')
    const replay = await fixture.service.attempt(
      withAnotherAuthorizer(c.scope),
      fixture.lesson,
      fixture.activityId,
      attemptCommand,
    )
    expect(replay.attempt).toEqual(accepted.attempt)
    const state = await fixture.service.read(withAnotherAuthorizer(c.scope), fixture.lesson)
    expect(state.progress.sectionId).toBe(fixture.activitySectionId)
    expect(
      state.progress.blocks.find((block) => block.blockId === fixture.activityId)?.result?.passed,
    ).toBe(true)
    expect(
      await current()
        .db.select()
        .from(learningAttempts)
        .where(eq(learningAttempts.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
    const [row] = await current()
      .db.select()
      .from(lessonBlockProgress)
      .where(eq(lessonBlockProgress.blockId, fixture.activityId))
    expect(row?.accountId).toBe(c.creator)
  })

  test.each([
    'modality',
    'structure',
    'unpublished',
    'moved',
    'course-draft',
    'other-block',
  ] as const)('pipeline nativo recusa publicação alterada em %s entre a guarda e a escrita', async (change) => {
    const c = child(),
      fixture = await nativeActivityFixture(),
      other = await sectionFixture()
    await current()
      .db.update(courses)
      .set({ modality: 'live' })
      .where(eq(courses.id, fixture.courseId))
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${c.profileId}`},0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = fixture.service
      .save(c.scope, fixture.lesson, fixture.activityId, {
        revision: fixture.attempt.revision,
        answers: fixture.attempt.answers,
        hintsUsed: 0,
        positionSeconds: null,
      })
      .then(
        () => null,
        (cause) => cause,
      )
    try {
      await waitForDatabaseWait()
      if (change === 'modality')
        await current()
          .db.update(courses)
          .set({ modality: 'recorded' })
          .where(eq(courses.id, fixture.courseId))
      if (change === 'course-draft')
        await current()
          .db.update(courses)
          .set({ status: 'draft' })
          .where(eq(courses.id, fixture.courseId))
      if (change === 'other-block')
        await current()
          .db.update(lessonBlocks)
          .set({ contentRevision: 'e'.repeat(32) })
          .where(eq(lessonBlocks.id, fixture.videoId))
      if (change === 'structure')
        await current()
          .db.update(lessonStructures)
          .set({ revision: randomUUID() })
          .where(eq(lessonStructures.lessonId, fixture.lessonId))
      if (change === 'unpublished')
        await current()
          .db.update(lessons)
          .set({ isPublished: false })
          .where(eq(lessons.id, fixture.lessonId))
      if (change === 'moved')
        await current()
          .db.update(lessons)
          .set({ courseId: other.courseId })
          .where(eq(lessons.id, fixture.lessonId))
      release.resolve()
      expect(await pending).toBeInstanceOf(
        change === 'unpublished'
          ? LessonNotFoundError
          : change === 'course-draft'
            ? CourseNotFoundError
            : LearningConflictError,
      )
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect(
      await current()
        .db.select()
        .from(lessonBlockProgress)
        .where(eq(lessonBlockProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test.each([
    'save',
    'attempt',
  ] as const)('pipeline nativo %s desfaz efeito ao vencer a janela durante INSERT sem aceitar mutação do pedido', async (method) => {
    let time = base
    const c = child(),
      fixture = await nativeActivityFixture(() => new Date(time)),
      lock = 'storage-test:native-activity-expiry'
    const context = {
      ...c.scope,
      scope: { ...c.scope.scope, validUntil: new Date(base + 1000).toISOString() },
    }
    await current()
      .db.update(courses)
      .set({ modality: 'live' })
      .where(eq(courses.id, fixture.courseId))
    const command = {
      id: randomUUID(),
      revision: fixture.attempt.revision,
      answers: { ...fixture.attempt.answers },
      hintsUsed: 0,
      positionSeconds: null,
    }
    await current().db.execute(
      sql`create function members.test_block_native_activity() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:native-activity-expiry',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_native_activity before insert on members.lesson_block_progress for each row execute function members.test_block_native_activity()`,
    )
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = fixture.service[method](
      context,
      fixture.lesson,
      fixture.activityId,
      command,
    ).then(
      () => null,
      (cause) => cause,
    )
    try {
      await waitForDatabaseWait()
      time = base + 1001
      context.scope.validUntil = new Date(base + 2000).toISOString()
      command.answers.checkpoint = 'no'
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_native_activity on members.lesson_block_progress`,
      )
      await current().db.execute(sql`drop function members.test_block_native_activity()`)
    }
    expect(
      await current()
        .db.select()
        .from(lessonBlockProgress)
        .where(eq(lessonBlockProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningAttempts)
        .where(eq(learningAttempts.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  test.each([
    'action',
    'settle',
  ] as const)('pipeline nativo %s revalida curso publicado antes de gravar a conclusão da seção', async (method) => {
    const c = child(),
      fixture = await nativeActivityFixture()
    if (method === 'action') await preferences().setPalette(c.scope, 'green')
    else {
      await current()
        .db.update(lessonStructures)
        .set({
          sections: [
            {
              ...defaultLessonSection(fixture.sectionId, 'Vídeo', [fixture.videoId]),
              completion: { version: 1, blockIds: [fixture.videoId] },
            },
          ],
        })
        .where(eq(lessonStructures.lessonId, fixture.lessonId))
      await new DrizzleLearningActivityRepository(current().db, clock).save(
        c.scope,
        {
          lessonId: fixture.lessonId,
          progress: {
            ...fixture.progress,
            answers: { videoDuration: 100, videoRanges: ['0:100'] },
            positionSeconds: 100,
          },
        },
        fixture.publication,
      )
    }
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${c.profileId}`},0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const service = nativeSections()
    const pending = (
      method === 'action'
        ? service.checkAction(c.scope, fixture.lesson, {
            id: randomUUID(),
            sectionId: fixture.sectionId,
            revision: fixture.input.structureRevision,
          })
        : service.read(c.scope, fixture.lesson)
    ).then(
      () => null,
      (cause) => cause,
    )
    try {
      await waitForDatabaseWait()
      await current()
        .db.update(courses)
        .set({ status: 'draft' })
        .where(eq(courses.id, fixture.courseId))
      release.resolve()
      expect(await pending).toBeInstanceOf(CourseNotFoundError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test.each([
    'rascunho',
    'navegação',
  ] as const)('%s: sinal de confirmação tardia só depois do COMMIT, nunca em rollback', async (operacao) => {
    for (const confirmado of [false, true]) {
      const { scope } = child()
      const fixture = await activityFixture()
      const db = current().db
      let agora = base
      const atrasado = new Proxy(db, {
        get(target, property, receiver) {
          if (property !== 'transaction') return Reflect.get(target, property, receiver)
          return async (
            work: Parameters<typeof db.transaction>[0],
            options: Parameters<typeof db.transaction>[1],
          ) => {
            const result = await target.transaction(async (tx) => {
              const value = await work(tx)
              if (!confirmado) throw new LearningIdentityUnavailableError()
              return value
            }, options)
            agora += 3000
            return result
          }
        },
      })
      const repo = new DrizzleLearningActivityRepository(atrasado, () => new Date(agora))
      const error = await rejected(() =>
        operacao === 'navegação'
          ? repo.navigate(scope, fixture.lessonId, fixture.sectionId, false, fixture.publication)
          : repo.save(
              scope,
              { lessonId: fixture.lessonId, progress: fixture.progress },
              fixture.publication,
            ),
      )
      expect(error).toBeInstanceOf(LearningIdentityUnavailableError)
      expect(error instanceof LearningProgressConfirmationExpiredError).toBe(
        confirmado && operacao === 'rascunho',
      )
      expect(error instanceof LearningNavigationConfirmationExpiredError).toBe(
        confirmado && operacao === 'navegação',
      )
      const salvo = await new DrizzleLearningActivityRepository(db, clock).read(
        scope,
        fixture.lessonId,
      )
      if (operacao === 'navegação') {
        expect(salvo.sectionId).toBe(confirmado ? fixture.sectionId : null)
        continue
      }
      expect(salvo.blocks.some((b) => b.blockId === fixture.videoId)).toBe(confirmado)
      if (confirmado)
        expect(salvo.blocks.find((b) => b.blockId === fixture.videoId)?.updatedAt).toBe(
          fixture.progress.updatedAt,
        )
    }
  })

  test('navegação, vídeo, materiais e tentativas mantêm origem A com autores B/C e login A cercado', async () => {
    const c = child(),
      fixture = await activityFixture(),
      repo = new DrizzleLearningActivityRepository(current().db, clock)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    await repo.navigate(c.scope, fixture.lessonId, fixture.sectionId, false, fixture.publication)
    const next = withAnotherAuthorizer(c.scope)
    await Promise.all([
      repo.save(
        c.scope,
        { lessonId: fixture.lessonId, progress: fixture.progress },
        fixture.publication,
      ),
      repo.save(
        next,
        {
          lessonId: fixture.lessonId,
          progress: {
            ...fixture.progress,
            answers: { videoDuration: 100, videoRanges: ['45:90'] },
          },
        },
        fixture.publication,
      ),
    ])
    await Promise.all(
      ['one', 'two'].map((itemId) =>
        repo.download(
          next,
          {
            lessonId: fixture.lessonId,
            blockId: fixture.materialId,
            revision: 'b'.repeat(32),
            itemId,
            at: clock(),
          },
          fixture.publication,
        ),
      ),
    )
    await Promise.all([
      repo.attempt(c.scope, fixture.lessonId, fixture.attempt, fixture.publication),
      repo.attempt(next, fixture.lessonId, fixture.attempt, fixture.publication),
    ])
    const result = await repo.read(next, fixture.lessonId)
    expect(result.sectionId).toBe(fixture.sectionId)
    expect(
      result.blocks.find((block) => block.blockId === fixture.videoId)?.answers.videoRanges,
    ).toEqual(['0:90'])
    const downloaded = result.blocks.find((block) => block.blockId === fixture.materialId)?.answers
      .downloadedMaterialItemIds
    expect(Array.isArray(downloaded) ? [...downloaded].sort() : downloaded).toEqual(['one', 'two'])
    expect(result.blocks.find((block) => block.blockId === fixture.activityId)).toMatchObject({
      attemptsCount: 1,
      result: { passed: true },
    })
    expect(await repo.attempts(next, fixture.lessonId)).toHaveLength(1)
    expect(await repo.findAttempt(next, fixture.lessonId, fixture.attempt.id)).toMatchObject({
      id: fixture.attempt.id,
    })
    expect(
      (
        await current()
          .db.select()
          .from(lessonNavigation)
          .where(eq(lessonNavigation.lessonId, fixture.lessonId))
      )[0]?.accountId,
    ).toBe(c.creator)
    expect(
      (
        await current()
          .db.select()
          .from(learningAttempts)
          .where(eq(learningAttempts.lessonId, fixture.lessonId))
      )[0]?.accountId,
    ).toBe(c.creator)
    expect(
      (
        await current()
          .db.select()
          .from(lessonBlockProgress)
          .where(eq(lessonBlockProgress.lessonId, fixture.lessonId))
      ).every((row) => row.accountId === c.creator),
    ).toBe(true)
  })

  test('atividade adulta e infantil com UUID igual permanecem separadas e não adotam aula reclassificada', async () => {
    const c = child(true),
      kids = await activityFixture(),
      adult = await activityFixture('adult'),
      repo = new DrizzleLearningActivityRepository(current().db, clock),
      account = { kind: 'adult_account' as const, accountId: c.creator }
    await repo.save(c.scope, { lessonId: kids.lessonId, progress: kids.progress }, kids.publication)
    await repo.save(
      account,
      {
        lessonId: adult.lessonId,
        progress: { ...adult.progress, positionSeconds: 12 },
      },
      adult.publication,
    )
    expect((await repo.read(c.scope, kids.lessonId)).blocks[0]?.positionSeconds).toBe(45)
    expect((await repo.read(account, adult.lessonId)).blocks[0]?.positionSeconds).toBe(12)
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, kids.courseId))
    expect(await rejected(() => repo.read(account, kids.lessonId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      await rejected(() =>
        repo.save(account, { lessonId: kids.lessonId, progress: kids.progress }, kids.publication),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })

  test('tentativa de outra aula não é encontrada nem reutilizada como recibo de nova tentativa', async () => {
    const c = child(),
      first = await activityFixture(),
      second = await activityFixture(),
      repo = new DrizzleLearningActivityRepository(current().db, clock)
    await repo.attempt(c.scope, first.lessonId, first.attempt, first.publication)
    expect(await repo.findAttempt(c.scope, second.lessonId, first.attempt.id)).toBeNull()
    expect(
      await rejected(() =>
        repo.attempt(
          c.scope,
          second.lessonId,
          { ...second.attempt, id: first.attempt.id },
          second.publication,
        ),
      ),
    ).toBeInstanceOf(LessonNotFoundError)
    expect(await repo.attempts(c.scope, second.lessonId)).toEqual([])
    expect((await repo.read(c.scope, second.lessonId)).blocks).toEqual([])
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.lessonId, second.lessonId)),
    ).toHaveLength(0)
  })

  test('evidência usa o namespace e não devolve IDs de proveniência na visão da aplicação', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      sections = new DrizzleLearningSectionProgressRepository(current().db, clock),
      repo = new DrizzleLearningActivityRepository(current().db, clock)
    await sections.save(c.scope, fixture.input, fixture.publication)
    const evidenceId = fixture.input.evidence?.id
    if (!evidenceId) throw new Error('Fixture sem evidência.')
    expect(await repo.evidence(c.scope, fixture.lessonId)).toHaveLength(1)
    const item = await repo.findEvidence(c.scope, fixture.lessonId, evidenceId)
    expect(item).toMatchObject({ id: evidenceId, kind: 'platform_action' })
    expect(item).not.toHaveProperty('accountId')
    expect(item).not.toHaveProperty('userId')
  })

  test('CAS da cena e revisão atual continuam obrigatórios na persistência por sujeito', async () => {
    const c = child(),
      fixture = await activityFixture(),
      repo = new DrizzleLearningActivityRepository(current().db, clock)
    const progress = { ...fixture.progress, answers: { sceneSequence: 1 } }
    await repo.save(
      c.scope,
      {
        lessonId: fixture.lessonId,
        progress,
        expectedExperienceSequence: null,
      },
      fixture.publication,
    )
    expect(
      await rejected(() =>
        repo.save(
          c.scope,
          {
            lessonId: fixture.lessonId,
            progress: { ...progress, answers: { sceneSequence: 2 } },
            expectedExperienceSequence: 0,
          },
          fixture.publication,
        ),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await rejected(() =>
        repo.save(
          c.scope,
          {
            lessonId: fixture.lessonId,
            progress: { ...progress, revision: 'stale' },
          },
          fixture.publication,
        ),
      ),
    ).toBeInstanceOf(LearningConflictError)
    expect((await repo.read(c.scope, fixture.lessonId)).blocks[0]?.answers.sceneSequence).toBe(1)
  })

  test('dois alunos na mesma aula não aguardam a escrita individual um do outro', async () => {
    const first = child(),
      second = child(),
      fixture = await activityFixture(),
      repo = new DrizzleLearningActivityRepository(current().db, clock),
      lock = 'storage-test:first-learner-block'
    await current().db.execute(
      sql`create function members.test_block_first_learner() returns trigger language plpgsql as $$ begin if NEW.user_id::text=TG_ARGV[0] then perform pg_advisory_xact_lock(hashtextextended('storage-test:first-learner-block',0)); end if; return NEW; end $$`,
    )
    // The only literal is a UUID generated by this owned disposable fixture.
    await current().db.execute(
      sql`create trigger test_block_first_learner before insert on members.lesson_block_progress for each row execute function members.test_block_first_learner(${sql.raw(`'${first.profileId}'`)})`,
    )
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = repo
      .save(
        first.scope,
        { lessonId: fixture.lessonId, progress: fixture.progress },
        fixture.publication,
      )
      .then(
        () => null,
        (e) => e,
      )
    const secondScope = {
      ...second.scope,
      scope: { ...second.scope.scope, validUntil: new Date(base + 800).toISOString() },
    }
    try {
      await waitForDatabaseWait()
      expect(
        await rejectedOrNull(() =>
          repo.save(
            secondScope,
            { lessonId: fixture.lessonId, progress: fixture.progress },
            fixture.publication,
          ),
        ),
      ).toBeNull()
      expect((await repo.read(secondScope, fixture.lessonId)).blocks).toHaveLength(1)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_first_learner on members.lesson_block_progress`,
      )
      await current().db.execute(sql`drop function members.test_block_first_learner()`)
    }
    expect(await pending).toBeNull()
  })

  test('progresso e evidência usam a origem A, preservam a criança após cerca A e isolam adulto com UUID igual', async () => {
    const c = child(true),
      kids = await sectionFixture(),
      adult = await sectionFixture('adult'),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    await repo.save({ kind: 'adult_account', accountId: c.creator }, adult.input, adult.publication)
    expect(
      await repo.read({ kind: 'adult_account', accountId: c.creator }, adult.lessonId),
    ).toHaveLength(1)
    await current()
      .db.insert(accountDeletionFences)
      .values({ accountId: c.creator, createdAt: clock() })
    await repo.save(c.scope, kids.input, kids.publication)
    const nextScope = withAnotherAuthorizer(c.scope)
    expect(await repo.read(nextScope, kids.lessonId)).toHaveLength(1)
    expect(
      (
        await current()
          .db.select()
          .from(lessonEvidence)
          .where(eq(lessonEvidence.lessonId, kids.lessonId))
      )[0]?.accountId,
    ).toBe(c.creator)
    expect(
      await rejected(() =>
        repo.save({ kind: 'adult_account', accountId: c.creator }, adult.input, adult.publication),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await current()
      .db.update(canonicalLearnerProfiles)
      .set({ deletedAt: clock() })
      .where(eq(canonicalLearnerProfiles.profileId, c.profileId))
    expect(await rejected(() => repo.save(nextScope, kids.input, kids.publication))).toBeInstanceOf(
      LearnerProfileConflictError,
    )
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, adult.lessonId)),
    ).toHaveLength(1)
  })

  test('Escola de Pais: a primeira aula mantém a gamificação e não adota fatos legados', async () => {
    const db = current().db
    const progress = new DrizzleLearningSectionProgressRepository(db, clock)
    const gamification = new DrizzleNativeOwnGamificationRepository(db, clock, {
      observeTools() {},
      observeRecordedCourse() {},
    })
    for (const fresh of [true, false]) {
      const accountId = randomUUID()
      const actor = {
        kind: 'adult_account' as const,
        accountId,
        sessionId: randomUUID(),
        sessionExpiresAt: new Date(base + 60000).toISOString(),
      }
      const source = currentLearningActorFixture({
        kind: 'adult_account',
        accountId,
        role: 'customer',
        clock,
        deliveryActor: actor,
        authCreatedAtUTC6: '2026-10-01T12:00:00.654321Z',
      })
      const prepare = parentLessonAdmission(db, { resolve: async () => source }, clock)
      const course = await sectionFixture('kids', 'parents')
      const stats = () => gamification.me(LearningCreationContext.capture(source, clock))
      expect(await stats()).toBeDefined()
      if (fresh) {
        expect(
          await rejected(() => prepare({ ...actor, sessionId: randomUUID() }, () => base)),
        ).toBeInstanceOf(LearningIdentityUnavailableError)
        await Promise.all([prepare(actor, () => base), prepare(actor, () => base)])
      }
      await progress.save({ kind: 'adult_account', accountId }, course.input, course.publication)
      await prepare(actor, () => base)
      if (fresh) expect(await stats()).toBeDefined()
      else expect(await rejected(stats)).toBeInstanceOf(CreationSubjectGenerationConflictError)
    }
  })

  test('público da aula e proveniência divergentes são recusados sem evidência ou conclusão novas', async () => {
    const c = child(),
      kids = await sectionFixture(),
      adult = await sectionFixture('adult'),
      parents = await sectionFixture('kids', 'parents'),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    expect(await rejected(() => repo.save(c.scope, adult.input, adult.publication))).toBeInstanceOf(
      ForbiddenError,
    )
    expect(await rejected(() => repo.read(c.scope, parents.lessonId))).toBeInstanceOf(
      ForbiddenError,
    )
    expect(
      await rejected(() =>
        repo.save({ kind: 'adult_account', accountId: c.profileId }, kids.input, kids.publication),
      ),
    ).toBeInstanceOf(ForbiddenError)
    await repo.save(
      { kind: 'adult_account', accountId: c.creator },
      parents.input,
      parents.publication,
    )
    expect(
      await repo.read({ kind: 'adult_account', accountId: c.creator }, parents.lessonId),
    ).toHaveLength(1)
    await current()
      .db.insert(lessonSectionProgress)
      .values({
        subjectKind: 'learner_profile' as const,
        userId: c.profileId,
        accountId: randomUUID(),
        lessonId: kids.lessonId,
        sectionId: kids.sectionId,
        revision: 'f'.repeat(32),
        projectPassed: false,
        completedAt: null,
      })
    expect(await rejected(() => repo.read(c.scope, kids.lessonId))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(await rejected(() => repo.save(c.scope, kids.input, kids.publication))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, kids.lessonId)),
    ).toHaveLength(0)
  })

  test('editar o catálogo depois da conclusão não reclassifica progresso infantil como adulto com mesmo UUID', async () => {
    const c = child(true),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    await repo.save(c.scope, fixture.input, fixture.publication)
    await current()
      .db.update(courses)
      .set({ audience: 'adult' })
      .where(eq(courses.id, fixture.courseId))
    expect(
      await rejected(() =>
        repo.read({ kind: 'adult_account', accountId: c.creator }, fixture.lessonId),
      ),
    ).toBeInstanceOf(LearningConflictError)
  })

  test.each([
    'navigation',
    'completion',
    'watched',
  ] as const)('fato legado isolado de %s não é classificado pelo catálogo ou UUID', async (kind) => {
    const c = child(true),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    expect(await repo.read(c.scope, fixture.lessonId)).toEqual([])
    if (kind === 'navigation')
      await new DrizzleLearningRepository(current().db).saveNavigation(
        { userId: c.profileId, accountId: c.creator, subjectKind: 'learner_profile' },
        fixture.lessonId,
        fixture.sectionId,
      )
    if (kind === 'completion')
      await current()
        .db.insert(lessonCompletions)
        .values({
          id: randomUUID(),
          subjectKind: 'learner_profile' as const,
          userId: c.profileId,
          lessonId: fixture.lessonId,
          courseId: fixture.courseId,
          completedAt: clock(),
        })
    if (kind === 'watched')
      await current()
        .db.insert(lessonProgress)
        .values({
          id: randomUUID(),
          subjectKind: 'learner_profile' as const,
          userId: c.profileId,
          lessonId: fixture.lessonId,
          courseId: fixture.courseId,
          positionSeconds: 20,
          updatedAt: clock(),
        })
    expect(await rejected(() => repo.read(c.scope, fixture.lessonId))).toBeInstanceOf(
      LearningSubjectClassificationRequiredError,
    )
    expect(
      await rejected(() => repo.save(c.scope, fixture.input, fixture.publication)),
    ).toBeInstanceOf(LearningSubjectClassificationRequiredError)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test('excluir aula preserva namespace do histórico que não tem FK para o catálogo', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    await repo.save(c.scope, fixture.input, fixture.publication)
    await current().db.delete(lessons).where(eq(lessons.id, fixture.lessonId))
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
  })

  test('binding existente não esconde divergência posterior na proveniência do progresso', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    await repo.save(c.scope, fixture.input, fixture.publication)
    await current()
      .db.update(lessonSectionProgress)
      .set({ accountId: randomUUID() })
      .where(eq(lessonSectionProgress.lessonId, fixture.lessonId))
    expect(await rejected(() => repo.read(c.scope, fixture.lessonId))).toBeInstanceOf(
      LearningConflictError,
    )
    expect(
      await rejected(() => repo.save(c.scope, fixture.input, fixture.publication)),
    ).toBeInstanceOf(LearningConflictError)
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(1)
  })

  test('navegação de outro aluno compartilha a leitura da aula e espera a edição do catálogo', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningRepository(current().db)
    const navigate = () =>
      repo.saveNavigation(
        { userId: c.profileId, accountId: c.creator, subjectKind: 'learner_profile' },
        fixture.lessonId,
        fixture.sectionId,
      )
    const db = current().db
    await db.transaction(async (tx) => {
      await lockLessonStructureForLearning(tx, fixture.lessonId)
      // A espera limitada evita que uma regressão deixe as duas transações travadas.
      expect(
        await Promise.race([navigate().then(() => true), Bun.sleep(2000).then(() => false)]),
      ).toBe(true)
    })
    let pending: Promise<void> | undefined
    await db.transaction(async (tx) => {
      await lockLessonStructure(tx, fixture.lessonId)
      pending = navigate()
      await waitForDatabaseWait()
    })
    await pending
  })

  test('salvar progresso e editar aula obedecem à mesma ordem advisory antes da linha da aula', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      repo = new DrizzleLearningSectionProgressRepository(current().db, clock)
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const admin = current()
      .db.transaction(async (tx) => {
        await tx.execute(sql`set local lock_timeout='400ms'`)
        await lockLessonStructure(tx, fixture.lessonId)
        locked.resolve()
        await release.promise
        await tx
          .update(lessons)
          .set({ title: 'Título atualizado' })
          .where(eq(lessons.id, fixture.lessonId))
      })
      .then(
        () => null,
        (e) => e,
      )
    await locked.promise
    const pending = repo.save(c.scope, fixture.input, fixture.publication).then(
      () => null,
      (e) => e,
    )
    try {
      await waitForDatabaseWait()
      release.resolve()
      expect(await admin).toBeNull()
      expect(await pending).toBeNull()
    } finally {
      release.resolve()
      await admin
      await pending
    }
    expect(await repo.read(c.scope, fixture.lessonId)).toHaveLength(1)
  })

  test('prazo vencido durante INSERT da evidência desfaz evidência, conclusão e classificação', async () => {
    const c = child(),
      fixture = await sectionFixture(),
      lock = 'storage-test:section-evidence-insert'
    let time = base
    const repo = new DrizzleLearningSectionProgressRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_block_section_evidence() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:section-evidence-insert',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_block_section_evidence before insert on members.lesson_evidence for each row execute function members.test_block_section_evidence()`,
    )
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = repo.save(c.scope, fixture.input, fixture.publication).then(
      () => null,
      (e) => e,
    )
    try {
      await waitForDatabaseWait()
      time = base + 2000
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_block_section_evidence on members.lesson_evidence`,
      )
      await current().db.execute(sql`drop function members.test_block_section_evidence()`)
    }
    expect(
      await current()
        .db.select()
        .from(lessonEvidence)
        .where(eq(lessonEvidence.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(lessonSectionProgress)
        .where(eq(lessonSectionProgress.lessonId, fixture.lessonId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningLessonSubjects)
        .where(eq(learningLessonSubjects.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test.each([
    'owner_lock',
    'insert',
  ] as const)('prazo vencido durante %s desfaz preferência e classificação', async (stage) => {
    const c = child(),
      context = {
        ...c.scope,
        scope: { ...c.scope.scope, validUntil: new Date(base + 1000).toISOString() },
      }
    let time = base
    const repo = new DrizzleLearningPreferencesRepository(current().db, () => new Date(time))
    const lock =
      stage === 'insert' ? 'storage-test:preference-insert' : `members-account:${c.creator}`
    if (stage === 'insert') {
      await current().db.execute(
        sql`create function members.test_block_preference_insert() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:preference-insert',0)); return NEW; end $$`,
      )
      await current().db.execute(
        sql`create trigger test_block_preference_insert before insert on members.learning_preferences for each row execute function members.test_block_preference_insert()`,
      )
    }
    const locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${lock},0))`)
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = repo.setPalette(context, 'green').then(
      () => null,
      (e) => e,
    )
    try {
      await waitForDatabaseWait()
      // Caller mutation after the await must not extend the captured proof or replace origin.
      context.scope.validUntil = new Date(base + 2000).toISOString()
      context.scope.identity = { ...context.scope.identity, creatorAccountSnapshotId: randomUUID() }
      time = base + 1001
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      if (stage === 'insert') {
        await current().db.execute(
          sql`drop trigger test_block_preference_insert on members.learning_preferences`,
        )
        await current().db.execute(sql`drop function members.test_block_preference_insert()`)
      }
    }
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, c.profileId)),
    ).toHaveLength(0)
  })

  test.each([
    'adult_account',
    'learner_profile',
  ] as const)('janela comercial %s vence durante INSERT sem renovar Auth ou conservar efeito', async (kind) => {
    const c = child(),
      accountId = randomUUID(),
      context: AccountSessionLearningStorageContext = {
        ...(kind === 'adult_account' ? { kind, accountId } : c.scope),
        executionWindow: {
          checkedAt: new Date(base).toISOString(),
          validUntil: new Date(base + 100).toISOString(),
        },
      },
      subjectId = kind === 'adult_account' ? accountId : c.profileId,
      locked = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let time = base
    const repo = new DrizzleLearningPreferencesRepository(current().db, () => new Date(time))
    await current().db.execute(
      sql`create function members.test_commercial_window() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(hashtextextended('storage-test:commercial-window',0)); return NEW; end $$`,
    )
    await current().db.execute(
      sql`create trigger test_commercial_window before insert on members.learning_preferences for each row execute function members.test_commercial_window()`,
    )
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('storage-test:commercial-window',0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const pending = rejectedOrNull(() => repo.setPalette(context, 'green'))
    try {
      await waitForDatabaseWait()
      // Auth itself still has 1.8 seconds; the independent purchased period has ended.
      time = base + 200
      release.resolve()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
      await current().db.execute(
        sql`drop trigger test_commercial_window on members.learning_preferences`,
      )
      await current().db.execute(sql`drop function members.test_commercial_window()`)
    }
    expect(
      await current()
        .db.select()
        .from(learningPreferences)
        .where(eq(learningPreferences.subjectId, subjectId)),
    ).toHaveLength(0)
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })

  test('timeout real segue o prazo restante e retorna indisponibilidade', async () => {
    const c = child(),
      release = Promise.withResolvers<void>(),
      locked = Promise.withResolvers<void>()
    const holder = current().db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${c.creator}`},0))`,
      )
      locked.resolve()
      await release.promise
    })
    await locked.promise
    const start = Date.now(),
      context = {
        ...c.scope,
        scope: {
          ...c.scope.scope,
          checkedAt: new Date(start).toISOString(),
          validUntil: new Date(start + 800).toISOString(),
        },
      }
    const pending = new DrizzleLearningPreferencesRepository(current().db, () => new Date())
      .setPalette(context, 'green')
      .then(
        () => null,
        (e) => e,
      )
    try {
      await waitForDatabaseWait()
      expect(await pending).toBeInstanceOf(LearningIdentityUnavailableError)
    } finally {
      release.resolve()
      await holder
      await pending
    }
    expect(
      await current()
        .db.select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, c.profileId)),
    ).toHaveLength(0)
  })
})
