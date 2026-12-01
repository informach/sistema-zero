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
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray, isNull, or, type SQL, sql } from 'drizzle-orm'
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core'
import { AdultRemovalPeerConflictError } from '../../../domain/account-removal/peer-errors'
import type { AdultRemovalPeerRepository } from '../../../domain/ports/adult-removal-peer.port'
import type { Database } from './db'
import {
  adultJourneyGrants,
  adultJourneyReached,
  adultProfiles,
  adultRemovalPeerReceipts,
  adultStudioBuilderProjectDeletions,
  avatarConfigs,
  avatarInventory,
  certificatesIssued,
  coinEvents,
  courseRatings,
  courses,
  creationInventoryFloors,
  creations,
  creatorJourneyCourseGrants,
  gamificationProfiles,
  leagueMembership,
  learningAttempts,
  learningConversations,
  learningPreferences,
  lessonBlockProgress,
  lessonCompletions,
  lessonEvidence,
  lessonNavigation,
  lessonProgress,
  lessonSectionProgress,
  lessons,
  masteryAwards,
  masterySubmissions,
  missionClaims,
  moradaHouses,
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
  studioSubmissions,
  teacherThreads,
  userBadges,
  xpEvents,
} from './schema'

export const MEMBERS_ADULT_NAMESPACE_POLICY = 'members-adult-namespace-v1'

type Step = { key: string; table: PgTable; where: (accountId: string) => SQL | undefined }

/**
 * Namespace adulto no Members (regra v1). Só apaga o que é do adulto sem ambiguidade:
 * tabelas exclusivas de adulto, linhas `audience = 'adult'` da própria conta, fatos de aulas de
 * cursos adultos e sujeitos `adult_account` explícitos. Nunca usa `OR account_id`/criador: o
 * perfil-padrão legado tem o MESMO UUID da conta e os dados Kids dele (audiência kids) ficam.
 */
function adultLessons() {
  return sql`(select ${lessons.id} from ${lessons} join ${courses} on ${courses.id} = ${lessons.courseId} where ${courses.audience} = 'adult')`
}
function adultCourses() {
  return sql`(select ${courses.id} from ${courses} where ${courses.audience} = 'adult')`
}
const byLesson = (user: AnyPgColumn, lesson: AnyPgColumn) => (accountId: string) =>
  and(eq(user, accountId), inArray(lesson, adultLessons()))
const adultAudience = (user: AnyPgColumn, audience: AnyPgColumn) => (accountId: string) =>
  and(eq(user, accountId), eq(audience, 'adult'))

// Ordem respeita as FKs: submissões de maestria levam revisões/selos em cascata.
const DELETE_STEPS: Step[] = [
  { key: 'adult_profiles', table: adultProfiles, where: (a) => eq(adultProfiles.userId, a) },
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
    key: 'learning_preferences',
    table: learningPreferences,
    where: (a) =>
      and(
        eq(learningPreferences.subjectKind, 'adult_account'),
        eq(learningPreferences.subjectId, a),
      ),
  },
  {
    key: 'certificates_issued',
    table: certificatesIssued,
    where: (a) =>
      and(
        eq(certificatesIssued.userId, a),
        or(
          eq(certificatesIssued.subjectKind, 'adult_account'),
          and(
            isNull(certificatesIssued.subjectKind),
            inArray(certificatesIssued.courseId, adultCourses()),
          ),
        ),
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
  {
    key: 'lesson_navigation',
    table: lessonNavigation,
    where: byLesson(lessonNavigation.userId, lessonNavigation.lessonId),
  },
  {
    key: 'lesson_section_progress',
    table: lessonSectionProgress,
    where: byLesson(lessonSectionProgress.userId, lessonSectionProgress.lessonId),
  },
  {
    key: 'lesson_block_progress',
    table: lessonBlockProgress,
    where: byLesson(lessonBlockProgress.userId, lessonBlockProgress.lessonId),
  },
  {
    key: 'learning_attempts',
    table: learningAttempts,
    where: byLesson(learningAttempts.userId, learningAttempts.lessonId),
  },
  {
    key: 'lesson_evidence',
    table: lessonEvidence,
    where: byLesson(lessonEvidence.userId, lessonEvidence.lessonId),
  },
  {
    key: 'lesson_completions',
    table: lessonCompletions,
    where: byLesson(lessonCompletions.userId, lessonCompletions.lessonId),
  },
  {
    key: 'lesson_progress',
    table: lessonProgress,
    where: byLesson(lessonProgress.userId, lessonProgress.lessonId),
  },
  {
    key: 'quiz_attempts',
    table: quizAttempts,
    where: byLesson(quizAttempts.userId, quizAttempts.lessonId),
  },
  {
    key: 'studio_submissions',
    table: studioSubmissions,
    where: byLesson(studioSubmissions.userId, studioSubmissions.lessonId),
  },
  {
    key: 'course_ratings',
    table: courseRatings,
    where: (a) => and(eq(courseRatings.userId, a), inArray(courseRatings.courseId, adultCourses())),
  },
]

/**
 * Adultos com arquivos no armazenamento ou histórico sob controle próprio (conversas pausadas,
 * Pensa compartilhado): a regra v1 só CONTA. Apagar exige limpeza de objetos e revisão própria.
 */
const RETAINED_STEPS: Step[] = [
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
  if (receiptHash !== row.receiptHash || record.requestHash !== row.requestHash)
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
  })
}

export class DrizzleAdultRemovalPeerRepository implements AdultRemovalPeerRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async purge(input: AdultRemovalPeerRequest, assertPurposeCurrent: () => number) {
    const command = AdultRemovalPeerRequestSchema.parse(input)
    if (command.namespace !== 'members') throw new AdultRemovalPeerConflictError()
    const requestHash = sha256Hex(canonicalAdultRemovalPeerRequest(command)),
      accountId = command.target.accountId
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('lock_timeout','5000ms',true)`)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-peer:${command.operationId}`},0))`,
      )
      const [previous] = await tx
        .select()
        .from(adultRemovalPeerReceipts)
        .where(eq(adultRemovalPeerReceipts.operationId, command.operationId))
      if (previous) {
        if (previous.requestHash !== requestHash) throw new AdultRemovalPeerConflictError()
        return receiptOf(previous)
      }
      // O propósito é imutável depois de confirmado; basta ele estar atual ao começar o efeito.
      assertPurposeCurrent()
      await tx.execute(sql`select set_config('statement_timeout','60000ms',true)`)
      const deleted: Record<string, number> = {},
        retained: Record<string, number> = {}
      for (const step of DELETE_STEPS) {
        const rows = await tx
          .delete(step.table)
          .where(step.where(accountId))
          .returning({ one: sql<number>`1` })
        deleted[step.key] = rows.length
      }
      for (const step of RETAINED_STEPS) {
        const [row] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(step.table)
          .where(step.where(accountId))
        retained[step.key] = Number(row?.n ?? 0)
      }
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
        receiptHash = sha256Hex(canonicalAdultRemovalPeerRecord(record))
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
      return receiptOf(stored)
    })
  }
}
