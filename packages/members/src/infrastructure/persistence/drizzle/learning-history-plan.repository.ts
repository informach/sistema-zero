import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type CaptureLessonHistory,
  CaptureLessonHistorySchema,
  type LessonHistoryItem,
  LessonHistoryLessonSchema,
  type LessonHistoryPlan,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { asc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { LessonHistoryPlanRepository } from '../../../domain/learning-history/lesson-history'
import { canonicalJson } from '../../../domain/shared/stable-json'
import {
  type ConversationHistoryTransaction,
  withConversationHistoryAuthority,
} from './conversation-history-context'
import type { Database } from './db'
import { readLessonHistoryCoverage, readLessonHistorySource } from './learning-history-source'
import {
  learningHistoryDecisions as decisions,
  learningHistoryHeads as heads,
  learningHistoryItems as items,
  learningHistoryPlans as plans,
} from './schema'

export const LESSON_HISTORY_SOURCE_VERSION = 'learning-lessons-v1' as const
const LessonsSchema = z.array(LessonHistoryLessonSchema).min(1)

function requestHash(actor: string, command: CaptureLessonHistory) {
  return sha256Hex(canonicalJson({ purpose: 'capture_lesson_history_v1', actor, command }))
}
export function lessonHistoryItemHash(subjectId: string, lessons: LessonHistoryItem['lessons']) {
  return sha256Hex(canonicalJson({ subjectId, lessons }))
}
function planHash(rows: readonly LessonHistoryItem[]) {
  return sha256Hex(
    canonicalJson({
      sourceVersion: LESSON_HISTORY_SOURCE_VERSION,
      items: rows.map((row) => ({ subjectId: row.subjectId, sourceHash: row.sourceHash })),
    }),
  )
}

/** Rebuilt from the captured rows only; any inconsistent ledger fact is a conflict, never repaired. */
export async function readLessonHistoryPlan(
  tx: ConversationHistoryTransaction,
  id: string,
): Promise<LessonHistoryPlan> {
  const [plan] = await tx.select().from(plans).where(eq(plans.id, id))
  if (!plan) throw new ContentNotFoundError('Captura do histórico de aulas não encontrada.')
  const command = CaptureLessonHistorySchema.parse(plan.command),
    rows = await tx.select().from(items).where(eq(items.planId, id)).orderBy(asc(items.subjectId)),
    captured: LessonHistoryItem[] = rows.map((row) => ({
      subjectId: row.subjectId,
      lessons: LessonsSchema.parse(row.lessons),
      sourceHash: row.sourceHash,
    })),
    last = captured[captured.length - 1]
  if (
    plan.sourceVersion !== LESSON_HISTORY_SOURCE_VERSION ||
    command.id !== plan.id ||
    command.after !== plan.afterId ||
    requestHash(plan.actorId, command) !== plan.requestHash ||
    plan.itemCount !== captured.length ||
    captured.length > command.limit ||
    (last?.subjectId ?? null) !== plan.upperBound ||
    captured.some(
      (row, index) =>
        (command.after !== null && row.subjectId <= command.after) ||
        rows[index]?.lessonCount !== row.lessons.length ||
        new Set(row.lessons.map((lesson) => lesson.lessonId)).size !== row.lessons.length ||
        lessonHistoryItemHash(row.subjectId, row.lessons) !== row.sourceHash,
    ) ||
    planHash(captured) !== plan.sourceHash
  )
    throw new LearningConflictError()
  return {
    id: plan.id,
    sourceVersion: LESSON_HISTORY_SOURCE_VERSION,
    after: plan.afterId,
    upperBound: plan.upperBound,
    sourceHash: plan.sourceHash,
    capturedBy: plan.actorId,
    createdAt: plan.createdAt.toISOString(),
    items: captured,
  }
}

/** Bounded immutable capture of unbound legacy lesson facts. Not a decision, import or cutover approval. */
export class DrizzleLessonHistoryPlanRepository implements LessonHistoryPlanRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async capture(input: ResolvedStaffConversationAuthorization, commandInput: CaptureLessonHistory) {
    const command = CaptureLessonHistorySchema.parse(commandInput)
    return withConversationHistoryAuthority(
      this.db,
      input,
      this.clock,
      true,
      async (tx, authority, at) => {
        const actor = authority.request.actor,
          digest = requestHash(actor.userId, command)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`learning-history-capture:${command.id}`},0))`,
        )
        const [previous] = await tx.select().from(plans).where(eq(plans.id, command.id))
        if (previous) {
          if (previous.requestHash !== digest) throw new LearningConflictError()
          return { plan: await readLessonHistoryPlan(tx, command.id), state: 'replayed' as const }
        }
        // One statement freezes the cohort and every per-lesson SQL hash.
        const source = await readLessonHistorySource(tx, {
            after: command.after,
            limit: command.limit,
          }),
          captured: LessonHistoryItem[] = [...source.entries()]
            .sort(([a], [b]) => (a < b ? -1 : 1))
            .map(([subjectId, lessons]) => ({
              subjectId,
              lessons,
              sourceHash: lessonHistoryItemHash(subjectId, lessons),
            })),
          last = captured[captured.length - 1]
        await tx.insert(plans).values({
          id: command.id,
          sourceVersion: LESSON_HISTORY_SOURCE_VERSION,
          actorId: actor.userId,
          actorSessionSnapshotId: actor.sessionId,
          actorVersion: authority.userVersion,
          command,
          requestHash: digest,
          afterId: command.after,
          upperBound: last?.subjectId ?? null,
          itemCount: captured.length,
          sourceHash: planHash(captured),
          createdAt: at,
        })
        if (captured.length)
          await tx.insert(items).values(
            captured.map((row) => ({
              planId: command.id,
              subjectId: row.subjectId,
              lessonCount: row.lessons.length,
              lessons: row.lessons,
              sourceHash: row.sourceHash,
            })),
          )
        return { plan: await readLessonHistoryPlan(tx, command.id), state: 'recorded' as const }
      },
    )
  }

  read(input: ResolvedStaffConversationAuthorization, idInput: string) {
    const id = IdentityUuidSchema.parse(idInput)
    return withConversationHistoryAuthority(this.db, input, this.clock, false, (tx) =>
      readLessonHistoryPlan(tx, id),
    )
  }

  coverage(input: ResolvedStaffConversationAuthorization) {
    return withConversationHistoryAuthority(this.db, input, this.clock, false, async (tx) => {
      const facts = await readLessonHistoryCoverage(tx),
        states = await tx
          .select({ state: decisions.state, count: sql<number>`count(*)::int` })
          .from(heads)
          .innerJoin(decisions, eq(decisions.id, heads.decisionId))
          .groupBy(decisions.state),
        count = (state: 'classified' | 'needs_review') =>
          Number(states.find((row) => row.state === state)?.count ?? 0)
      return {
        checkedAt: new Date(this.clock()).toISOString(),
        ...facts,
        heads: { classified: count('classified'), needsReview: count('needs_review') },
      }
    })
  }
}
