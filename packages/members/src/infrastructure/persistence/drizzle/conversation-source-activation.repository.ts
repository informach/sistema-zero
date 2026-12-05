import { sha256Hex } from '@sistemazero/core/security'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { eq, inArray } from 'drizzle-orm'
import {
  type ActivateConversationSource,
  ActivateConversationSourceSchema,
  CONVERSATION_SOURCE,
  type ConversationSourceActivationReceipt,
  ConversationSourceConflictError,
} from '../../../domain/conversations/conversation-source-control'
import type { ConversationSourceActivationRepository } from '../../../domain/ports/conversation-source-control-repository.port'
import { canonicalJson } from '../../../domain/shared/stable-json'
import { withConversationHistoryAuthority } from './conversation-history-context'
import { reconcileConversationHistoryInTransaction } from './conversation-history-reconciliation'
import {
  lockConversationSource,
  readConversationSourceControl,
} from './conversation-source-control'
import type { Database } from './db'
import {
  conversationSourceControls as controls,
  conversationHistoryItems,
  learningConversations,
  conversationSourceOperations as operations,
} from './schema'

function digest(actorId: string, command: ActivateConversationSource) {
  return sha256Hex(canonicalJson({ purpose: 'activate_conversation_source_v1', actorId, command }))
}
function receipt(
  row: typeof operations.$inferSelect,
  state: 'recorded' | 'replayed',
): ConversationSourceActivationReceipt {
  const parsed = ActivateConversationSourceSchema.safeParse(row.command)
  if (
    !parsed.success ||
    row.source !== CONVERSATION_SOURCE ||
    row.mode !== 'canonical' ||
    row.id !== parsed.data.id ||
    row.expectedVersion !== parsed.data.expectedVersion ||
    row.version !== row.expectedVersion + 1 ||
    row.requestHash !== digest(row.actorId, parsed.data)
  )
    throw new ConversationSourceConflictError()
  return {
    operationId: row.id,
    source: { mode: 'canonical', version: row.version, operationId: row.id },
    performedBy: row.actorId,
    createdAt: row.createdAt.toISOString(),
    state,
    manifestHash: sha256Hex(canonicalJson(parsed.data.plans)),
  }
}

/** Only the final frozen manifest can activate runtime consumers; diagnostic reports are not tokens. */
export class DrizzleConversationSourceActivationRepository
  implements ConversationSourceActivationRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async activate(
    input: ResolvedStaffConversationAuthorization,
    commandInput: ActivateConversationSource,
  ) {
    const command = ActivateConversationSourceSchema.parse(commandInput)
    // Capture only lock coordinates. The complete manifest/identity is checked again under these locks.
    const accounts = await withConversationHistoryAuthority(
      this.db,
      input,
      this.clock,
      false,
      async (tx) => {
        const rows = await tx
          .select({ accountId: learningConversations.creatorAccountSnapshotId })
          .from(conversationHistoryItems)
          .innerJoin(
            learningConversations,
            eq(learningConversations.id, conversationHistoryItems.conversationId),
          )
          .where(
            inArray(
              conversationHistoryItems.planId,
              command.plans.map((plan) => plan.planId),
            ),
          )
        const accounts: string[] = []
        for (const row of rows) {
          // This reviewed-history protocol cannot classify a new institutional conversation.
          if (row.accountId === null) throw new ConversationSourceConflictError()
          accounts.push(row.accountId)
        }
        return [...new Set(accounts)].sort()
      },
    )
    return withConversationHistoryAuthority(
      this.db,
      input,
      this.clock,
      true,
      async (tx, authority, at) => {
        await lockConversationSource(tx, true)
        const requestHash = digest(authority.request.actor.userId, command)
        const [previous] = await tx.select().from(operations).where(eq(operations.id, command.id))
        if (previous) {
          if (
            previous.actorId !== authority.request.actor.userId ||
            previous.requestHash !== requestHash
          )
            throw new ConversationSourceConflictError()
          return receipt(previous, 'replayed')
        }
        const current = await readConversationSourceControl(tx)
        if (
          current.mode !== 'frozen' ||
          current.version !== command.expectedVersion ||
          current.operationId === null
        )
          throw new ConversationSourceConflictError()
        let through: string | null = null
        for (const [index, plan] of command.plans.entries()) {
          const targets = await tx
            .select({ accountId: learningConversations.creatorAccountSnapshotId })
            .from(conversationHistoryItems)
            .innerJoin(
              learningConversations,
              eq(learningConversations.id, conversationHistoryItems.conversationId),
            )
            .where(eq(conversationHistoryItems.planId, plan.planId))
          if (
            targets.some(
              (target) => target.accountId === null || !accounts.includes(target.accountId),
            )
          )
            throw new ConversationSourceConflictError()
          const report = await reconcileConversationHistoryInTransaction(
            tx,
            {
              ...plan,
              expectedFreezeVersion: command.expectedVersion,
            },
            at,
            this.clock,
            'locked',
          )
          if (
            !report.cohortMatches ||
            report.range.after !== through ||
            (report.range.through === null && command.plans.length !== 1) ||
            (index === command.plans.length - 1 && report.range.hasMore)
          )
            throw new ConversationSourceConflictError()
          through = report.range.through
        }
        const [stored] = await tx
          .insert(operations)
          .values({
            id: command.id,
            source: CONVERSATION_SOURCE,
            expectedVersion: current.version,
            version: current.version + 1,
            mode: 'canonical',
            command,
            requestHash,
            actorId: authority.request.actor.userId,
            actorSessionSnapshotId: authority.request.actor.sessionId,
            actorVersion: authority.userVersion,
            actorRole: authority.role,
            authorityCheckedAt: new Date(authority.checkedAt),
            authorityValidUntil: new Date(authority.validUntil),
            createdAt: at,
          })
          .returning()
        if (!stored) throw new ConversationSourceConflictError()
        await tx
          .update(controls)
          .set({ mode: 'canonical', version: stored.version, operationId: stored.id })
          .where(eq(controls.source, CONVERSATION_SOURCE))
        return receipt(stored, 'recorded')
      },
      accounts,
    )
  }
}
