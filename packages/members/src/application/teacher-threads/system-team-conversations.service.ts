import {
  ConversationReceiptSchema,
  ConversationRecipientPageSchema,
  ConversationSubmissionTargetSchema,
  ConversationViewSchema,
  TeamConversationPageSchema,
} from '@sistemazero/core/conversations'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  PedagogicalObservationHistorySchema,
  PedagogicalObservationSaveSchema,
} from '@sistemazero/core/pedagogical-observations'
import {
  type StaffConversationRequest,
  StaffConversationRequestSchema,
  StaffRecipientDirectoryQuerySchema,
} from '@sistemazero/core/staff'
import {
  StaffConversationReplySchema,
  StaffConversationStartSchema,
  StaffConversationSubmissionStartSchema,
  StaffConversationWorkflowSchema,
} from '../../domain/conversations/learning-conversation'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import { captureStaffRecipientDirectory } from '../../domain/conversations/staff-recipient-directory'
import { SystemTeamConversationInboxQuerySchema } from '../../domain/conversations/system-team-conversation-inbox'
import { MarkSystemTeamConversationsReadSchema } from '../../domain/conversations/system-team-conversation-read'
import { LearningStorageUnavailableError } from '../../domain/learning/learning-storage.errors'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'
import type { StaffConversationRepository } from '../../domain/ports/staff-conversation-repository.port'
import type { StaffLearnerLessonProgressReader } from '../../domain/ports/staff-learner-lesson-progress-reader.port'
import type { StaffRecipientDirectorySource } from '../../domain/ports/staff-recipient-directory.port'
import type { SystemTeamConversationInboxReader } from '../../domain/ports/system-team-conversation-inbox-reader.port'
import type { SystemTeamConversationReadRepository } from '../../domain/ports/system-team-conversation-read-repository.port'
import type { SystemTeamConversationTargetReader } from '../../domain/ports/system-team-conversation-target-reader.port'
import {
  conversationInboxCursor,
  conversationMessageCursor,
  encodeConversationCursor,
} from './learner-conversations.service'

/** Existing global-team attendance policy; no institutional or financial ownership grant. */
export class SystemTeamConversationsService {
  constructor(
    private readonly deps: {
      authority: StaffConversationAuthority
      targets: SystemTeamConversationTargetReader
      conversations: StaffConversationRepository
      inbox: SystemTeamConversationInboxReader
      reads: SystemTeamConversationReadRepository
      directory: StaffRecipientDirectorySource
      progress: StaffLearnerLessonProgressReader
      clock: () => Date
    },
  ) {}
  private async own(
    actor: StaffConversationRequest['actor'],
    action: StaffConversationRequest['action'],
  ) {
    const request = StaffConversationRequestSchema.parse({ actor, action })
    let proof: Awaited<ReturnType<StaffConversationAuthority['read']>>
    try {
      proof = await this.deps.authority.read(request)
    } catch {
      throw new StaffConversationAuthorityUnavailableError()
    }
    if (
      proof.request.actor.userId !== request.actor.userId ||
      proof.request.actor.sessionId !== request.actor.sessionId ||
      proof.request.action !== request.action
    )
      throw new StaffConversationAuthorityUnavailableError()
    if (proof.state !== 'resolved')
      throw new ForbiddenError('Esta conversa exige autorização atual da equipe.')
    return captureStaffConversationWindow(proof, action, this.deps.clock)
  }
  async list(
    actor: StaffConversationRequest['actor'],
    input: Omit<Parameters<SystemTeamConversationInboxReader['read']>[1], 'before'> & {
      before?: string
    },
  ) {
    const query = SystemTeamConversationInboxQuerySchema.parse({
        ...input,
        before: conversationInboxCursor(input.before),
      }),
      current = await this.own(actor, 'read'),
      result = await this.deps.inbox.read(current.authorization, query)
    current.assertCurrent()
    const profileIds = result.conversations.flatMap((row) =>
      row.subject.kind === 'learner_profile' ? [row.subject.profileId] : [],
    )
    const names = new Map<string, string>()
    if (profileIds.length) {
      const request = {
          actor: current.authorization.request.actor,
          query: { kind: 'select' as const, profileIds: [...new Set(profileIds)] },
        },
        directory = captureStaffRecipientDirectory(
          await this.deps.directory.read(request),
          request,
          this.deps.clock,
        )
      current.assertCurrent()
      directory.assertCurrent()
      for (const row of directory.directory.records)
        if (row.profile) names.set(row.profileId, row.profile.displayName)
    }
    return TeamConversationPageSchema.parse({
      threads: result.conversations.map((row) => ({
        ...row,
        displayName:
          row.subject.kind === 'learner_profile'
            ? (names.get(row.subject.profileId) ?? null)
            : undefined,
      })),
      total: result.total,
      unreadCount: result.unreadCount,
      nextCursor: result.nextCursor ? encodeConversationCursor(result.nextCursor) : null,
    })
  }
  async recipientChoices(actor: StaffConversationRequest['actor'], input: unknown) {
    const query = StaffRecipientDirectoryQuerySchema.parse(input),
      request = { actor, query },
      current = captureStaffRecipientDirectory(
        await this.deps.directory.read(request),
        request,
        this.deps.clock,
      )
    const result = ConversationRecipientPageSchema.parse({
      items: current.directory.records.flatMap((row) =>
        row.profile?.status === 'active' &&
        row.profile.admissionState === 'ready' &&
        row.profile.custody &&
        row.profile.familyState !== 'closed'
          ? [
              {
                subject: { kind: 'learner_profile', profileId: row.profileId },
                displayName: row.profile.displayName,
              },
            ]
          : [],
      ),
      nextCursor: current.directory.page.nextCursor,
      total: current.directory.page.total,
    })
    current.assertCurrent()
    return result
  }
  async unread(actor: StaffConversationRequest['actor'], audience?: 'kids' | 'adult') {
    const current = await this.own(actor, 'read')
    let count = 0
    for (const space of audience ? [audience] : (['kids', 'adult'] as const)) {
      const result = await this.deps.inbox.read(current.authorization, {
        audience: space,
        limit: 1,
      })
      current.assertCurrent()
      count += result.unreadCount
    }
    return { count }
  }
  async read(actor: StaffConversationRequest['actor'], idInput: string, before?: string) {
    const id = IdentityUuidSchema.parse(idInput),
      cursor = conversationMessageCursor(before),
      current = await this.own(actor, 'read'),
      target = await this.deps.targets.byId(current.authorization, id)
    current.assertCurrent()
    const result = await this.deps.conversations.read(current.authorization, target, id, cursor)
    current.assertCurrent()
    return ConversationViewSchema.parse({
      ...result.conversation,
      lastMessageAt: result.conversation.lastMessageAt.toISOString(),
      createdAt: result.conversation.createdAt.toISOString(),
      studentLastReadAt: result.conversation.studentLastReadAt?.toISOString() ?? null,
      messages: result.messages.map((message) => ({
        ...message,
        createdAt: message.createdAt.toISOString(),
      })),
      nextCursor: result.nextCursor ? encodeConversationCursor(result.nextCursor) : null,
    })
  }
  async observations(
    actor: StaffConversationRequest['actor'],
    idInput: string,
    input?: unknown,
    authorName?: string | null,
  ) {
    const id = IdentityUuidSchema.parse(idInput),
      command = input === undefined ? undefined : PedagogicalObservationSaveSchema.parse(input)
    const current = await this.own(actor, command ? 'reply' : 'read'),
      target = await this.deps.targets.byId(current.authorization, id)
    current.assertCurrent()
    const result = command
      ? await this.deps.progress.saveObservation(
          current.authorization,
          target,
          id,
          command,
          authorName,
        )
      : await this.deps.progress.observations(current.authorization, target, id)
    current.assertCurrent()
    return PedagogicalObservationHistorySchema.parse(result)
  }
  async review(actor: StaffConversationRequest['actor'], idInput: string) {
    const id = IdentityUuidSchema.parse(idInput),
      current = await this.own(actor, 'read'),
      target = await this.deps.targets.byId(current.authorization, id)
    current.assertCurrent()
    const result = await this.deps.progress.read(current.authorization, target, id)
    current.assertCurrent()
    return result
  }
  async report(
    actor: StaffConversationRequest['actor'],
    idInput: string,
    beforeEvidenceId?: string,
  ) {
    const id = IdentityUuidSchema.parse(idInput),
      before =
        beforeEvidenceId === undefined ? undefined : IdentityUuidSchema.parse(beforeEvidenceId),
      current = await this.own(actor, 'read'),
      target = await this.deps.targets.byId(current.authorization, id)
    current.assertCurrent()
    const result = await this.deps.progress.report(current.authorization, target, id, before)
    current.assertCurrent()
    return result
  }
  async evidencePage(actor: StaffConversationRequest['actor'], id: string, before?: string) {
    const report = await this.report(actor, id, before)
    if (
      !Array.isArray(report.evidence) ||
      (report.evidenceNextCursor !== null && typeof report.evidenceNextCursor !== 'string')
    )
      throw new LearningStorageUnavailableError()
    return { items: report.evidence, nextCursor: report.evidenceNextCursor }
  }
  async evidence(actor: StaffConversationRequest['actor'], idInput: string, evidenceInput: string) {
    const id = IdentityUuidSchema.parse(idInput),
      evidenceId = IdentityUuidSchema.parse(evidenceInput),
      current = await this.own(actor, 'read'),
      target = await this.deps.targets.byId(current.authorization, id)
    current.assertCurrent()
    const result = await this.deps.progress.evidence(current.authorization, target, id, evidenceId)
    current.assertCurrent()
    return result
  }
  async pintaEvidence(
    actor: StaffConversationRequest['actor'],
    idInput: string,
    evidenceInput: string,
  ) {
    const id = IdentityUuidSchema.parse(idInput),
      evidenceId = IdentityUuidSchema.parse(evidenceInput),
      current = await this.own(actor, 'read'),
      target = await this.deps.targets.byId(current.authorization, id)
    current.assertCurrent()
    const result = await this.deps.progress.pintaEvidence(
      current.authorization,
      target,
      id,
      evidenceId,
    )
    current.assertCurrent()
    return result
  }
  async submissionTarget(
    actor: StaffConversationRequest['actor'],
    input: Parameters<SystemTeamConversationTargetReader['bySubmission']>[1],
  ) {
    const current = await this.own(actor, 'read'),
      source = await this.deps.targets.bySubmission(current.authorization, input)
    current.assertCurrent()
    return ConversationSubmissionTargetSchema.parse({
      subject: source.target.subject,
      audience: source.target.scope.audience,
      ...source.metadata,
    })
  }
  async startForSubmission(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = StaffConversationSubmissionStartSchema.parse(input),
      current = await this.own(actor, 'reply'),
      source = await this.deps.targets.bySubmission(current.authorization, {
        userId: command.userId,
        blockId: command.blockId,
      })
    current.assertCurrent()
    let directory: ReturnType<typeof captureStaffRecipientDirectory> | null = null
    if (source.target.subject.kind === 'learner_profile') {
      const request = {
        actor: current.authorization.request.actor,
        query: { kind: 'select' as const, profileIds: [source.target.subject.profileId] },
      }
      directory = captureStaffRecipientDirectory(
        await this.deps.directory.read(request),
        request,
        this.deps.clock,
      )
      current.assertCurrent()
    }
    const result = await this.deps.conversations.startForSubmission(
      current.authorization,
      source.target,
      directory?.directory ?? null,
      command,
    )
    current.assertCurrent()
    directory?.assertCurrent()
    return ConversationReceiptSchema.parse(result)
  }
  async byContext(
    actor: StaffConversationRequest['actor'],
    input: Parameters<SystemTeamConversationTargetReader['byContext']>[1],
    before?: string,
  ) {
    const cursor = conversationMessageCursor(before),
      current = await this.own(actor, 'read'),
      found = await this.deps.targets.byContext(current.authorization, input)
    current.assertCurrent()
    if (!found) return { thread: null }
    const result = await this.deps.conversations.read(
      current.authorization,
      found.target,
      found.id,
      cursor,
    )
    current.assertCurrent()
    return {
      thread: ConversationViewSchema.parse({
        ...result.conversation,
        lastMessageAt: result.conversation.lastMessageAt.toISOString(),
        createdAt: result.conversation.createdAt.toISOString(),
        studentLastReadAt: result.conversation.studentLastReadAt?.toISOString() ?? null,
        messages: result.messages.map((message) => ({
          ...message,
          createdAt: message.createdAt.toISOString(),
        })),
        nextCursor: result.nextCursor ? encodeConversationCursor(result.nextCursor) : null,
      }),
    }
  }
  async reply(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = StaffConversationReplySchema.parse(input),
      current = await this.own(actor, 'reply'),
      target = await this.deps.targets.byId(current.authorization, command.conversationId)
    current.assertCurrent()
    const result = await this.deps.conversations.reply(current.authorization, target, command)
    current.assertCurrent()
    return ConversationReceiptSchema.parse(result)
  }
  async start(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = StaffConversationStartSchema.parse(input),
      current = await this.own(actor, 'reply'),
      request = {
        actor: current.authorization.request.actor,
        query: { kind: 'select' as const, profileIds: [command.profileId] },
      },
      directory = captureStaffRecipientDirectory(
        await this.deps.directory.read(request),
        request,
        this.deps.clock,
      )
    current.assertCurrent()
    const result = await this.deps.conversations.start(
      current.authorization,
      directory.directory,
      command,
    )
    current.assertCurrent()
    directory.assertCurrent()
    return ConversationReceiptSchema.parse(result)
  }
  async setWorkflow(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = StaffConversationWorkflowSchema.parse(input),
      current = await this.own(actor, 'manage'),
      target = await this.deps.targets.byId(current.authorization, command.conversationId)
    current.assertCurrent()
    const result = await this.deps.conversations.setWorkflow(current.authorization, target, command)
    current.assertCurrent()
    return {
      ...result,
      lastMessageAt: result.lastMessageAt.toISOString(),
      createdAt: result.createdAt.toISOString(),
      studentLastReadAt: result.studentLastReadAt?.toISOString() ?? null,
    }
  }
  async markRead(actor: StaffConversationRequest['actor'], idInput: string) {
    const id = IdentityUuidSchema.parse(idInput),
      current = await this.own(actor, 'read'),
      target = await this.deps.targets.byId(current.authorization, id)
    current.assertCurrent()
    await this.deps.conversations.markRead(current.authorization, target, id)
    current.assertCurrent()
    return { ok: true as const }
  }
  async markSelectedRead(actor: StaffConversationRequest['actor'], input: unknown) {
    const command = MarkSystemTeamConversationsReadSchema.parse(input),
      current = await this.own(actor, 'read'),
      result = await this.deps.reads.mark(current.authorization, command)
    current.assertCurrent()
    return result
  }
}
