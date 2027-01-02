import {
  type AdultRemovalPeerReceipt,
  AdultRemovalPeerReceiptSchema,
  type AdultRemovalPeerRecord,
  AdultRemovalPeerRecordSchema,
  type AdultRemovalPeerRequest,
  AdultRemovalPeerRequestSchema,
  canonicalAdultRemovalPeerRecord,
  canonicalAdultRemovalPeerRequest,
} from '@sistemazero/core/account-removal/peer'
import { AdultRemovalPurposeRequestSchema } from '@sistemazero/core/account-removal/purpose'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, inArray, isNull, ne, notExists, or, type SQL, sql } from 'drizzle-orm'
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core'
import { AdultRemovalPeerConflictError } from '../../../domain/account-removal/peer-errors'
import { AdultRemovalPurposeUnavailableError } from '../../../domain/account-removal/purpose-source'
import { DemoPrivatePendingError } from '../../../domain/activity-demos/private-errors'
import type {
  AdultRemovalPeerPurposeWindow,
  AdultRemovalPeerRepository,
} from '../../../domain/ports/adult-removal-peer.port'
import { eraseActivityDemoLedgersOn } from './activity-demo-erasure'
import { DrizzleActivityDemoPrivateRepository } from './activity-demo-private.repository'
import { assertAdultContactArtifacts, eraseAdultLegacyContacts } from './adult-contact-erasure'
import { readAdultCreationInventory } from './adult-removal-creation-inventory'
import { eraseAdultConversationsInTransaction } from './conversation-adult-erasure.repository'
import { eraseCanonicalSubjectCreationsOn } from './creation-subject-erasure'
import type { Database } from './db'
import { DrizzlePensaProjectRepository } from './pensa-project.repository'
import { lockPensaAccount } from './pensa-reservations'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  activityGuardianDemoRevisions,
  activityGuardianDemos,
  adultCourseHomeIdeas,
  adultCourseNextSteps,
  adultCoursePlans,
  adultCourseTools,
  adultCrisisEntries,
  adultCrisisPhotos,
  adultCrisisProfiles,
  adultCrisisReminders,
  adultJourneyGrants,
  adultJourneyReached,
  adultPlanDays,
  adultProfiles,
  adultRemovalPeerReceipts,
  adultStudioBuilderProjectDeletions,
  avatarConfigs,
  avatarInventory,
  certificatesIssued,
  coinEvents,
  courseRatings,
  creationInventoryFloors,
  creations,
  creatorJourneyCourseGrants,
  gamificationProfiles,
  inviteGiftInviters,
  leagueMembership,
  learningAttempts,
  learningConversations,
  learningCourseRatings,
  learningLessonSubjects,
  learningPreferences,
  learningSavedCourses,
  lessonBlockProgress,
  lessonCompletions,
  lessonEvidence,
  lessonNavigation,
  lessonProgress,
  lessonSectionProgress,
  masteryAwards,
  masterySubmissions,
  missionClaims,
  moradaHouses,
  pedagogicalCreationEvents,
  pensaBoards,
  pensaProjects,
  pintaCausalObjects,
  pintaCausalUnits,
  quizAttempts,
  roomInventory,
  roomState,
  studioAiRuns,
  studioBlockGrants,
  studioBuilderJobs,
  studioSealedHeads,
  studioSealedObjects,
  studioStudentTestRuns,
  studioSubmissions,
  teacherThreads,
  userBadges,
  xpEvents,
} from './schema'

export const MEMBERS_ADULT_NAMESPACE_POLICY = 'members-adult-namespace-v12'

type Step = { key: string; table: PgTable; where: (accountId: string) => SQL | undefined }

/**
 * Namespace adulto no Members. Só apaga fatos classificados historicamente:
 * tabelas exclusivas de adulto, audience da própria linha e binding adult_account por aula.
 * Não usa catálogo ou criador para inferir namespace. O perfil de UUID igual fica preservado;
 * registros sem classificação são contados para revisão, sem receber sujeito inventado.
 */
function adultLessons(accountId: string) {
  return sql`(select ${learningLessonSubjects.lessonId} from ${learningLessonSubjects}
    where ${learningLessonSubjects.subjectId}=${accountId}
    and ${learningLessonSubjects.subjectKind}='adult_account')`
}
const byLesson =
  (kind: AnyPgColumn, user: AnyPgColumn, lesson: AnyPgColumn, origin: AnyPgColumn | null) =>
  (accountId: string) =>
    and(
      // Jornada única (J2b-2): o perfil de UUID igual na mesma aula guarda os próprios fatos.
      eq(kind, 'adult_account'),
      eq(user, accountId),
      inArray(lesson, adultLessons(accountId)),
      origin ? eq(origin, accountId) : undefined,
    )
const adultAudience = (user: AnyPgColumn, audience: AnyPgColumn) => (accountId: string) =>
  and(eq(user, accountId), eq(audience, 'adult'))

const LESSON_FACTS: {
  key: string
  table: PgTable
  /** Jornada única (J2b-2): só os fatos do tipo adulto saem com a conta. */
  kind: AnyPgColumn
  user: AnyPgColumn
  lesson: AnyPgColumn
  origin: AnyPgColumn | null
}[] = [
  {
    key: 'lesson_navigation',
    table: lessonNavigation,
    kind: lessonNavigation.subjectKind,
    user: lessonNavigation.userId,
    lesson: lessonNavigation.lessonId,
    origin: lessonNavigation.accountId,
  },
  {
    key: 'lesson_section_progress',
    table: lessonSectionProgress,
    kind: lessonSectionProgress.subjectKind,
    user: lessonSectionProgress.userId,
    lesson: lessonSectionProgress.lessonId,
    origin: lessonSectionProgress.accountId,
  },
  {
    key: 'lesson_block_progress',
    table: lessonBlockProgress,
    kind: lessonBlockProgress.subjectKind,
    user: lessonBlockProgress.userId,
    lesson: lessonBlockProgress.lessonId,
    origin: lessonBlockProgress.accountId,
  },
  {
    key: 'learning_attempts',
    table: learningAttempts,
    kind: learningAttempts.subjectKind,
    user: learningAttempts.userId,
    lesson: learningAttempts.lessonId,
    origin: learningAttempts.accountId,
  },
  {
    key: 'lesson_evidence',
    table: lessonEvidence,
    kind: lessonEvidence.subjectKind,
    user: lessonEvidence.userId,
    lesson: lessonEvidence.lessonId,
    origin: lessonEvidence.accountId,
  },
  {
    key: 'lesson_completions',
    table: lessonCompletions,
    kind: lessonCompletions.subjectKind,
    user: lessonCompletions.userId,
    lesson: lessonCompletions.lessonId,
    origin: null,
  },
  {
    key: 'lesson_progress',
    table: lessonProgress,
    kind: lessonProgress.subjectKind,
    user: lessonProgress.userId,
    lesson: lessonProgress.lessonId,
    origin: null,
  },
  {
    key: 'quiz_attempts',
    table: quizAttempts,
    kind: quizAttempts.subjectKind,
    user: quizAttempts.userId,
    lesson: quizAttempts.lessonId,
    origin: null,
  },
  {
    key: 'studio_submissions',
    table: studioSubmissions,
    kind: studioSubmissions.subjectKind,
    user: studioSubmissions.userId,
    lesson: studioSubmissions.lessonId,
    origin: studioSubmissions.accountId,
  },
]

// Ordem respeita as FKs: submissões de maestria levam revisões/selos em cascata.
const DELETE_STEPS: Step[] = [
  { key: 'adult_profiles', table: adultProfiles, where: (a) => eq(adultProfiles.userId, a) },
  // v11 (29/12/2026, MP-47): o primeiro nome de quem convidou, guardado com o presente do convite,
  // sai com a conta de quem convidou e com a conta que recebeu o presente.
  {
    key: 'invite_gift_inviters',
    table: inviteGiftInviters,
    where: (a) => or(eq(inviteGiftInviters.inviterAccountId, a), eq(inviteGiftInviters.userId, a)),
  },
  // v6: as avaliações de curso do próprio adulto (sujeito adulto); a da criança de UUID igual fica.
  {
    key: 'course_ratings',
    table: courseRatings,
    where: (a) => and(eq(courseRatings.userId, a), eq(courseRatings.subjectKind, 'adult_account')),
  },
  {
    key: 'adult_journey_grants',
    table: adultJourneyGrants,
    where: (a) => eq(adultJourneyGrants.userId, a),
  },
  {
    key: 'adult_journey_reached',
    table: adultJourneyReached,
    where: (a) => eq(adultJourneyReached.userId, a),
  },
  {
    key: 'adult_studio_builder_project_deletions',
    table: adultStudioBuilderProjectDeletions,
    where: (a) => eq(adultStudioBuilderProjectDeletions.userId, a),
  },
  {
    key: 'studio_student_test_runs',
    table: studioStudentTestRuns,
    where: (a) =>
      and(
        eq(studioStudentTestRuns.subjectKind, 'adult_account'),
        eq(studioStudentTestRuns.subjectId, a),
      ),
  },
  {
    key: 'pedagogical_creation_events',
    table: pedagogicalCreationEvents,
    where: (a) =>
      and(
        eq(pedagogicalCreationEvents.subjectKind, 'adult_account'),
        eq(pedagogicalCreationEvents.subjectId, a),
      ),
  },
  {
    key: 'pensa_boards',
    table: pensaBoards,
    where: (a) => and(eq(pensaBoards.subjectKind, 'adult_account'), eq(pensaBoards.subjectId, a)),
  },
  {
    key: 'learning_preferences',
    table: learningPreferences,
    where: (a) =>
      and(
        eq(learningPreferences.subjectKind, 'adult_account'),
        eq(learningPreferences.subjectId, a),
      ),
  },
  {
    key: 'learning_course_ratings',
    table: learningCourseRatings,
    where: (a) =>
      and(
        eq(learningCourseRatings.subjectKind, 'adult_account'),
        eq(learningCourseRatings.subjectId, a),
        eq(learningCourseRatings.creatorAccountSnapshotId, a),
      ),
  },
  // "Minha lista" do adulto: marcador privado, só o namespace adulto exato.
  {
    key: 'learning_saved_courses',
    table: learningSavedCourses,
    where: (a) =>
      and(
        eq(learningSavedCourses.subjectKind, 'adult_account'),
        eq(learningSavedCourses.subjectId, a),
        eq(learningSavedCourses.creatorAccountSnapshotId, a),
      ),
  },
  // O próximo passo do adulto (Realizador, 12/12/2026): só a conta adulta, por curso.
  {
    key: 'adult_course_next_steps',
    table: adultCourseNextSteps,
    where: (a) => eq(adultCourseNextSteps.accountId, a),
  },
  // A ideia para casa do adulto (Mesa da família, lote 4, 16/12/2026): só a conta adulta.
  {
    key: 'adult_crisis_entries',
    table: adultCrisisEntries,
    where: (a) => eq(adultCrisisEntries.accountId, a),
  },
  {
    key: 'adult_crisis_photos',
    table: adultCrisisPhotos,
    where: (a) => eq(adultCrisisPhotos.accountId, a),
  },
  {
    key: 'adult_crisis_reminders',
    table: adultCrisisReminders,
    where: (a) => eq(adultCrisisReminders.accountId, a),
  },
  {
    key: 'adult_crisis_profiles',
    table: adultCrisisProfiles,
    where: (a) => eq(adultCrisisProfiles.accountId, a),
  },
  {
    key: 'adult_plan_days',
    table: adultPlanDays,
    where: (a) => eq(adultPlanDays.accountId, a),
  },
  {
    key: 'adult_course_plans',
    table: adultCoursePlans,
    where: (a) => eq(adultCoursePlans.accountId, a),
  },
  {
    key: 'adult_course_tools',
    table: adultCourseTools,
    where: (a) => eq(adultCourseTools.accountId, a),
  },
  {
    key: 'adult_course_home_ideas',
    table: adultCourseHomeIdeas,
    where: (a) => eq(adultCourseHomeIdeas.accountId, a),
  },
  // "Experimentar como adulto": a demonstração é só do adulto (as revisões antes, pela FK).
  {
    key: 'activity_guardian_demo_revisions',
    table: activityGuardianDemoRevisions,
    where: (a) =>
      inArray(
        activityGuardianDemoRevisions.demoId,
        sql`(select ${activityGuardianDemos.id} from ${activityGuardianDemos} where ${activityGuardianDemos.accountId} = ${a})`,
      ),
  },
  {
    key: 'activity_guardian_demos',
    table: activityGuardianDemos,
    where: (a) => eq(activityGuardianDemos.accountId, a),
  },
  {
    key: 'certificates_issued',
    table: certificatesIssued,
    where: (a) =>
      and(
        eq(certificatesIssued.userId, a),
        eq(certificatesIssued.subjectKind, 'adult_account'),
        eq(certificatesIssued.accountId, a),
      ),
  },
  {
    key: 'mastery_awards',
    table: masteryAwards,
    where: adultAudience(masteryAwards.userId, masteryAwards.audience),
  },
  {
    key: 'mastery_submissions',
    table: masterySubmissions,
    where: adultAudience(masterySubmissions.userId, masterySubmissions.audience),
  },
  {
    key: 'creator_journey_course_grants',
    table: creatorJourneyCourseGrants,
    where: adultAudience(creatorJourneyCourseGrants.userId, creatorJourneyCourseGrants.audience),
  },
  { key: 'xp_events', table: xpEvents, where: adultAudience(xpEvents.userId, xpEvents.audience) },
  {
    key: 'coin_events',
    table: coinEvents,
    where: adultAudience(coinEvents.userId, coinEvents.audience),
  },
  {
    key: 'user_badges',
    table: userBadges,
    where: adultAudience(userBadges.userId, userBadges.audience),
  },
  {
    key: 'mission_claims',
    table: missionClaims,
    where: adultAudience(missionClaims.userId, missionClaims.audience),
  },
  {
    key: 'league_membership',
    table: leagueMembership,
    where: adultAudience(leagueMembership.userId, leagueMembership.audience),
  },
  {
    key: 'studio_block_grants',
    table: studioBlockGrants,
    where: adultAudience(studioBlockGrants.userId, studioBlockGrants.audience),
  },
  {
    key: 'avatar_inventory',
    table: avatarInventory,
    where: adultAudience(avatarInventory.userId, avatarInventory.audience),
  },
  {
    key: 'avatar_configs',
    table: avatarConfigs,
    where: adultAudience(avatarConfigs.userId, avatarConfigs.audience),
  },
  {
    key: 'room_inventory',
    table: roomInventory,
    where: adultAudience(roomInventory.userId, roomInventory.audience),
  },
  {
    key: 'room_state',
    table: roomState,
    where: adultAudience(roomState.userId, roomState.audience),
  },
  {
    key: 'morada_houses',
    table: moradaHouses,
    where: adultAudience(moradaHouses.userId, moradaHouses.audience),
  },
  {
    key: 'gamification_profiles',
    table: gamificationProfiles,
    where: adultAudience(gamificationProfiles.userId, gamificationProfiles.audience),
  },
  ...LESSON_FACTS.map((step) => ({
    key: step.key,
    table: step.table,
    where: byLesson(step.kind, step.user, step.lesson, step.origin),
  })),
]

/**
 * Adultos com arquivos no armazenamento ou histórico sob controle próprio (conversas pausadas,
 * Pensa compartilhado): só CONTA. Apagar exige limpeza de objetos e revisão própria (046003).
 * Desde a política v6, as criações do adulto (V1 e canônicas) saem antes desta contagem, pelo
 * apagamento de um sujeito; as chaves continuam aqui (o contrato exige todas) e contam zero, salvo
 * linha que o apagamento não cobre.
 */
const RETAINED_STEPS: Step[] = [
  ...LESSON_FACTS.map((step) => ({
    key: `ambiguous_${step.key}`,
    table: step.table,
    where: (a: string) =>
      and(
        eq(step.user, a),
        // Jornada única (J2b-2): ambíguo é o fato sem vínculo DO PRÓPRIO TIPO na aula. Conta o
        // fato sem vínculo de qualquer tipo (o tipo dele veio da heurística da 0243) e o fato
        // adulto numa aula com vínculo só de perfil; o fato do perfil com vínculo de perfil é dele.
        notExists(sql`(select 1 from ${learningLessonSubjects}
          where ${and(eq(learningLessonSubjects.subjectId, a), eq(learningLessonSubjects.lessonId, step.lesson), sql`${learningLessonSubjects.subjectKind} = ${step.kind}`, step.origin ? eq(learningLessonSubjects.creatorAccountSnapshotId, step.origin) : undefined)})`),
      ),
  })),
  {
    key: 'ambiguous_certificates_issued',
    table: certificatesIssued,
    where: (a) =>
      and(
        eq(certificatesIssued.userId, a),
        or(
          isNull(certificatesIssued.subjectKind),
          and(
            eq(certificatesIssued.subjectKind, 'adult_account'),
            ne(certificatesIssued.accountId, a),
          ),
        ),
      ),
  },
  {
    key: 'ambiguous_course_ratings',
    table: courseRatings,
    // v6: só a avaliação do sujeito adulto (o tipo é obrigatório desde a J2b-2). A do perfil de
    // UUID igual é da criança e não trava; a do adulto já saiu em DELETE_STEPS.
    where: (a) => and(eq(courseRatings.userId, a), eq(courseRatings.subjectKind, 'adult_account')),
  },
  {
    key: 'adult_namespace_bindings',
    table: learningLessonSubjects,
    where: (a) =>
      and(
        eq(learningLessonSubjects.subjectId, a),
        eq(learningLessonSubjects.subjectKind, 'adult_account'),
      ),
  },
  {
    key: 'creations',
    table: creations,
    where: adultAudience(creations.userId, creations.audience),
  },
  {
    key: 'creation_inventory_floors',
    table: creationInventoryFloors,
    where: adultAudience(creationInventoryFloors.userId, creationInventoryFloors.audience),
  },
  {
    key: 'studio_sealed_heads',
    table: studioSealedHeads,
    where: adultAudience(studioSealedHeads.userId, studioSealedHeads.audience),
  },
  {
    key: 'studio_sealed_objects',
    table: studioSealedObjects,
    where: adultAudience(studioSealedObjects.userId, studioSealedObjects.audience),
  },
  {
    key: 'pinta_causal_units',
    table: pintaCausalUnits,
    where: adultAudience(pintaCausalUnits.userId, pintaCausalUnits.audience),
  },
  {
    key: 'pinta_causal_objects',
    table: pintaCausalObjects,
    where: adultAudience(pintaCausalObjects.userId, pintaCausalObjects.audience),
  },
  {
    key: 'pensa_projects',
    table: pensaProjects,
    where: adultAudience(pensaProjects.userId, pensaProjects.audience),
  },
  {
    key: 'studio_builder_jobs',
    table: studioBuilderJobs,
    where: adultAudience(studioBuilderJobs.userId, studioBuilderJobs.audience),
  },
  {
    key: 'studio_ai_runs',
    table: studioAiRuns,
    where: adultAudience(studioAiRuns.userId, studioAiRuns.audience),
  },
  {
    key: 'teacher_threads',
    table: teacherThreads,
    where: adultAudience(teacherThreads.userId, teacherThreads.audience),
  },
  {
    key: 'learning_conversations',
    table: learningConversations,
    where: (a) =>
      and(
        eq(learningConversations.subjectKind, 'adult_account'),
        eq(learningConversations.subjectId, a),
      ),
  },
]

function receiptOf(row: typeof adultRemovalPeerReceipts.$inferSelect): AdultRemovalPeerReceipt {
  const record = AdultRemovalPeerRecordSchema.parse(row.record),
    receiptHash = sha256Hex(canonicalAdultRemovalPeerRecord(record))
  if (
    receiptHash !== row.receiptHash ||
    record.requestHash !== row.requestHash ||
    record.requestHash !== sha256Hex(canonicalAdultRemovalPeerRequest(record.command)) ||
    record.command.operationId !== row.operationId ||
    record.command.target.accountId !== row.targetAccountId ||
    record.command.expectedPurposeHash !== row.purposeHash ||
    record.completedAt !== row.completedAt.toISOString()
  )
    throw new Error('Recibo da remoção adulta corrompido.')
  return AdultRemovalPeerReceiptSchema.parse({
    namespace: record.command.namespace,
    operationId: record.command.operationId,
    target: record.command.target,
    state: 'peer_purged',
    purposeHash: record.command.expectedPurposeHash,
    policy: record.policy,
    receiptHash,
    completedAt: record.completedAt,
    deleted: record.deleted,
    retained: record.retained,
    ...(record.privateCleanup ? { privateCleanup: record.privateCleanup } : {}),
  })
}

export class DrizzleAdultRemovalPeerRepository implements AdultRemovalPeerRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async purge(input: AdultRemovalPeerRequest, purpose: AdultRemovalPeerPurposeWindow) {
    const purposeRequest = AdultRemovalPurposeRequestSchema.parse(purpose.request),
      purposeHash = purpose.purposeHash,
      originalAssert = purpose.assertCurrent,
      purposeCheckedAt = purpose.checkedAt,
      purposeValidUntil = purpose.validUntil,
      checkedAt = Date.parse(purposeCheckedAt),
      validUntil = Date.parse(purposeValidUntil)
    const assertPurposeCurrent = () => {
      const current = originalAssert()
      if (
        !Number.isFinite(checkedAt) ||
        !Number.isFinite(validUntil) ||
        validUntil <= checkedAt ||
        validUntil > checkedAt + 2000 ||
        current < checkedAt ||
        current >= validUntil
      )
        throw new AdultRemovalPurposeUnavailableError()
      return current
    }
    assertPurposeCurrent()
    const command = AdultRemovalPeerRequestSchema.parse(input)
    if (
      command.namespace !== 'members' ||
      purposeRequest.operationId !== command.operationId ||
      purposeRequest.target.accountId !== command.target.accountId ||
      purposeHash !== command.expectedPurposeHash
    )
      throw new AdultRemovalPeerConflictError()
    const requestHash = sha256Hex(canonicalAdultRemovalPeerRequest(command)),
      accountId = command.target.accountId
    const privateObjects = new DrizzleActivityDemoPrivateRepository(this.db, this.clock)
    const result = await withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        const budget = async () => {
          const remaining = Math.max(1, validUntil - assertPurposeCurrent())
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
          assertPurposeCurrent()
        }
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-peer:${command.operationId}`},0))`,
        )
        // Collective journey capture takes SHARE here before source-table locks.
        // Acquire its conflicting barrier before account/data locks to avoid a lock cycle.
        await budget()
        await tx.execute(sql`lock table ${adultRemovalPeerReceipts} in row exclusive mode`)
        // Same order as native storage writers. The receipt fences only adult_account;
        // historical creator A and a learner whose UUID equals A remain separate subjects.
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${accountId}`},0))`,
        )
        // A trava de uso da IA da conta, logo depois da conta (a ordem dos escritores do Pensa e da
        // exclusão da criança): o Pensa e o uso da IA do adulto saem nesta transação (v6).
        await budget()
        await lockPensaAccount(tx, accountId)
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${accountId}`},0))`,
        )
        const [previous] = await tx
          .select()
          .from(adultRemovalPeerReceipts)
          .where(eq(adultRemovalPeerReceipts.operationId, command.operationId))
        if (previous) {
          if (previous.requestHash !== requestHash) throw new AdultRemovalPeerConflictError()
          assertPurposeCurrent()
          const receipt = receiptOf(previous)
          assertPurposeCurrent()
          return receipt
        }
        const pending = await privateObjects.readOperation(tx, command.operationId, budget)
        if (pending) {
          if (
            pending.requestHash !== requestHash ||
            pending.accountId !== accountId ||
            pending.kind !== 'adult_removal'
          )
            throw new AdultRemovalPeerConflictError()
          const privateCleanup = await privateObjects.cleanupReceipt(
            tx,
            command.operationId,
            budget,
          )
          if (!privateCleanup) {
            await budget()
            await tx.execute(sql`set constraints all immediate`)
            await budget()
            return null
          }
          if (!pending.sqlRecord) throw new AdultRemovalPeerConflictError()
          const record = AdultRemovalPeerRecordSchema.parse({
              ...pending.sqlRecord,
              privateCleanup,
            }),
            receiptHash = sha256Hex(canonicalAdultRemovalPeerRecord(record))
          await budget()
          const [stored] = await tx
            .insert(adultRemovalPeerReceipts)
            .values({
              operationId: command.operationId,
              targetAccountId: accountId,
              purposeHash: command.expectedPurposeHash,
              requestHash,
              record,
              receiptHash,
              completedAt: new Date(record.completedAt),
            })
            .returning()
          if (!stored) throw new AdultRemovalPeerConflictError()
          await budget()
          await tx.execute(sql`set constraints all immediate`)
          await budget()
          return receiptOf(stored)
        }
        await privateObjects.retireInTransaction(
          tx,
          {
            operationId: command.operationId,
            accountId,
            kind: 'adult_removal',
            requestHash,
          },
          budget,
        )
        // The original Auth purpose must survive every effect and the durable receipt.
        assertPurposeCurrent()
        await tx.execute(
          sql`select set_config('statement_timeout',${`${Math.max(1, validUntil - assertPurposeCurrent())}ms`},true)`,
        )
        const conversationEffects = await eraseAdultConversationsInTransaction(
          tx,
          command,
          {
            request: purposeRequest,
            purposeHash,
            checkedAt: purposeCheckedAt,
            validUntil: purposeValidUntil,
            assertCurrent: assertPurposeCurrent,
          },
          this.clock,
        )
        const contacts = await eraseAdultLegacyContacts(
          tx,
          command,
          {
            request: purposeRequest,
            purposeHash,
            checkedAt: purposeCheckedAt,
            validUntil: purposeValidUntil,
            assertCurrent: assertPurposeCurrent,
          },
          this.clock,
        )
        const deleted: Record<string, number> = {
            ...conversationEffects.deleted,
            ...contacts.deleted,
            ...(await eraseActivityDemoLedgersOn(tx, accountId, budget)),
          },
          retained: Record<string, number> = {
            ...conversationEffects.retained,
            ...contacts.retained,
          }
        // Política v6 (07/12/2026): as criações do adulto nos dois armazenamentos, pelo
        // apagamento de um sujeito (o mesmo da exclusão da criança), com o recibo e a retirada dos
        // prefixos no R2 (`creation_subject_erasures`). O perfil de UUID igual é outro sujeito e
        // fica. As âncoras, os marcadores e o livro da virada seguem como antes. O que o
        // apagamento não pôde resolver agora (cópia de galeria sem pasta) desfaz a purga, e o Auth
        // tenta de novo.
        assertPurposeCurrent()
        const creations = await eraseCanonicalSubjectCreationsOn(
          tx,
          { kind: 'adult_account', accountId },
          budget,
          { now: this.clock(), accountIds: [accountId] },
        )
        if (creations.pending.length) throw new AdultRemovalPurposeUnavailableError()
        for (const [table, value] of Object.entries(creations.deleted)) deleted[table] = value ?? 0
        assertPurposeCurrent()
        // v6: os projetos do Pensa do próprio adulto (público adulto), com a retirada dos arquivos
        // agendada pelo `deleteData`, e os registros de uso da IA dele (só métricas, sem conteúdo;
        // o total diário da conta em `ai_usage_daily` fica como comprovante). Os usos das crianças
        // pagos por esta conta e os projetos de outros ficam.
        const pensa = new DrizzlePensaProjectRepository(this.db, this.clock)
        const ownedPensa = await tx
          .select()
          .from(pensaProjects)
          .where(and(eq(pensaProjects.userId, accountId), eq(pensaProjects.audience, 'adult')))
          .orderBy(asc(pensaProjects.id))
          .for('update')
        for (const project of ownedPensa) {
          // O dono adulto do projeto (o Pensa adulto exige perfil = conta).
          const actor = {
            profileId: project.userId,
            accountId: project.accountId,
            privileged: false,
            audience: 'adult' as const,
          }
          await budget()
          const state = await pensa.load(tx, actor, project.id)
          await budget()
          await pensa.deleteData(tx, actor, state, this.clock())
          deleted.pensa_projects = (deleted.pensa_projects ?? 0) + 1
        }
        await budget()
        deleted.studio_ai_runs = (
          await tx
            .delete(studioAiRuns)
            .where(and(eq(studioAiRuns.userId, accountId), eq(studioAiRuns.audience, 'adult')))
            .returning({ one: sql<number>`1` })
        ).length
        assertPurposeCurrent()
        for (const step of DELETE_STEPS) {
          assertPurposeCurrent()
          const rows = await tx
            .delete(step.table)
            .where(step.where(accountId))
            .returning({ one: sql<number>`1` })
          deleted[step.key] = rows.length
          assertPurposeCurrent()
        }
        for (const step of RETAINED_STEPS) {
          assertPurposeCurrent()
          if (step.key === 'teacher_threads') {
            retained[step.key] = conversationEffects.retained.conversation_history_unqualified
            continue
          }
          const [row] = await tx
            .select({ n: sql<number>`count(*)::int` })
            .from(step.table)
            .where(step.where(accountId))
          retained[step.key] = Number(row?.n ?? 0)
          assertPurposeCurrent()
        }
        assertPurposeCurrent()
        Object.assign(retained, await readAdultCreationInventory(tx, accountId))
        assertPurposeCurrent()
        const completedAt = this.clock()
        if (!Number.isFinite(completedAt.getTime())) throw new Error('Relógio inválido.')
        const record: AdultRemovalPeerRecord = AdultRemovalPeerRecordSchema.parse({
            command,
            requestHash,
            policy: MEMBERS_ADULT_NAMESPACE_POLICY,
            completedAt: completedAt.toISOString(),
            deleted,
            retained,
          }),
          privateCleanup = await privateObjects.cleanupReceipt(tx, command.operationId, budget)
        await privateObjects.saveSqlRecord(tx, command.operationId, record, budget)
        if (!privateCleanup) {
          await budget()
          await tx.execute(sql`set constraints all immediate`)
          await budget()
          return null
        }
        record.privateCleanup = privateCleanup
        const receiptHash = sha256Hex(canonicalAdultRemovalPeerRecord(record))
        assertPurposeCurrent()
        await assertAdultContactArtifacts(tx, command)
        const [stored] = await tx
          .insert(adultRemovalPeerReceipts)
          .values({
            operationId: command.operationId,
            targetAccountId: accountId,
            purposeHash: command.expectedPurposeHash,
            requestHash,
            record,
            receiptHash,
            completedAt,
          })
          .returning()
        if (!stored) throw new Error('Recibo da remoção adulta não gravado.')
        await assertAdultContactArtifacts(tx, command)
        await budget()
        await tx.execute(sql`set constraints all immediate`)
        await budget()
        return receiptOf(stored)
      }),
    )
    // Queue and adult fence MUST survive. Throw only after committing SQL removal+manifest.
    if (!result) throw new DemoPrivatePendingError()
    return result
  }
}
