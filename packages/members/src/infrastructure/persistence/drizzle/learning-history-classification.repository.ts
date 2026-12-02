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
import { readLessonHistoryFacts, readLessonHistorySubject } from './learning-history-source'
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

const AssignmentsSchema = z
  .array(
    z.strictObject({
      subjectKind: z.enum(['adult_account', 'learner_profile']),
      lessonIds: z.array(z.string()).min(1),
    }),
  )
  .max(2)
const EffectsSchema = z.array(
  z.strictObject({
    lessonId: z.string(),
    beforeHash: z.string(),
    afterHash: z.string(),
    filled: z.strictObject({ lessonEvidence: z.number(), studioSubmissions: z.number() }),
  }),
)

function commandHash(actor: string, command: ClassifyLessonHistory) {
  return sha256Hex(canonicalJson({ purpose: 'classify_lesson_history_v1', actor, command }))
}

/** Stored evidence is re-verified on every read; a mismatch is a conflict, never a repaired view. */
export function lessonHistoryDecisionView(row: Decision): LessonHistoryDecisionView {
  const records = HistoryIdentityRecordsSchema.parse(row.identityRecords),
    record = records[0],
    assignments = AssignmentsSchema.parse(row.assignments),
    effects = EffectsSchema.parse(row.effects)
  if (
    records.length !== 1 ||
    !record ||
    record.id !== row.subjectId ||
    sha256Hex(canonicalHistoryIdentityRecords(records)) !== row.identityHash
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
            await tx.insert(learningLessonSubjects).values(
              lessonIds.map((lessonId) => ({
                subjectId: command.subjectId,
                lessonId,
                subjectKind: kind,
                creatorAccountSnapshotId: owner,
                createdAt: at,
              })),
            )
            const filledEvidence = await tx
                .update(lessonEvidence)
                .set({ accountId: owner })
                .where(
                  and(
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
          await tx.insert(decisions).values({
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
          })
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
