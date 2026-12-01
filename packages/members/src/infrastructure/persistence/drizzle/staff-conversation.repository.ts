import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { and, eq, gt, sql } from 'drizzle-orm'
import {
  type LearningConversationCursor,
  LearningConversationCursorSchema,
  type StaffConversationReply,
  StaffConversationReplySchema,
  type StaffConversationTarget,
  StaffConversationTargetSchema,
  type StaffConversationWorkflow,
  StaffConversationWorkflowSchema,
} from '../../../domain/conversations/learning-conversation'
import { captureStaffConversationWindow } from '../../../domain/conversations/staff-conversation-authorization'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { StaffConversationRepository } from '../../../domain/ports/staff-conversation-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import {
  assertNoUnclassifiedConversationHistory,
  findOwnedLearningConversation,
  readLearningConversationMessagePage,
  toLearningConversationView,
} from './learning-conversation.repository'
import {
  learningConversations as conversations,
  learningConversationMessages as messages,
  learningConversationStaffReads as staffReads,
} from './schema'
import { withStaffConversationContext } from './staff-conversation-context'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
async function recordStaffRead(
  tx: Transaction,
  conversationId: string,
  staffId: string,
  sequence: number,
  at: Date,
) {
  await tx
    .insert(staffReads)
    .values({ conversationId, staffUserId: staffId, readSequence: sequence, readAt: at })
    .onConflictDoUpdate({
      target: [staffReads.conversationId, staffReads.staffUserId],
      set: {
        readSequence: sql`greatest(${staffReads.readSequence},${sequence})`,
        readAt: sql`greatest(${staffReads.readAt},${at.toISOString()}::timestamptz)`,
      },
    })
}

/** Storage only, never a grant to a conversation. Server attendance authorization is a separate prerequisite. */
export class DrizzleStaffConversationRepository implements StaffConversationRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async setWorkflow(
    input: ResolvedStaffConversationAuthorization,
    targetInput: StaffConversationTarget,
    commandInput: StaffConversationWorkflow,
  ) {
    const current = captureStaffConversationWindow(input, 'manage', this.clock),
      target = StaffConversationTargetSchema.parse(targetInput),
      command = StaffConversationWorkflowSchema.parse(commandInput),
      staffId = current.authorization.request.actor.userId
    return withStaffConversationContext(
      this.db,
      current.authorization,
      target,
      'manage',
      this.clock,
      true,
      async (tx, identity) => {
        await assertNoUnclassifiedConversationHistory(tx, identity)
        const row = await findOwnedLearningConversation(
          tx,
          identity,
          target.scope,
          command.conversationId,
          true,
        )
        if (
          row.lastMessageSequence !== command.expected.lastMessageSequence ||
          row.workflowStatus !== command.expected.workflowStatus
        )
          throw new LearningConflictError()
        const [updated] = await tx
          .update(conversations)
          .set({ workflowStatus: command.workflowStatus })
          .where(eq(conversations.id, row.id))
          .returning()
        if (!updated) throw new LearningConflictError()
        const [unread] = await tx.execute<{ present: boolean }>(sql`select exists(
          select 1 from ${messages} m where m.conversation_id=${row.id}::uuid and m.author_role='student' and m.sequence>
            coalesce((select r.read_sequence from ${staffReads} r where r.conversation_id=${row.id}::uuid and r.staff_user_id=${staffId}::uuid),0)
        ) as present`)
        return toLearningConversationView(updated, unread?.present ?? false)
      },
    )
  }

  async read(
    input: ResolvedStaffConversationAuthorization,
    targetInput: StaffConversationTarget,
    idInput: string,
    beforeInput?: LearningConversationCursor,
  ) {
    const current = captureStaffConversationWindow(input, 'read', this.clock),
      target = StaffConversationTargetSchema.parse(targetInput),
      id = IdentityUuidSchema.parse(idInput),
      before = beforeInput ? LearningConversationCursorSchema.parse(beforeInput) : undefined,
      staffId = current.authorization.request.actor.userId
    return withStaffConversationContext(
      this.db,
      current.authorization,
      target,
      'read',
      this.clock,
      false,
      async (tx, identity) => {
        await assertNoUnclassifiedConversationHistory(tx, identity)
        const row = await findOwnedLearningConversation(tx, identity, target.scope, id),
          [read] = await tx
            .select()
            .from(staffReads)
            .where(and(eq(staffReads.conversationId, id), eq(staffReads.staffUserId, staffId))),
          [unread] = await tx
            .select({ id: messages.id })
            .from(messages)
            .where(
              and(
                eq(messages.conversationId, id),
                eq(messages.authorRole, 'student'),
                gt(messages.sequence, read?.readSequence ?? 0),
              ),
            )
            .limit(1)
        return {
          conversation: toLearningConversationView(row, Boolean(unread)),
          ...(await readLearningConversationMessagePage(tx, id, before)),
        }
      },
    )
  }

  async reply(
    input: ResolvedStaffConversationAuthorization,
    targetInput: StaffConversationTarget,
    commandInput: StaffConversationReply,
  ) {
    const current = captureStaffConversationWindow(input, 'reply', this.clock),
      target = StaffConversationTargetSchema.parse(targetInput),
      command = StaffConversationReplySchema.parse(commandInput),
      staffId = current.authorization.request.actor.userId
    return withStaffConversationContext(
      this.db,
      current.authorization,
      target,
      'reply',
      this.clock,
      true,
      async (tx, identity, at) => {
        await assertNoUnclassifiedConversationHistory(tx, identity)
        const row = await findOwnedLearningConversation(
            tx,
            identity,
            target.scope,
            command.conversationId,
            true,
          ),
          [previous] = await tx.select().from(messages).where(eq(messages.id, command.id))
        if (previous) {
          if (
            previous.conversationId !== row.id ||
            previous.authorRole !== 'teacher' ||
            previous.authorId !== staffId ||
            previous.body !== command.body ||
            previous.authorName !== command.authorName ||
            previous.spoken ||
            previous.helpContext !== null ||
            !previous.request ||
            stableJson(previous.request) !== stableJson(command)
          )
            throw new LearningConflictError()
          return {
            conversationId: row.id,
            messageId: previous.id,
            createdAt: previous.createdAt.toISOString(),
            state: 'replayed' as const,
          }
        }
        if (row.lastMessageSequence >= 2_147_483_647) throw new LearningConflictError()
        const sequence = row.lastMessageSequence + 1,
          [inserted] = await tx
            .insert(messages)
            .values({
              id: command.id,
              conversationId: row.id,
              sequence,
              authorRole: 'teacher',
              authorId: staffId,
              authorName: command.authorName,
              body: command.body,
              spoken: false,
              helpContext: null,
              request: command,
              createdAt: at,
            })
            .onConflictDoNothing({ target: messages.id })
            .returning({ id: messages.id })
        if (!inserted) throw new LearningConflictError()
        await tx
          .update(conversations)
          .set({
            lastMessageSequence: sequence,
            workflowStatus: 'waiting_student',
            lastMessageAt: sql`greatest(${conversations.lastMessageAt},${at.toISOString()}::timestamptz)`,
          })
          .where(eq(conversations.id, row.id))
        await recordStaffRead(tx, row.id, staffId, sequence, at)
        return {
          conversationId: row.id,
          messageId: command.id,
          createdAt: at.toISOString(),
          state: 'recorded' as const,
        }
      },
    )
  }

  async markRead(
    input: ResolvedStaffConversationAuthorization,
    targetInput: StaffConversationTarget,
    idInput: string,
  ) {
    const current = captureStaffConversationWindow(input, 'read', this.clock),
      target = StaffConversationTargetSchema.parse(targetInput),
      id = IdentityUuidSchema.parse(idInput),
      staffId = current.authorization.request.actor.userId
    return withStaffConversationContext(
      this.db,
      current.authorization,
      target,
      'read',
      this.clock,
      true,
      async (tx, identity, at) => {
        await assertNoUnclassifiedConversationHistory(tx, identity)
        const row = await findOwnedLearningConversation(tx, identity, target.scope, id, true)
        await recordStaffRead(tx, row.id, staffId, row.lastMessageSequence, at)
      },
    )
  }
}
