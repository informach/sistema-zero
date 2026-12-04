import { Sha256Schema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type ClassifyLessonHistory,
  ClassifyLessonHistorySchema,
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  HistoryIdentityRecordsSchema,
  type LessonHistoryDecisionView,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  HistoryClassificationConflictError,
  HistoryClassificationReviewRequiredError,
} from '../../../domain/conversations/conversation-history-classification'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import {
  type LessonHistoryClassificationRepository,
  LessonHistoryLearnerGateRequiredError,
} from '../../../domain/learning-history/lesson-history'
import { canonicalJson } from '../../../domain/shared/stable-json'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import { selectConversationHistoryIdentity } from './conversation-history-classification.repository'
import { withConversationHistoryAuthority } from './conversation-history-context'
import type { Database } from './db'
import { readLessonHistoryPlan } from './learning-history-plan.repository'
import {
  lessonHistoryDivergent,
  lessonHistoryIdentityHash,
  lessonHistoryKindFits,
  readLessonHistoryCourseFits,
} from './learning-history-preview.reader'
import {
  readLessonHistoryFacts,
  readLessonHistorySubject,
  readLessonHistoryTransformation,
} from './learning-history-source'
import { relabelLessonFactsSubjectKind } from './lesson-fact-subject-kind-store'
import {
  courses,
  learningHistoryDecisions as decisions,
  learningHistoryHeads as heads,
  learningHistoryItems as items,
  learningLessonSubjects,
  lessonEvidence,
  lessons,
  studioSubmissions,
} from './schema'

type Decision = typeof decisions.$inferSelect
type Kind = 'adult_account' | 'learner_profile'
type Effect = LessonHistoryDecisionView['effects'][number]

const EffectsSchema = z
  .array(
    z.strictObject({
      lessonId: IdentityUuidSchema,
      beforeHash: Sha256Schema,
      afterHash: Sha256Schema,
      filled: z.strictObject({
        lessonEvidence: z.number().int().nonnegative(),
        studioSubmissions: z.number().int().nonnegative(),
      }),
    }),
  )
  .max(2000)

function commandHash(actor: string, command: ClassifyLessonHistory) {
  return sha256Hex(canonicalJson({ purpose: 'classify_lesson_history_v1', actor, command }))
}

/** Versioned immutable result, deliberately independent of current destination/identity facts. */
function resultHash(row: Omit<Decision, 'resultHash'>) {
  return sha256Hex(
    canonicalJson({
      purpose: 'lesson_history_result_v1',
      id: row.id,
      planId: row.planId,
      subjectId: row.subjectId,
      requestHash: row.requestHash,
      planHash: row.planHash,
      sourceHash: row.sourceHash,
      identityHash: row.identityHash,
      identityRecords: row.identityRecords,
      state: row.state,
      creatorAccountSnapshotId: row.creatorAccountSnapshotId,
      adultLessonCount: row.adultLessonCount,
      learnerLessonCount: row.learnerLessonCount,
      assignments: row.assignments,
      effects: row.effects,
      learnerGate: row.learnerGate,
      reason: row.reason,
      replacesId: row.replacesId,
      actorId: row.actorId,
      actorSessionSnapshotId: row.actorSessionSnapshotId,
      actorVersion: row.actorVersion,
      actorRole: row.actorRole,
      authorityCheckedAt: row.authorityCheckedAt,
      authorityValidUntil: row.authorityValidUntil,
      createdAt: row.createdAt,
    }),
  )
}

/** Stored evidence is re-verified on every read; a mismatch is a conflict, never a repaired view. */
export function lessonHistoryDecisionView(row: Decision): LessonHistoryDecisionView {
  const rebuilt = ClassifyLessonHistorySchema.safeParse({
      id: row.id,
      planId: row.planId,
      subjectId: row.subjectId,
      expectedPlanHash: row.planHash,
      expectedSourceHash: row.sourceHash,
      expectedIdentityHash: row.identityHash,
      replaces: row.replacesId,
      reason: row.reason,
      confirmLearnerHistory: row.learnerGate,
      decision: {
        state: row.state,
        ...(row.state === 'classified'
          ? { basis: 'reviewed_lesson_history', assignments: row.assignments }
          : {}),
      },
    }),
    identity = HistoryIdentityRecordsSchema.safeParse(row.identityRecords),
    result = EffectsSchema.safeParse(row.effects)
  if (
    !rebuilt.success ||
    !identity.success ||
    !result.success ||
    commandHash(row.actorId, rebuilt.data) !== row.requestHash ||
    row.resultHash !== resultHash(row)
  )
    throw new HistoryClassificationConflictError()
  const records = identity.data,
    record = records[0],
    assignments =
      rebuilt.data.decision.state === 'classified' ? rebuilt.data.decision.assignments : [],
    effects = result.data,
    assignedIds = new Set(assignments.flatMap((assignment) => assignment.lessonIds))
  if (
    records.length !== 1 ||
    !record ||
    record.id !== row.subjectId ||
    sha256Hex(canonicalHistoryIdentityRecords(records)) !== row.identityHash ||
    assignedIds.size !== effects.length ||
    new Set(effects.map((effect) => effect.lessonId)).size !== effects.length ||
    effects.some((effect) => !assignedIds.has(effect.lessonId))
  )
    throw new HistoryClassificationConflictError()
  const count = (kind: Kind) =>
    assignments
      .filter((row) => row.subjectKind === kind)
      .reduce((sum, row) => sum + row.lessonIds.length, 0)
  if (
    count('adult_account') !== row.adultLessonCount ||
    count('learner_profile') !== row.learnerLessonCount ||
    effects.length !== row.adultLessonCount + row.learnerLessonCount
  )
    throw new HistoryClassificationConflictError()
  if (row.state === 'classified')
    for (const assignment of assignments) {
      const selected = selectConversationHistoryIdentity(assignment.subjectKind, record).identity
      if (
        selected.kind === 'learner_profile' &&
        selected.creatorAccountSnapshotId !== row.creatorAccountSnapshotId
      )
        throw new HistoryClassificationConflictError()
    }
  return {
    id: row.id,
    planId: row.planId,
    subjectId: row.subjectId,
    sourceHash: row.sourceHash,
    identityHash: row.identityHash,
    state: row.state,
    creatorAccountSnapshotId: row.creatorAccountSnapshotId,
    assignments,
    effects,
    learnerGate: row.learnerGate,
    replaces: row.replacesId,
    reviewedBy: row.actorId,
    createdAt: row.createdAt.toISOString(),
  }
}

/**
 * Explicit reviewed decision per physical subject. Bindings, NULL provenance fill, decision and
 * head commit in one transaction or not at all. Legacy writers do not share these locks: the live
 * hash is rechecked after the effect, and the consumer cutover (stage 2) must retire them.
 */
export class DrizzleLessonHistoryClassificationRepository
  implements LessonHistoryClassificationRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async classify(
    inspection: HistoryIdentityInspection,
    commandInput: ClassifyLessonHistory,
    assertSourceCurrent: () => number = () => this.clock().getTime(),
  ) {
    const command = ClassifyLessonHistorySchema.parse(commandInput),
      index = inspection.request.ids.indexOf(command.subjectId),
      record = inspection.records[index]
    if (index < 0 || !record) throw new HistoryClassificationConflictError()
    const identityHash = lessonHistoryIdentityHash(record),
      assignments = command.decision.state === 'classified' ? command.decision.assignments : [],
      learnerLessons = assignments
        .filter((row) => row.subjectKind === 'learner_profile')
        .flatMap((row) => row.lessonIds),
      adultLessons = assignments
        .filter((row) => row.subjectKind === 'adult_account')
        .flatMap((row) => row.lessonIds)
    if (learnerLessons.length && !command.confirmLearnerHistory)
      throw new LessonHistoryLearnerGateRequiredError()
    if (!learnerLessons.length && command.confirmLearnerHistory)
      throw new HistoryClassificationConflictError()
    const possibleAccounts = [
      record.account?.id,
      record.profile?.recordCreatorAccountId,
      record.creation?.creatorAccountId,
    ].filter((id): id is string => id !== undefined)
    try {
      return await withConversationHistoryAuthority(
        this.db,
        inspection.operator,
        this.clock,
        true,
        async (tx, authority, at) => {
          const actor = authority.request.actor,
            digest = commandHash(actor.userId, command)
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`learning-history-op:${command.id}`},0))`,
          )
          const [previous] = await tx.select().from(decisions).where(eq(decisions.id, command.id)),
            plan = await readLessonHistoryPlan(tx, command.planId),
            item = plan.items.find((row) => row.subjectId === command.subjectId)
          if (
            !item ||
            plan.sourceHash !== command.expectedPlanHash ||
            item.sourceHash !== command.expectedSourceHash
          )
            throw new HistoryClassificationConflictError()
          if (previous) {
            if (
              previous.requestHash !== digest ||
              previous.actorId !== actor.userId ||
              previous.planId !== command.planId ||
              previous.subjectId !== command.subjectId ||
              previous.planHash !== command.expectedPlanHash ||
              previous.sourceHash !== command.expectedSourceHash ||
              previous.identityHash !== command.expectedIdentityHash ||
              previous.reason !== command.reason ||
              previous.replacesId !== command.replaces ||
              previous.state !== command.decision.state
            )
              throw new HistoryClassificationConflictError()
            const decision = lessonHistoryDecisionView(previous)
            if (
              decision.effects.some(
                (effect) =>
                  item.lessons.find((lesson) => lesson.lessonId === effect.lessonId)?.sourceHash !==
                  effect.beforeHash,
              )
            )
              throw new HistoryClassificationConflictError()
            assertSourceCurrent()
            return { decision, state: 'replayed' as const }
          }
          if (identityHash !== command.expectedIdentityHash)
            throw new HistoryClassificationConflictError()
          let creator: string | null = null
          if (learnerLessons.length) {
            const selected = selectConversationHistoryIdentity('learner_profile', record).identity
            if (selected.kind !== 'learner_profile') throw new HistoryClassificationConflictError()
            const owner = selected.creatorAccountSnapshotId
            creator = owner
            await lockCanonicalLearnerProfile(
              tx,
              { profileId: selected.profileId, creatorAccountSnapshotId: owner },
              at,
            )
          }
          if (adultLessons.length) {
            selectConversationHistoryIdentity('adult_account', record)
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${command.subjectId}`},0))`,
            )
            if (await isAdultNamespaceClosed(tx, command.subjectId))
              throw new HistoryClassificationReviewRequiredError()
          }
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`learning-history-subject:${command.subjectId}`},0))`,
          )
          await tx
            .select({ subjectId: items.subjectId })
            .from(items)
            .where(and(eq(items.planId, command.planId), eq(items.subjectId, command.subjectId)))
            .for('update')
          const [head] = await tx.select().from(heads).where(eq(heads.subjectId, command.subjectId))
          if ((head?.decisionId ?? null) !== command.replaces)
            throw new HistoryClassificationConflictError()
          const chosen = [...learnerLessons, ...adultLessons],
            captured = new Map(item.lessons.map((row) => [row.lessonId, row]))
          if (chosen.some((lessonId) => !captured.has(lessonId)))
            throw new HistoryClassificationConflictError()
          // Same order as the native writers: subject locks above, then course SHARE.
          const courseIds = chosen.length
            ? (
                await tx
                  .selectDistinct({ id: lessons.courseId })
                  .from(lessons)
                  .where(inArray(lessons.id, chosen))
              ).map((row) => row.id)
            : []
          if (courseIds.length)
            await tx
              .select({ id: courses.id })
              .from(courses)
              .where(inArray(courses.id, courseIds))
              .orderBy(asc(courses.id))
              .for('share')
          const fits = await readLessonHistoryCourseFits(tx, chosen),
            live = await readLessonHistorySubject(tx, command.subjectId, chosen),
            kindOf = (lessonId: string): Kind =>
              learnerLessons.includes(lessonId) ? 'learner_profile' : 'adult_account',
            creatorOf = (kind: Kind) =>
              kind === 'learner_profile' ? (creator as string) : command.subjectId
          for (const lessonId of chosen) {
            const kind = kindOf(lessonId),
              before = captured.get(lessonId) as NonNullable<ReturnType<typeof captured.get>>,
              now = live.get(lessonId)
            if (!now || now.sourceHash !== before.sourceHash)
              throw new HistoryClassificationConflictError()
            if (
              !lessonHistoryKindFits(kind, fits.get(lessonId)?.fit ?? 'missing') ||
              lessonHistoryDivergent(now, creatorOf(kind))
            )
              throw new HistoryClassificationReviewRequiredError()
          }
          const effects: Effect[] = []
          for (const [kind, lessonIds] of [
            ['learner_profile', learnerLessons],
            ['adult_account', adultLessons],
          ] as const) {
            if (!lessonIds.length) continue
            const owner = creatorOf(kind)
            // Freeze raw and expected normalized hashes in ONE snapshot, before INSERT may wait.
            const transformation = await readLessonHistoryTransformation(
              tx,
              command.subjectId,
              lessonIds,
              owner,
            )
            for (const lessonId of lessonIds) {
              if (
                transformation.get(lessonId)?.before.sourceHash !==
                captured.get(lessonId)?.sourceHash
              )
                throw new HistoryClassificationConflictError()
            }
            await tx.insert(learningLessonSubjects).values(
              lessonIds.map((lessonId) => ({
                subjectId: command.subjectId,
                lessonId,
                subjectKind: kind,
                creatorAccountSnapshotId: owner,
                createdAt: at,
              })),
            )
            // Jornada única: o tipo decidido só pode divergir do preenchimento (0243) quando o curso
            // já não existe (o preenchimento usou a conta do fato órfão). Nas outras aulas o tipo
            // decidido é o do curso, igual ao gravado, e nada é reescrito.
            await relabelLessonFactsSubjectKind(
              tx,
              command.subjectId,
              lessonIds.filter((lessonId) => (fits.get(lessonId)?.fit ?? 'missing') === 'missing'),
              kind,
            )
            const filledEvidence = await tx
                .update(lessonEvidence)
                .set({ accountId: owner })
                .where(
                  and(
                    eq(lessonEvidence.subjectKind, kind),
                    eq(lessonEvidence.userId, command.subjectId),
                    inArray(lessonEvidence.lessonId, [...lessonIds]),
                    isNull(lessonEvidence.accountId),
                  ),
                )
                .returning({ lessonId: lessonEvidence.lessonId }),
              filledSubmissions = await tx
                .update(studioSubmissions)
                .set({ accountId: owner })
                .where(
                  and(
                    eq(studioSubmissions.subjectKind, kind),
                    eq(studioSubmissions.userId, command.subjectId),
                    inArray(studioSubmissions.lessonId, [...lessonIds]),
                    isNull(studioSubmissions.accountId),
                  ),
                )
                .returning({ lessonId: studioSubmissions.lessonId }),
              after = await readLessonHistoryFacts(tx, command.subjectId, lessonIds)
            for (const lessonId of lessonIds) {
              const before = captured.get(lessonId) as NonNullable<ReturnType<typeof captured.get>>,
                current = after.get(lessonId),
                filled = {
                  lessonEvidence: filledEvidence.filter((row) => row.lessonId === lessonId).length,
                  studioSubmissions: filledSubmissions.filter((row) => row.lessonId === lessonId)
                    .length,
                }
              if (
                !current ||
                current.sourceHash !== transformation.get(lessonId)?.expectedAfterHash ||
                canonicalJson(current.counts) !== canonicalJson(before.counts) ||
                filled.lessonEvidence !== before.nullProvenance.lessonEvidence ||
                filled.studioSubmissions !== before.nullProvenance.studioSubmissions ||
                current.nullProvenance.lessonEvidence !== 0 ||
                current.nullProvenance.studioSubmissions !== 0 ||
                lessonHistoryDivergent(current, owner)
              )
                throw new HistoryClassificationConflictError()
              effects.push({
                lessonId,
                beforeHash: before.sourceHash,
                afterHash: current.sourceHash,
                filled,
              })
            }
          }
          assertSourceCurrent()
          const decisionRecord: Omit<Decision, 'resultHash'> = {
            id: command.id,
            planId: command.planId,
            subjectId: command.subjectId,
            requestHash: digest,
            planHash: command.expectedPlanHash,
            sourceHash: command.expectedSourceHash,
            identityHash,
            identityRecords: [record],
            state: command.decision.state,
            creatorAccountSnapshotId: creator,
            adultLessonCount: adultLessons.length,
            learnerLessonCount: learnerLessons.length,
            assignments,
            effects,
            learnerGate: learnerLessons.length > 0,
            reason: command.reason,
            replacesId: command.replaces,
            actorId: actor.userId,
            actorSessionSnapshotId: actor.sessionId,
            actorVersion: authority.userVersion,
            actorRole: authority.role,
            authorityCheckedAt: new Date(authority.checkedAt),
            authorityValidUntil: new Date(authority.validUntil),
            createdAt: at,
          }
          await tx
            .insert(decisions)
            .values({ ...decisionRecord, resultHash: resultHash(decisionRecord) })
          // A second read in a later statement: a concurrent legacy writer that committed meanwhile
          // changes the hash and rolls back the whole decision.
          const again = await readLessonHistoryFacts(tx, command.subjectId, chosen)
          if (effects.some((row) => again.get(row.lessonId)?.sourceHash !== row.afterHash))
            throw new HistoryClassificationConflictError()
          await tx
            .insert(heads)
            .values({
              subjectId: command.subjectId,
              planId: command.planId,
              decisionId: command.id,
            })
            .onConflictDoUpdate({
              target: heads.subjectId,
              set: { planId: command.planId, decisionId: command.id },
            })
          const [stored] = await tx.select().from(decisions).where(eq(decisions.id, command.id))
          if (!stored) throw new HistoryClassificationConflictError()
          const decision = lessonHistoryDecisionView(stored)
          assertSourceCurrent()
          return { decision, state: 'recorded' as const }
        },
        possibleAccounts,
      )
    } catch (cause) {
      if (cause instanceof LearningConflictError) throw new HistoryClassificationConflictError()
      throw cause
    }
  }
}
