import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type {
  ResolvedStaffConversationAuthorization,
  StaffRecipientDirectory,
} from '@sistemazero/core/staff'
import { and, eq, gt, sql } from 'drizzle-orm'
import {
  type LearningConversationCursor,
  LearningConversationCursorSchema,
  type StaffConversationReply,
  StaffConversationReplySchema,
  type StaffConversationStart,
  StaffConversationStartSchema,
  type StaffConversationSubmissionStart,
  StaffConversationSubmissionStartSchema,
  type StaffConversationTarget,
  StaffConversationTargetSchema,
  type StaffConversationWorkflow,
  StaffConversationWorkflowSchema,
} from '../../../domain/conversations/learning-conversation'
import { captureStaffConversationWindow } from '../../../domain/conversations/staff-conversation-authorization'
import { captureStaffRecipientDirectory } from '../../../domain/conversations/staff-recipient-directory'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import type {
  AcceptedHubModerationScope,
  HubModerationMessageRequest,
} from '../../../domain/learning/hub-moderation-delivery'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { StaffConversationRepository } from '../../../domain/ports/staff-conversation-repository.port'
import { stableJson } from '../../../domain/shared/stable-json'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { institutionalSubjectOriginOn } from './institutional-subject-origin'
import {
  findOwnedLearningConversation,
  readLearningConversationCourseTitle,
  readLearningConversationMessagePage,
  toLearningConversationView,
} from './learning-conversation.repository'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  learningConversations as conversations,
  learningConversationMessages as messages,
  learningConversationStaffReads as staffReads,
} from './schema'
import { withStaffConversationContext } from './staff-conversation-context'
import { readQualifiedConversationSubmissionTarget } from './system-team-conversation-target.reader'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export async function recordStaffRead(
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

export async function appendStaffConversationMessage(
  tx: Transaction,
  identity: LearningStorageIdentity,
  target: StaffConversationTarget,
  command: StaffConversationReply,
  staffId: string,
  at: Date,
  request:
    | StaffConversationReply
    | StaffConversationStart
    | StaffConversationSubmissionStart
    | HubModerationMessageRequest = command,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const row = await findOwnedLearningConversation(
    tx,
    identity,
    target.scope,
    command.conversationId,
    true,
  )
  await beforeSql()
  const [previous] = await tx.select().from(messages).where(eq(messages.id, command.id))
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
      stableJson(previous.request) !== stableJson(request)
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
  await beforeSql()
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
        request,
        createdAt: at,
      })
      .onConflictDoNothing({ target: messages.id })
      .returning({ id: messages.id })
  if (!inserted) throw new LearningConflictError()
  await beforeSql()
  await tx
    .update(conversations)
    .set({
      lastMessageSequence: sequence,
      workflowStatus: 'waiting_student',
      lastMessageAt: sql`greatest(${conversations.lastMessageAt},${at.toISOString()}::timestamptz)`,
    })
    .where(eq(conversations.id, row.id))
  await beforeSql()
  await recordStaffRead(tx, row.id, staffId, sequence, at)
  return {
    conversationId: row.id,
    messageId: command.id,
    createdAt: at.toISOString(),
    state: 'recorded' as const,
  }
}

/** Caller holds subject/account and canonical-source locks. A nonce never adopts another subject's row. */
async function startLockedConversation(
  tx: Transaction,
  identity: LearningStorageIdentity,
  target: StaffConversationTarget,
  command: Omit<StaffConversationStart, 'profileId' | 'contextType'> & {
    contextType: StaffConversationStart['contextType'] | 'mural_publication'
  },
  request: StaffConversationStart | StaffConversationSubmissionStart | HubModerationMessageRequest,
  staffId: string,
  at: Date,
  beforeSql: () => Promise<void> = async () => {},
) {
  const subjectId = identity.kind === 'learner_profile' ? identity.profileId : identity.accountId,
    creator =
      identity.kind === 'learner_profile' ? identity.creatorAccountSnapshotId : identity.accountId
  await beforeSql()
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`staff-conversation-start:${command.id}`},0))`,
  )
  await beforeSql()
  const [previousMessage] = await tx.select().from(messages).where(eq(messages.id, command.id))
  let row: typeof conversations.$inferSelect | undefined
  const owned = and(
    eq(conversations.subjectKind, identity.kind),
    eq(conversations.subjectId, subjectId),
    eq(conversations.audience, target.scope.audience),
    eq(conversations.scopeKey, target.scope.scopeKey),
  )
  if (previousMessage) {
    await beforeSql()
    const [previous] = await tx
      .select()
      .from(conversations)
      .where(and(owned, eq(conversations.id, previousMessage.conversationId)))
      .for('update')
    if (!previous) throw new LearningConflictError()
    row = previous
  } else if (command.contextRef !== null) {
    await beforeSql()
    const [existing] = await tx
      .select()
      .from(conversations)
      .where(
        and(
          owned,
          eq(conversations.contextType, command.contextType),
          eq(conversations.contextRef, command.contextRef),
        ),
      )
      .for('update')
    row = existing
  }
  if (!row) {
    await beforeSql()
    const [created] = await tx
      .insert(conversations)
      .values({
        id: command.id,
        subjectKind: identity.kind,
        subjectId,
        creatorAccountSnapshotId: creator,
        ...(await institutionalSubjectOriginOn(tx, identity)),
        ...target.scope,
        ...command.metadata,
        contextType: command.contextType,
        contextRef: command.contextRef,
        workflowStatus: 'waiting_teacher',
        lastMessageSequence: 0,
        studentReadSequence: 0,
        lastMessageAt: at,
        createdAt: at,
      })
      .onConflictDoNothing({ target: conversations.id })
      .returning()
    if (!created) throw new LearningConflictError()
    row = created
  }
  if (
    row.creatorAccountSnapshotId !== creator ||
    row.courseId !== command.metadata.courseId ||
    row.lessonId !== command.metadata.lessonId ||
    row.contextType !== command.contextType ||
    row.contextRef !== command.contextRef
  )
    throw new LearningConflictError()
  return appendStaffConversationMessage(
    tx,
    identity,
    target,
    { id: command.id, conversationId: row.id, body: command.body, authorName: command.authorName },
    staffId,
    at,
    request,
    beforeSql,
  )
}

/** O chamador conserva o aceite Hub, lifecycle real e locks do sujeito na mesma TX. */
export async function appendAcceptedMuralMessage(
  tx: Transaction,
  scope: AcceptedHubModerationScope,
  at: Date,
  beforeSql: () => Promise<void>,
) {
  const source = scope.source,
    effect = source.effect
  scope.assertCurrent()
  if (effect.kind !== 'mural_moderation_message') throw new LearningConflictError()
  await beforeSql()
  await assertCanonicalConversationSource(tx)
  const identity = scope.identity,
    result = await startLockedConversation(
      tx,
      identity,
      {
        subject: { kind: 'learner_profile', profileId: identity.profileId },
        scope: { audience: 'kids', scopeKey: 'profile' },
      },
      {
        id: source.request.deliveryId,
        contextType: 'mural_publication',
        contextRef: effect.contentId,
        metadata: { courseId: null, lessonId: null, title: effect.title },
        body: effect.reason,
        authorName: effect.moderatorName,
      },
      {
        purpose: 'hub_moderation_message_v1',
        deliveryId: source.request.deliveryId,
        sourceHash: source.sourceHash,
        transitionId: source.decisionId,
      },
      source.moderatorId,
      at,
      beforeSql,
    )
  scope.assertCurrent()
  return result
}

/** Storage only, never a grant to a conversation. Server attendance authorization is a separate prerequisite. */
export class DrizzleStaffConversationRepository implements StaffConversationRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async startForSubmission(
    proof: ResolvedStaffConversationAuthorization,
    targetInput: StaffConversationTarget,
    directoryInput: StaffRecipientDirectory | null,
    input: StaffConversationSubmissionStart,
  ) {
    const command = StaffConversationSubmissionStartSchema.parse(input),
      target = StaffConversationTargetSchema.parse(targetInput),
      current = captureStaffConversationWindow(proof, 'reply', this.clock),
      staffId = current.authorization.request.actor.userId,
      subject = target.subject
    const directory =
      subject.kind === 'learner_profile' && directoryInput
        ? captureStaffRecipientDirectory(
            directoryInput,
            {
              actor: current.authorization.request.actor,
              query: { kind: 'select', profileIds: [subject.profileId] },
            },
            this.clock,
          )
        : null
    if (subject.kind === 'learner_profile') {
      const profile = directory?.directory.records[0]?.profile
      if (
        profile?.status !== 'active' ||
        profile.admissionState !== 'ready' ||
        !profile.custody ||
        profile.familyState === 'closed'
      )
        throw new ContentNotFoundError('Aprendiz indisponível para esta conversa.')
    } else if (directoryInput !== null) throw new LearningConflictError()
    return withStaffConversationContext(
      this.db,
      current.authorization,
      target,
      'reply',
      this.clock,
      true,
      async (tx, identity, at) => {
        directory?.assertCurrent()
        const source = await readQualifiedConversationSubmissionTarget(
          tx,
          command.userId,
          command.blockId,
        )
        if (
          stableJson(source.target) !== stableJson(target) ||
          stableJson(source.identity) !== stableJson(identity)
        )
          throw new LearningConflictError()
        const profile = directory?.directory.records[0]?.profile
        if (
          identity.kind === 'learner_profile' &&
          profile?.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId
        )
          throw new LearningConflictError()
        const result = await startLockedConversation(
          tx,
          identity,
          target,
          {
            id: command.id,
            contextType: 'studio_submission',
            contextRef: command.blockId,
            metadata: source.metadata,
            body: command.body,
            authorName: command.authorName,
          },
          command,
          staffId,
          at,
        )
        directory?.assertCurrent()
        return result
      },
    )
  }

  async start(
    proof: ResolvedStaffConversationAuthorization,
    directoryInput: StaffRecipientDirectory,
    input: StaffConversationStart,
  ) {
    const command = StaffConversationStartSchema.parse(input),
      current = captureStaffConversationWindow(proof, 'reply', this.clock),
      staffId = current.authorization.request.actor.userId,
      directory = captureStaffRecipientDirectory(
        directoryInput,
        {
          actor: current.authorization.request.actor,
          query: { kind: 'select', profileIds: [command.profileId] },
        },
        this.clock,
      ),
      profile = directory.directory.records[0]?.profile
    if (
      profile?.status !== 'active' ||
      profile.admissionState !== 'ready' ||
      !profile.custody ||
      profile.familyState === 'closed'
    )
      throw new ContentNotFoundError('Aprendiz indisponível para esta conversa.')
    const assertCurrent = () => {
      current.assertCurrent()
      directory.assertCurrent()
    }
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        assertCurrent()
        const deadline = Math.min(
          current.deadline,
          Date.parse(directory.directory.operator.validUntil),
        )
        await tx.execute(
          sql`select set_config('statement_timeout',${`${Math.max(1, deadline - this.clock().getTime())}ms`},true)`,
        )
        for (const id of [...new Set([staffId, profile.creatorAccountSnapshotId])].sort())
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${id}`},0))`,
          )
        await assertAdultNamespaceOpen(tx, staffId)
        await lockCanonicalLearnerProfile(tx, profile, new Date(current.assertCurrent()))
        await assertCanonicalConversationSource(tx)
        assertCurrent()
        const target = {
            subject: { kind: 'learner_profile' as const, profileId: profile.profileId },
            scope: { audience: 'kids' as const, scopeKey: 'profile' },
          },
          identity = {
            kind: 'learner_profile' as const,
            profileId: profile.profileId,
            creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
          }
        if (command.contextType === 'studio_submission') {
          if (!command.contextRef) throw new LearningConflictError()
          const source = await readQualifiedConversationSubmissionTarget(
            tx,
            profile.profileId,
            command.contextRef,
          )
          if (
            stableJson(source.target) !== stableJson(target) ||
            source.metadata.courseId !== command.metadata.courseId ||
            source.metadata.lessonId !== command.metadata.lessonId
          )
            throw new LearningConflictError()
        }
        const result = await startLockedConversation(
          tx,
          identity,
          target,
          command,
          command,
          staffId,
          new Date(current.assertCurrent()),
        )
        assertCurrent()
        return result
      }),
    )
  }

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
          conversation: toLearningConversationView(
            row,
            Boolean(unread),
            await readLearningConversationCourseTitle(tx, row.courseId),
          ),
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
      (tx, identity, at) =>
        appendStaffConversationMessage(tx, identity, target, command, staffId, at),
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
        const row = await findOwnedLearningConversation(tx, identity, target.scope, id, true)
        await recordStaffRead(tx, row.id, staffId, row.lastMessageSequence, at)
      },
    )
  }
}
