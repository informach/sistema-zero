import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
  type HistoryIdentityRecord,
  LESSON_HISTORY_DECISION_LESSONS_MAX,
  type LessonHistoryBlocker,
  type LessonHistoryCourseFit,
  type LessonHistoryIdentityCase,
  type LessonHistoryLesson,
  type LessonHistoryLessonPreview,
  type LessonHistoryPreview,
  type LessonHistorySubjectPreview,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { HistoryClassificationConflictError } from '../../../domain/conversations/conversation-history-classification'
import { captureHistoryIdentitySource } from '../../../domain/conversations/history-identity-source'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { LessonHistoryPreviewReader } from '../../../domain/learning-history/lesson-history'
import { adultNamespaceClosed } from './adult-namespace-lifecycle'
import {
  type ConversationHistoryTransaction,
  withConversationHistoryAuthority,
} from './conversation-history-context'
import type { Database } from './db'
import { readLessonHistoryPlan } from './learning-history-plan.repository'
import { readLessonHistorySubjects } from './learning-history-source'
import {
  canonicalLearnerProfiles,
  courses,
  learningHistoryHeads as heads,
  kidsJourneyEarned,
  learningLessonSubjects,
  lessons,
} from './schema'

type Kind = 'adult_account' | 'learner_profile'

export function lessonHistoryIdentityHash(record: HistoryIdentityRecord) {
  return sha256Hex(canonicalHistoryIdentityRecords([record]))
}

/** Current course of each lesson: the namespace the native reader will accept (assertLessonSubject). */
export async function readLessonHistoryCourseFits(
  tx: ConversationHistoryTransaction,
  lessonIds: readonly string[],
) {
  const fits = new Map<string, { courseId: string; fit: LessonHistoryCourseFit }>()
  if (!lessonIds.length) return fits
  const rows = await tx
    .select({
      lessonId: lessons.id,
      courseId: courses.id,
      audience: courses.audience,
      learner: courses.learner,
    })
    .from(lessons)
    .innerJoin(courses, eq(courses.id, lessons.courseId))
    .where(inArray(lessons.id, [...lessonIds]))
  for (const row of rows)
    fits.set(row.lessonId, {
      courseId: row.courseId,
      fit: row.audience === 'kids' && row.learner === 'child' ? 'learner_profile' : 'adult_account',
    })
  return fits
}

/** A kind fits a lesson whose course is gone (historical facts) or whose current course matches. */
export function lessonHistoryKindFits(kind: Kind, fit: LessonHistoryCourseFit) {
  return fit === 'missing' || fit === kind
}

/** Accounts other than the creator in the seven provenance sources. NULL is fillable, never divergent. */
export function lessonHistoryDivergent(lesson: LessonHistoryLesson, creator: string) {
  return lesson.provenanceAccounts.some((account) => account !== creator)
}

/**
 * Proposal for one subject: the lessons without blockers go to the single fitting namespace, at most
 * LESSON_HISTORY_DECISION_LESSONS_MAX per decision. The rest stays unbound and comes back in a later
 * capture, where a new decision replaces this one and adds them to the same namespace.
 */
export function lessonHistoryProposal(
  single: Kind | null,
  previews: readonly Pick<LessonHistoryLessonPreview, 'lessonId' | 'blockers'>[],
): { proposal: LessonHistorySubjectPreview['proposal']; assignable: string[] } {
  const assignable = single
    ? previews
        .filter((row) => row.blockers.length === 0)
        .slice(0, LESSON_HISTORY_DECISION_LESSONS_MAX)
        .map((row) => row.lessonId)
    : []
  return {
    assignable,
    proposal:
      single && assignable.length
        ? { state: 'classified', assignments: [{ subjectKind: single, lessonIds: assignable }] }
        : { state: 'needs_review' },
  }
}

function identityCase(
  record: HistoryIdentityRecord,
  facts: {
    canonicalCreator: string | null
    canonicalDeleted: boolean
    earnedAccount: string | null
    adultClosed: boolean
  },
): LessonHistoryIdentityCase {
  if (!record.account && !record.profile) return 'missing'
  if (record.account && record.profile) return 'same_uuid'
  if (record.profile) {
    const creator = record.profile.recordCreatorAccountId
    if (record.profile.status !== 'active') return 'inactive'
    if (record.creation && record.creation.creatorAccountId !== creator) return 'creator_divergent'
    // A deleted canonical learner is terminal: lockCanonicalLearnerProfile refuses it.
    if (
      facts.canonicalDeleted ||
      (facts.canonicalCreator !== null && facts.canonicalCreator !== creator) ||
      (facts.earnedAccount !== null && facts.earnedAccount !== creator)
    )
      return 'learner_conflict'
    return 'learner_only'
  }
  const account = record.account as NonNullable<HistoryIdentityRecord['account']>
  if (account.status !== 'active') return 'inactive'
  if (account.removalMarked) return 'removal_marked'
  if (facts.adultClosed) return 'adult_fenced'
  return 'adult_only'
}

/** Read-only proposal. Applying anything still requires an explicit reviewed command per subject. */
export class DrizzleLessonHistoryPreviewReader implements LessonHistoryPreviewReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async preview(input: HistoryIdentityInspection, planId: string): Promise<LessonHistoryPreview> {
    const source = captureHistoryIdentitySource(input, input.request, this.clock),
      inspection = source.inspection
    try {
      return await withConversationHistoryAuthority(
        this.db,
        inspection.operator,
        this.clock,
        false,
        async (tx) => {
          const plan = await readLessonHistoryPlan(tx, planId)
          if (
            plan.items.length !== inspection.request.ids.length ||
            plan.items.some((item, index) => item.subjectId !== inspection.request.ids[index])
          )
            throw new HistoryClassificationConflictError()
          const subjectIds = plan.items.map((item) => item.subjectId),
            lessonIds = [
              ...new Set(plan.items.flatMap((item) => item.lessons.map((row) => row.lessonId))),
            ],
            fits = await readLessonHistoryCourseFits(tx, lessonIds),
            live = await readLessonHistorySubjects(tx, subjectIds),
            bound = await tx
              .select({
                subjectId: learningLessonSubjects.subjectId,
                lessonId: learningLessonSubjects.lessonId,
              })
              .from(learningLessonSubjects)
              .where(
                and(
                  inArray(learningLessonSubjects.subjectId, subjectIds),
                  inArray(learningLessonSubjects.lessonId, lessonIds),
                ),
              ),
            boundKeys = new Set(bound.map((row) => `${row.subjectId}:${row.lessonId}`)),
            headRows = await tx.select().from(heads).where(inArray(heads.subjectId, subjectIds)),
            canonical = await tx
              .select({
                profileId: canonicalLearnerProfiles.profileId,
                creator: canonicalLearnerProfiles.creatorAccountSnapshotId,
                deletedAt: canonicalLearnerProfiles.deletedAt,
              })
              .from(canonicalLearnerProfiles)
              .where(inArray(canonicalLearnerProfiles.profileId, subjectIds)),
            earned = await tx
              .select({ userId: kidsJourneyEarned.userId, accountId: kidsJourneyEarned.accountId })
              .from(kidsJourneyEarned)
              .where(inArray(kidsJourneyEarned.userId, subjectIds)),
            // One statement for every adult candidate, not one round trip per subject.
            adultIds = plan.items
              .filter((_, index) => inspection.records[index]?.account)
              .map((item) => item.subjectId),
            closedAdults = new Set(
              adultIds.length
                ? (
                    await tx.execute<{ id: string; closed: boolean }>(
                      sql`select ids.id::text as id, ${adultNamespaceClosed(sql.raw('ids.id'))} as closed
                        from unnest(array[${sql.join(
                          adultIds.map((id) => sql`${id}`),
                          sql`,`,
                        )}]::uuid[]) as ids(id)`,
                    )
                  )
                    .filter((row) => row.closed === true)
                    .map((row) => row.id)
                : [],
            )
          const subjects: LessonHistorySubjectPreview[] = []
          for (const [index, item] of plan.items.entries()) {
            const record = inspection.records[index] as HistoryIdentityRecord,
              canonicalRow = canonical.find((row) => row.profileId === item.subjectId),
              adultClosed = Boolean(record.account) && closedAdults.has(item.subjectId),
              kase = identityCase(record, {
                canonicalCreator: canonicalRow?.creator ?? null,
                canonicalDeleted: Boolean(canonicalRow?.deletedAt),
                earnedAccount:
                  earned.find((row) => row.userId === item.subjectId)?.accountId ?? null,
                adultClosed,
              }),
              creator = record.profile?.recordCreatorAccountId ?? record.account?.id ?? null,
              single: Kind | null =
                kase === 'learner_only'
                  ? 'learner_profile'
                  : kase === 'adult_only'
                    ? 'adult_account'
                    : null,
              current = new Map((live.get(item.subjectId) ?? []).map((row) => [row.lessonId, row]))
            const previews: LessonHistoryLessonPreview[] = item.lessons.map((lesson) => {
              const course = fits.get(lesson.lessonId),
                fit: LessonHistoryCourseFit = course?.fit ?? 'missing',
                suggestedKind: Kind | null =
                  single ?? (kase === 'same_uuid' && fit !== 'missing' ? fit : null),
                blockers: LessonHistoryBlocker[] = [],
                now = current.get(lesson.lessonId)
              if (boundKeys.has(`${item.subjectId}:${lesson.lessonId}`))
                blockers.push('already_bound')
              else if (!now || now.sourceHash !== lesson.sourceHash) blockers.push('facts_changed')
              if (suggestedKind && !lessonHistoryKindFits(suggestedKind, fit))
                blockers.push('course_mismatch')
              const kindCreator =
                suggestedKind === 'adult_account'
                  ? item.subjectId
                  : suggestedKind === 'learner_profile'
                    ? (record.profile?.recordCreatorAccountId ?? null)
                    : null
              if (kindCreator && lessonHistoryDivergent(lesson, kindCreator))
                blockers.push('divergent_provenance')
              return {
                ...lesson,
                courseId: course?.courseId ?? null,
                courseFit: fit,
                suggestedKind,
                blockers,
              }
            })
            const { proposal, assignable } = lessonHistoryProposal(single, previews),
              chosen = new Set(assignable),
              fills = previews
                .filter((row) => chosen.has(row.lessonId))
                .reduce(
                  (sum, row) => ({
                    lessonEvidence: sum.lessonEvidence + row.nullProvenance.lessonEvidence,
                    studioSubmissions: sum.studioSubmissions + row.nullProvenance.studioSubmissions,
                  }),
                  { lessonEvidence: 0, studioSubmissions: 0 },
                )
            subjects.push({
              subjectId: item.subjectId,
              itemSourceHash: item.sourceHash,
              identityHash: lessonHistoryIdentityHash(record),
              identity: record,
              identityCase: kase,
              creatorAccountSnapshotId: creator,
              canonicalLearnerExists: Boolean(canonicalRow),
              currentDecisionId:
                headRows.find((row) => row.subjectId === item.subjectId)?.decisionId ?? null,
              proposal,
              lessons: previews,
              fills,
            })
          }
          const learnerCreators = [
              ...new Set(
                subjects
                  .filter(
                    (row) =>
                      !row.canonicalLearnerExists &&
                      row.proposal.state === 'classified' &&
                      row.proposal.assignments.some((a) => a.subjectKind === 'learner_profile'),
                  )
                  .map((row) => row.creatorAccountSnapshotId as string),
              ),
            ],
            alreadyGated = learnerCreators.length
              ? await tx
                  .selectDistinct({ creator: canonicalLearnerProfiles.creatorAccountSnapshotId })
                  .from(canonicalLearnerProfiles)
                  .where(
                    inArray(canonicalLearnerProfiles.creatorAccountSnapshotId, learnerCreators),
                  )
              : [],
            proposed = (kind: Kind) =>
              subjects.reduce(
                (sum, row) =>
                  sum +
                  (row.proposal.state === 'classified'
                    ? row.proposal.assignments
                        .filter((a) => a.subjectKind === kind)
                        .reduce((n, a) => n + a.lessonIds.length, 0)
                    : 0),
                0,
              )
          source.assertCurrent()
          return {
            planId: plan.id,
            planHash: plan.sourceHash,
            subjects,
            totals: {
              subjects: subjects.length,
              lessons: subjects.reduce((sum, row) => sum + row.lessons.length, 0),
              proposedAdult: proposed('adult_account'),
              proposedLearner: proposed('learner_profile'),
              needsReview: subjects.filter((row) => row.proposal.state === 'needs_review').length,
              blockedLessons: subjects.reduce(
                (sum, row) => sum + row.lessons.filter((l) => l.blockers.length > 0).length,
                0,
              ),
              fills: subjects.reduce(
                (sum, row) => ({
                  lessonEvidence: sum.lessonEvidence + row.fills.lessonEvidence,
                  studioSubmissions: sum.studioSubmissions + row.fills.studioSubmissions,
                }),
                { lessonEvidence: 0, studioSubmissions: 0 },
              ),
              familiesGated: learnerCreators.length - alreadyGated.length,
            },
          }
        },
      )
    } catch (cause) {
      if (cause instanceof LearningConflictError) throw new HistoryClassificationConflictError()
      throw cause
    }
  }
}
