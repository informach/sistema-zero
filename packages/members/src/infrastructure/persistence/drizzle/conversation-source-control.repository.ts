import { sha256Hex } from '@sistemazero/core/security'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { eq } from 'drizzle-orm'
import {
  CONVERSATION_SOURCE,
  ConversationSourceConflictError,
  type ConversationSourceFreezeReceipt,
  type FreezeConversationSource,
  FreezeConversationSourceSchema,
} from '../../../domain/conversations/conversation-source-control'
import type { ConversationSourceControlRepository } from '../../../domain/ports/conversation-source-control-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import { withConversationHistoryAuthority } from './conversation-history-context'
import {
  lockConversationSource,
  readConversationSourceControl,
} from './conversation-source-control'
import type { Database } from './db'
import {
  conversationSourceControls as controls,
  conversationSourceOperations as operations,
} from './schema'

function digest(actor: string, command: FreezeConversationSource) {
  return sha256Hex(stableJson({ purpose: 'freeze_conversation_source_v1', actor, command }))
}
function toReceipt(
  row: typeof operations.$inferSelect,
  state: 'recorded' | 'replayed',
): ConversationSourceFreezeReceipt {
  const command = FreezeConversationSourceSchema.parse(row.command)
  if (
    row.source !== CONVERSATION_SOURCE ||
    command.id !== row.id ||
    row.requestHash !== digest(row.actorId, command) ||
    command.expectedVersion !== row.expectedVersion ||
    row.expectedVersion !== 0 ||
    row.version !== 1 ||
    row.mode !== 'frozen'
  )
    throw new ConversationSourceConflictError()
  return {
    operationId: row.id,
    source: { mode: row.mode, version: row.version, operationId: row.id },
    performedBy: row.actorId,
    createdAt: row.createdAt.toISOString(),
    state,
  }
}

export class DrizzleConversationSourceControlRepository
  implements ConversationSourceControlRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  freeze(input: ResolvedStaffConversationAuthorization, commandInput: FreezeConversationSource) {
    const command = FreezeConversationSourceSchema.parse(commandInput)
    return withConversationHistoryAuthority(
      this.db,
      input,
      this.clock,
      true,
      async (tx, authority, at) => {
        await lockConversationSource(tx, true)
        const [previous] = await tx.select().from(operations).where(eq(operations.id, command.id)),
          requestHash = digest(authority.request.actor.userId, command)
        if (previous) {
          if (
            previous.actorId !== authority.request.actor.userId ||
            previous.requestHash !== requestHash
          )
            throw new ConversationSourceConflictError()
          return toReceipt(previous, 'replayed')
        }
        const current = await readConversationSourceControl(tx)
        if (
          current.mode !== 'legacy' ||
          current.version !== 0 ||
          current.operationId !== null ||
          current.version !== command.expectedVersion
        )
          throw new ConversationSourceConflictError()
        const [recorded] = await tx
          .insert(operations)
          .values({
            id: command.id,
            source: CONVERSATION_SOURCE,
            expectedVersion: current.version,
            version: current.version + 1,
            mode: 'frozen',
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
        if (!recorded) throw new ConversationSourceConflictError()
        await tx
          .update(controls)
          .set({ mode: 'frozen', version: recorded.version, operationId: recorded.id })
          .where(eq(controls.source, CONVERSATION_SOURCE))
        return toReceipt(recorded, 'recorded')
      },
    )
  }
}
