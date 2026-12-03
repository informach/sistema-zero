import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { asc, eq, sql } from 'drizzle-orm'
import {
  type CaptureConversationHistory,
  CaptureConversationHistorySchema,
  type ConversationHistoryCandidate,
  type ConversationHistoryPlan,
} from '../../../domain/conversations/conversation-history'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { ConversationHistoryPlanRepository } from '../../../domain/ports/conversation-history-plan-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import { verifiedConversationRedaction } from './conversation-adult-erasure-record'
import {
  type ConversationHistoryTransaction,
  withConversationHistoryAuthority,
} from './conversation-history-context'
import { readConversationHistorySource } from './conversation-history-source'
import type { Database } from './db'
import { conversationHistoryItems as items, conversationHistoryPlans as plans } from './schema'

const SOURCE_VERSION = 'teacher-conversations-v1' as const
function requestHash(actor: string, command: CaptureConversationHistory) {
  return sha256Hex(stableJson({ purpose: 'capture_conversation_history_v1', actor, command }))
}
function sourceHash(rows: ConversationHistoryCandidate[]) {
  return sha256Hex(stableJson({ sourceVersion: SOURCE_VERSION, candidates: rows }))
}

/** Reconstruct from captured rows, never from a mutable live source. Detect inconsistent ledger facts. */
export async function readConversationHistoryPlan(
  tx: ConversationHistoryTransaction,
  id: string,
): Promise<ConversationHistoryPlan> {
  const [plan] = await tx.select().from(plans).where(eq(plans.id, id))
  if (!plan) throw new ContentNotFoundError('Captura histórica não encontrada.')
  const redaction = await verifiedConversationRedaction(tx, 'plan', id)
  const command = CaptureConversationHistorySchema.parse(plan.command),
    rows = await tx
      .select()
      .from(items)
      .where(eq(items.planId, id))
      .orderBy(asc(items.conversationId)),
    candidates = rows.map((row) => ({
      id: row.conversationId,
      subjectId: row.sourceUserId,
      historicalAccountId: row.historicalAccountId,
      audience: row.audience,
      sourceHash: row.sourceHash,
      messageCount: row.messageCount,
      staffReadCount: row.staffReadCount,
    })),
    last = candidates[candidates.length - 1]
  if (
    plan.sourceVersion !== SOURCE_VERSION ||
    command.id !== plan.id ||
    command.after !== plan.afterId ||
    (requestHash(plan.actorId, command) !== plan.requestHash && !redaction) ||
    plan.itemCount !== candidates.length ||
    candidates.length > command.limit ||
    (last?.id ?? null) !== plan.upperBound ||
    candidates.some((row) => command.after !== null && row.id <= command.after) ||
    sourceHash(candidates) !== plan.sourceHash
  )
    throw new LearningConflictError()
  return {
    id: plan.id,
    sourceVersion: SOURCE_VERSION,
    after: plan.afterId,
    upperBound: plan.upperBound,
    sourceHash: plan.sourceHash,
    capturedBy: plan.actorId,
    createdAt: plan.createdAt.toISOString(),
    candidates,
  }
}

/** Bounded immutable source capture, not classification, import, backup of message payloads or cutover approval. */
export class DrizzleConversationHistoryPlanRepository implements ConversationHistoryPlanRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async capture(
    input: ResolvedStaffConversationAuthorization,
    commandInput: CaptureConversationHistory,
  ) {
    const command = CaptureConversationHistorySchema.parse(commandInput)
    return withConversationHistoryAuthority(
      this.db,
      input,
      this.clock,
      true,
      async (tx, authority, at) => {
        const actor = authority.request.actor,
          digest = requestHash(actor.userId, command)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`conversation-history-capture:${command.id}`},0))`,
        )
        const [previous] = await tx.select().from(plans).where(eq(plans.id, command.id))
        if (previous) {
          if (previous.requestHash !== digest) throw new LearningConflictError()
          return {
            plan: await readConversationHistoryPlan(tx, command.id),
            state: 'replayed' as const,
          }
        }
        // One SQL statement freezes all hashes and references for this bounded cohort, including messages/watermarks.
        const candidates = await readConversationHistorySource(tx, {
            after: command.after,
            limit: command.limit,
          }),
          last = candidates[candidates.length - 1]
        await tx.insert(plans).values({
          id: command.id,
          sourceVersion: SOURCE_VERSION,
          actorId: actor.userId,
          actorSessionSnapshotId: actor.sessionId,
          actorVersion: authority.userVersion,
          command,
          requestHash: digest,
          afterId: command.after,
          upperBound: last?.id ?? null,
          itemCount: candidates.length,
          sourceHash: sourceHash(candidates),
          createdAt: at,
        })
        if (candidates.length)
          await tx.insert(items).values(
            candidates.map((row) => ({
              planId: command.id,
              conversationId: row.id,
              sourceUserId: row.subjectId,
              historicalAccountId: row.historicalAccountId,
              audience: row.audience,
              sourceHash: row.sourceHash,
              messageCount: row.messageCount,
              staffReadCount: row.staffReadCount,
            })),
          )
        return {
          plan: await readConversationHistoryPlan(tx, command.id),
          state: 'recorded' as const,
        }
      },
    )
  }

  read(input: ResolvedStaffConversationAuthorization, idInput: string) {
    const id = IdentityUuidSchema.parse(idInput)
    return withConversationHistoryAuthority(this.db, input, this.clock, false, (tx) =>
      readConversationHistoryPlan(tx, id),
    )
  }
}
