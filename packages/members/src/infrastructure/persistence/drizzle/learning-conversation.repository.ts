import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, desc, eq, gt, isNull, lt, sql } from 'drizzle-orm'
import {
  type LearningConversationCursor,
  LearningConversationCursorSchema,
  type LearningConversationInboxQuery,
  LearningConversationInboxQuerySchema,
  type LearningConversationMetadata,
  LearningConversationMetadataSchema,
  type LearningConversationPost,
  LearningConversationPostSchema,
  type LearningConversationScope,
  LearningConversationScopeSchema,
} from '../../../domain/conversations/learning-conversation'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type { LearningConversationRepository } from '../../../domain/ports/learning-conversation-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  learningConversations as conversations,
  learningConversationMessages as messages,
  teacherThreads,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Conversation = typeof conversations.$inferSelect

function toView(row: Conversation, unread: boolean) {
  return {
    id: row.id,
    contextType: row.contextType,
    contextRef: row.contextRef,
    courseId: row.courseId,
    lessonId: row.lessonId,
    title: row.title,
    workflowStatus: row.workflowStatus,
    lastMessageAt: row.lastMessageAt,
    studentLastReadAt: row.studentLastReadAt,
    unread,
    createdAt: row.createdAt,
  }
}

/** Migration fence, never a legacy read fallback. Removed only after qualified cutover. */
async function assertNoUnclassifiedHistory(tx: Transaction, identity: LearningStorageIdentity) {
  const coordinates = learningSubjectCoordinates(identity)
  const [unclassified] = await tx
    .select({ id: teacherThreads.id })
    .from(teacherThreads)
    .leftJoin(
      conversations,
      and(
        eq(conversations.id, teacherThreads.id),
        eq(conversations.subjectId, teacherThreads.userId),
        eq(conversations.audience, teacherThreads.audience),
      ),
    )
    .where(and(eq(teacherThreads.userId, coordinates.userId), isNull(conversations.id)))
    .limit(1)
  if (unclassified) throw new LearningSubjectClassificationRequiredError()
}

function owner(identity: LearningStorageIdentity, scope: LearningConversationScope) {
  if (identity.kind === 'learner_profile' && scope.audience !== 'kids')
    throw new ForbiddenError('Esta conversa não pertence a este espaço.')
  return learningSubjectCoordinates(identity)
}

function subjectWhere(identity: LearningStorageIdentity, scope: LearningConversationScope) {
  const coordinates = owner(identity, scope)
  return and(
    eq(conversations.subjectKind, identity.kind),
    eq(conversations.subjectId, coordinates.userId),
    eq(conversations.audience, scope.audience),
    eq(conversations.scopeKey, scope.scopeKey),
  )
}

function assertProvenance(
  row: Conversation,
  identity: LearningStorageIdentity,
  scope: LearningConversationScope,
) {
  const coordinates = owner(identity, scope)
  if (
    row.subjectKind !== identity.kind ||
    row.subjectId !== coordinates.userId ||
    row.creatorAccountSnapshotId !== coordinates.accountId ||
    row.audience !== scope.audience ||
    row.scopeKey !== scope.scopeKey
  )
    throw new LearningConflictError()
}

async function findOwned(
  tx: Transaction,
  identity: LearningStorageIdentity,
  scope: LearningConversationScope,
  id: string,
  lock = false,
) {
  const query = tx
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), subjectWhere(identity, scope)))
  const [row] = lock ? await query.for('update') : await query
  if (!row) throw new ContentNotFoundError('Conversa não encontrada.')
  assertProvenance(row, identity, scope)
  return row
}

/** Caller has already qualified the conversation, lifecycle and current purpose. */
export async function readLearningConversationMessagePage(
  tx: Transaction,
  id: string,
  before?: LearningConversationCursor,
) {
  const rows = await tx
    .select({
      id: messages.id,
      conversationId: messages.conversationId,
      sequence: messages.sequence,
      authorRole: messages.authorRole,
      authorId: messages.authorId,
      authorName: messages.authorName,
      body: messages.body,
      spoken: messages.spoken,
      helpContext: messages.helpContext,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(
      and(
        eq(messages.conversationId, id),
        before ? lt(messages.sequence, before.sequence) : undefined,
      ),
    )
    .orderBy(desc(messages.sequence))
    .limit(51)
  const page = rows.slice(0, 50),
    oldest = page[page.length - 1]
  return {
    messages: page.reverse().map((message) => ({
      id: message.id,
      threadId: message.conversationId,
      authorRole: message.authorRole,
      authorId: message.authorId,
      authorName: message.authorName,
      body: message.body,
      spoken: message.spoken,
      helpContext: message.helpContext,
      createdAt: message.createdAt,
    })),
    nextCursor: rows.length > 50 && oldest ? { sequence: oldest.sequence } : null,
  }
}

/** Canonical learner storage only. Access/routing decisions and staff/job purposes are separate. */
export class DrizzleLearningConversationRepository implements LearningConversationRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async list(
    context: LearningStorageContext,
    scopeInput: LearningConversationScope,
    input: LearningConversationInboxQuery = {},
  ) {
    const scope = LearningConversationScopeSchema.parse(scopeInput),
      query = LearningConversationInboxQuerySchema.parse(input),
      before = query.before
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      await assertNoUnclassifiedHistory(tx, identity)
      const unreadMessages = tx
        .select({ id: messages.id })
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, conversations.id),
            eq(messages.authorRole, 'teacher'),
            gt(messages.sequence, conversations.studentReadSequence),
          ),
        )
      const rows = await tx
        .select({
          conversation: conversations,
          exactTime: sql<string>`to_char(${conversations.lastMessageAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          lastMessagePreview: sql<string | null>`left(${messages.body},140)`,
          lastMessageRole: messages.authorRole,
          messageCount: tx.$count(messages, eq(messages.conversationId, conversations.id)),
          unread: sql<boolean>`exists(${unreadMessages})`,
        })
        .from(conversations)
        .leftJoin(
          messages,
          and(
            eq(messages.conversationId, conversations.id),
            eq(messages.sequence, conversations.lastMessageSequence),
          ),
        )
        .where(
          and(
            subjectWhere(identity, scope),
            before
              ? sql`(${conversations.lastMessageAt},${conversations.id})<(${before.lastMessageAt}::timestamptz,${before.id}::uuid)`
              : undefined,
          ),
        )
        .orderBy(desc(conversations.lastMessageAt), desc(conversations.id))
        .limit(query.limit + 1)
      for (const row of rows) assertProvenance(row.conversation, identity, scope)
      const page = rows.slice(0, query.limit),
        last = page[page.length - 1]
      return {
        conversations: page.map(({ conversation, exactTime: _exactTime, unread, ...summary }) => ({
          ...toView(conversation, unread),
          ...summary,
        })),
        nextCursor:
          rows.length > query.limit && last
            ? { lastMessageAt: last.exactTime, id: last.conversation.id }
            : null,
      }
    })
  }

  async post(
    context: LearningStorageContext,
    scopeInput: LearningConversationScope,
    commandInput: LearningConversationPost,
    metadataInput: LearningConversationMetadata,
  ) {
    const scope = LearningConversationScopeSchema.parse(scopeInput),
      command = LearningConversationPostSchema.parse(structuredClone(commandInput)),
      metadata = LearningConversationMetadataSchema.parse(metadataInput)
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, identity, at) => {
      const coordinates = owner(identity, scope)
      await assertNoUnclassifiedHistory(tx, identity)
      const [previous] = await tx
        .select({ message: messages, conversation: conversations })
        .from(messages)
        .innerJoin(conversations, eq(conversations.id, messages.conversationId))
        .where(eq(messages.id, command.id))
      if (previous) {
        assertProvenance(previous.conversation, identity, scope)
        const message = previous.message
        if (
          !message.request ||
          stableJson(message.request) !== stableJson(command) ||
          message.authorRole !== 'student' ||
          message.authorId !== coordinates.userId ||
          message.body !== command.body ||
          message.spoken !== command.spoken ||
          message.authorName !== command.authorName ||
          stableJson(message.helpContext) !== stableJson(command.helpContext)
        )
          throw new LearningConflictError()
        return {
          conversationId: previous.conversation.id,
          messageId: message.id,
          createdAt: message.createdAt.toISOString(),
          state: 'replayed' as const,
        }
      }
      let conversation: Conversation
      const target = command.target
      if (target.kind === 'conversation') {
        conversation = await findOwned(tx, identity, scope, target.conversationId, true)
      } else {
        // Same tuple in advisory, lookup and UNIQUE. JSON serialization prevents delimiter aliases.
        const key = stableJson([
          identity.kind,
          coordinates.userId,
          scope.audience,
          scope.scopeKey,
          target.contextType,
          target.contextRef,
        ])
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`learning-conversation:${key}`},0))`,
        )
        const [existing] =
          target.contextRef === null
            ? []
            : await tx
                .select()
                .from(conversations)
                .where(
                  and(
                    subjectWhere(identity, scope),
                    eq(conversations.contextType, target.contextType),
                    eq(conversations.contextRef, target.contextRef),
                  ),
                )
                .for('update')
        if (existing) {
          assertProvenance(existing, identity, scope)
          conversation = existing
        } else {
          const [created] = await tx
            .insert(conversations)
            .values({
              id: randomUUID(),
              subjectKind: identity.kind,
              subjectId: coordinates.userId,
              creatorAccountSnapshotId: coordinates.accountId,
              ...scope,
              ...metadata,
              contextType: target.contextType,
              contextRef: target.contextRef,
              workflowStatus: 'waiting_teacher',
              lastMessageAt: at,
              createdAt: at,
              lastMessageSequence: 0,
              studentReadSequence: 0,
            })
            .returning()
          if (!created) throw new LearningConflictError()
          conversation = created
        }
      }
      if (conversation.lastMessageSequence >= 2_147_483_647) throw new LearningConflictError()
      const sequence = conversation.lastMessageSequence + 1
      const [inserted] = await tx
        .insert(messages)
        .values({
          id: command.id,
          conversationId: conversation.id,
          sequence,
          authorRole: 'student',
          authorId: coordinates.userId,
          authorName: command.authorName,
          body: command.body,
          spoken: command.spoken,
          helpContext: command.helpContext,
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
          studentReadSequence: sequence,
          workflowStatus: 'waiting_teacher',
          lastMessageAt: sql`greatest(${conversations.lastMessageAt},${at.toISOString()}::timestamptz)`,
          studentLastReadAt: sql`greatest(${conversations.studentLastReadAt},${at.toISOString()}::timestamptz)`,
        })
        .where(eq(conversations.id, conversation.id))
      return {
        conversationId: conversation.id,
        messageId: command.id,
        createdAt: at.toISOString(),
        state: 'recorded' as const,
      }
    })
  }

  async read(
    context: LearningStorageContext,
    scopeInput: LearningConversationScope,
    idInput: string,
    beforeInput?: LearningConversationCursor,
  ) {
    const scope = LearningConversationScopeSchema.parse(scopeInput),
      id = IdentityUuidSchema.parse(idInput),
      before = beforeInput ? LearningConversationCursorSchema.parse(beforeInput) : undefined
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity) => {
      await assertNoUnclassifiedHistory(tx, identity)
      const row = await findOwned(tx, identity, scope, id)
      const [unread] = await tx
        .select({ id: messages.id })
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, id),
            eq(messages.authorRole, 'teacher'),
            gt(messages.sequence, row.studentReadSequence),
          ),
        )
        .limit(1)
      return {
        conversation: toView(row, Boolean(unread)),
        ...(await readLearningConversationMessagePage(tx, id, before)),
      }
    })
  }

  async markRead(
    context: LearningStorageContext,
    scopeInput: LearningConversationScope,
    idInput: string,
  ) {
    const scope = LearningConversationScopeSchema.parse(scopeInput),
      id = IdentityUuidSchema.parse(idInput)
    return withLearningStorageWrite(this.db, context, this.clock, async (tx, identity) => {
      await assertNoUnclassifiedHistory(tx, identity)
      const row = await findOwned(tx, identity, scope, id, true)
      const [last] = await tx
        .select({ sequence: messages.sequence, createdAt: messages.createdAt })
        .from(messages)
        .where(eq(messages.conversationId, id))
        .orderBy(desc(messages.sequence))
        .limit(1)
      await tx
        .update(conversations)
        .set({
          studentReadSequence: last?.sequence ?? 0,
          studentLastReadAt: last?.createdAt ?? row.createdAt,
        })
        .where(eq(conversations.id, id))
    })
  }
}

export {
  assertNoUnclassifiedHistory as assertNoUnclassifiedConversationHistory,
  findOwned as findOwnedLearningConversation,
  toView as toLearningConversationView,
}
