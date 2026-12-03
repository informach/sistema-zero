import { randomUUID } from 'node:crypto'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import {
  type LearningConversationMetadata,
  LearningConversationPostSchema,
  type LearningConversationScope,
} from '../../src/domain/conversations/learning-conversation'
import { captureStaffConversationWindow } from '../../src/domain/conversations/staff-conversation-authorization'
import { captureStaffRecipientDirectory } from '../../src/domain/conversations/staff-recipient-directory'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import { captureLearningStorageWindow } from '../../src/domain/learning/learning-storage-window'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import type {
  LearningConversationRepository,
  LearningConversationView,
} from '../../src/domain/ports/learning-conversation-repository.port'
import type { StaffConversationRepository } from '../../src/domain/ports/staff-conversation-repository.port'
import type { SystemTeamConversationInboxReader } from '../../src/domain/ports/system-team-conversation-inbox-reader.port'
import type { SystemTeamConversationReadRepository } from '../../src/domain/ports/system-team-conversation-read-repository.port'
import type { SystemTeamConversationTargetReader } from '../../src/domain/ports/system-team-conversation-target-reader.port'
import type { TeacherMessageRecord } from '../../src/domain/ports/teacher-thread-repository.port'
import { stableJson } from '../../src/domain/shared/stable-json'

interface Record {
  identity: LearningStorageIdentity
  scope: LearningConversationScope
  view: LearningConversationView
  messages: TeacherMessageRecord[]
  studentRead: number
  staffRead: Map<string, number>
}
const subjectId = (identity: LearningStorageIdentity) =>
  identity.kind === 'learner_profile' ? identity.profileId : identity.accountId
const exact = (at: Date) => at.toISOString().replace(/(\.\d{3})Z$/, '$1000Z')

/** HTTP fixture only. SQL cutover, lease and locking are proved separately against PostgreSQL. */
export class InMemoryNativeConversations {
  private readonly records = new Map<string, Record>()
  private readonly requests = new Map<string, { conversationId: string; request: string }>()
  private readonly submissionContexts = new Map<
    string,
    {
      identity: LearningStorageIdentity
      scope: LearningConversationScope
      metadata: LearningConversationMetadata
    }
  >()
  constructor(
    private readonly clock: () => Date,
    private readonly courseTitle?: (courseId: string) => string | null,
    private readonly submission?: (
      userId: string,
      blockId: string,
    ) => { accountId: string | null; lessonId: string; courseId: string } | null,
  ) {}
  /** Captured from the native delivery callback, not reconstructed from IDs or catalogue audience. */
  registerSubmissionContext(
    context: LearningStorageContext,
    scope: LearningConversationScope,
    blockId: string,
    metadata: LearningConversationMetadata,
  ) {
    const current = this.current(context, scope),
      key = stableJson([subjectId(current.identity), blockId]),
      old = this.submissionContexts.get(key)
    if (old && stableJson(old.identity) !== stableJson(current.identity))
      throw new LearningConflictError()
    this.submissionContexts.set(key, {
      identity: current.identity,
      scope: structuredClone(scope),
      metadata: structuredClone(metadata),
    })
  }
  private submissionTarget(userId: string, blockId: string) {
    const row = this.submission?.(userId, blockId)
    if (!row) throw new ContentNotFoundError('Entrega não encontrada.')
    const context = this.submissionContexts.get(stableJson([userId, blockId]))
    if (!context || row.accountId === null) throw new LearningSubjectClassificationRequiredError()
    const creator =
      context.identity.kind === 'learner_profile'
        ? context.identity.creatorAccountSnapshotId
        : context.identity.accountId
    if (
      creator !== row.accountId ||
      context.metadata.lessonId !== row.lessonId ||
      context.metadata.courseId !== row.courseId
    )
      throw new LearningConflictError()
    return context
  }
  private owned(identity: LearningStorageIdentity, scope: LearningConversationScope, id: string) {
    const row = this.records.get(id)
    if (
      !row ||
      stableJson(row.identity) !== stableJson(identity) ||
      stableJson(row.scope) !== stableJson(scope)
    )
      throw new ContentNotFoundError('Conversa não encontrada.')
    return row
  }
  private current(context: LearningStorageContext, scope: LearningConversationScope) {
    const current = captureLearningStorageWindow(context, this.clock)
    if (current.identity.kind === 'learner_profile' && scope.audience !== 'kids')
      throw new ContentNotFoundError('Conversa não encontrada.')
    return current
  }
  private create(
    identity: LearningStorageIdentity,
    scope: LearningConversationScope,
    context: Pick<
      LearningConversationView,
      'contextType' | 'contextRef' | 'courseId' | 'lessonId' | 'title'
    >,
    id: string = randomUUID(),
  ) {
    const now = this.clock(),
      row: Record = {
        identity: structuredClone(identity),
        scope: structuredClone(scope),
        studentRead: 0,
        staffRead: new Map(),
        messages: [],
        view: {
          ...context,
          id,
          subject:
            identity.kind === 'learner_profile'
              ? { kind: 'learner_profile', profileId: identity.profileId }
              : { kind: 'adult_account', accountId: identity.accountId },
          audience: scope.audience,
          workflowStatus: 'waiting_teacher',
          lastMessageSequence: 0,
          lastMessageAt: now,
          studentLastReadAt: null,
          unread: false,
          createdAt: now,
        },
      }
    this.records.set(id, row)
    return row
  }
  private append(
    row: Record,
    id: string,
    request: unknown,
    input: Pick<
      TeacherMessageRecord,
      'authorRole' | 'authorId' | 'authorName' | 'body' | 'spoken' | 'helpContext'
    >,
  ) {
    const canonical = stableJson(request),
      old = this.requests.get(id)
    if (old) {
      if (old.conversationId !== row.view.id || old.request !== canonical)
        throw new LearningConflictError()
      const message = row.messages.find((message) => message.id === id)
      if (!message) throw new LearningConflictError()
      return {
        conversationId: row.view.id,
        messageId: id,
        createdAt: message.createdAt.toISOString(),
        state: 'replayed' as const,
      }
    }
    const createdAt = this.clock()
    row.messages.push({ ...input, id, threadId: row.view.id, createdAt })
    row.view.lastMessageSequence++
    row.view.lastMessageAt = createdAt
    row.view.workflowStatus = input.authorRole === 'student' ? 'waiting_teacher' : 'waiting_student'
    if (input.authorRole === 'student') {
      row.studentRead = row.view.lastMessageSequence
      row.view.studentLastReadAt = createdAt
    } else if (input.authorId) row.staffRead.set(input.authorId, row.view.lastMessageSequence)
    this.requests.set(id, { conversationId: row.view.id, request: canonical })
    return {
      conversationId: row.view.id,
      messageId: id,
      createdAt: createdAt.toISOString(),
      state: 'recorded' as const,
    }
  }
  private view(row: Record, staffId?: string) {
    const read = staffId ? (row.staffRead.get(staffId) ?? 0) : row.studentRead
    const role = staffId ? 'student' : 'teacher'
    return {
      ...structuredClone(row.view),
      ...(this.courseTitle
        ? { courseTitle: row.view.courseId === null ? null : this.courseTitle(row.view.courseId) }
        : {}),
      unread: row.messages.some(
        (message, index) => index + 1 > read && message.authorRole === role,
      ),
    }
  }
  private page(row: Record, before?: { sequence: number }) {
    const end = before ? Math.min(row.messages.length, before.sequence - 1) : row.messages.length,
      start = Math.max(0, end - 50)
    return {
      messages: structuredClone(row.messages.slice(start, end)),
      nextCursor: start > 0 ? { sequence: start + 1 } : null,
    }
  }
  readonly learner: LearningConversationRepository = {
    unreadCount: async (context, scope) => {
      const current = this.current(context, scope)
      return [...this.records.values()].filter(
        (row) =>
          stableJson(row.identity) === stableJson(current.identity) &&
          stableJson(row.scope) === stableJson(scope) &&
          this.view(row).unread,
      ).length
    },
    list: async (context, scope, input = {}) => {
      const current = this.current(context, scope),
        query = { limit: 50, ...input },
        rows = [...this.records.values()]
          .filter(
            (row) =>
              stableJson(row.identity) === stableJson(current.identity) &&
              stableJson(row.scope) === stableJson(scope) &&
              (!query.before ||
                exact(row.view.lastMessageAt) < query.before.lastMessageAt ||
                (exact(row.view.lastMessageAt) === query.before.lastMessageAt &&
                  row.view.id < query.before.id)),
          )
          .sort(
            (a, b) =>
              b.view.lastMessageAt.getTime() - a.view.lastMessageAt.getTime() ||
              b.view.id.localeCompare(a.view.id),
          ),
        page = rows.slice(0, query.limit),
        last = page.at(-1)
      return {
        conversations: page.map((row) => ({
          ...this.view(row),
          lastMessagePreview: row.messages.at(-1)?.body.slice(0, 140) ?? null,
          lastMessageRole: row.messages.at(-1)?.authorRole ?? null,
          messageCount: row.messages.length,
        })),
        nextCursor:
          rows.length > query.limit && last
            ? { lastMessageAt: exact(last.view.lastMessageAt), id: last.view.id }
            : null,
      }
    },
    post: async (context, scope, input, metadata) => {
      const current = this.current(context, scope),
        command = LearningConversationPostSchema.parse(input),
        prior = this.requests.get(command.id)
      let row: Record | undefined
      if (prior) row = this.owned(current.identity, scope, prior.conversationId)
      else if (command.target.kind === 'conversation')
        row = this.owned(current.identity, scope, command.target.conversationId)
      else if (command.target.contextRef !== null) {
        const target = command.target
        row = [...this.records.values()].find(
          (row) =>
            stableJson(row.identity) === stableJson(current.identity) &&
            stableJson(row.scope) === stableJson(scope) &&
            row.view.contextType === target.contextType &&
            row.view.contextRef === target.contextRef,
        )
      }
      if (!row) {
        if (command.target.kind !== 'context') throw new LearningConflictError()
        row = this.create(current.identity, scope, {
          ...metadata,
          contextType: command.target.contextType,
          contextRef: command.target.contextRef,
        })
      }
      const receipt = this.append(row, command.id, command, {
        authorRole: 'student',
        authorId: subjectId(current.identity),
        authorName: command.authorName,
        body: command.body,
        spoken: command.spoken,
        helpContext: command.helpContext,
      })
      current.assertCurrent()
      return receipt
    },
    read: async (context, scope, id, before) => {
      const current = this.current(context, scope),
        row = this.owned(current.identity, scope, id)
      return { conversation: this.view(row), ...this.page(row, before) }
    },
    markRead: async (context, scope, id) => {
      const current = this.current(context, scope),
        row = this.owned(current.identity, scope, id)
      row.studentRead = row.view.lastMessageSequence
      row.view.studentLastReadAt = row.view.lastMessageAt
    },
  }
  private staffOwned(
    proof: ResolvedStaffConversationAuthorization,
    target: Parameters<StaffConversationRepository['read']>[1],
    id: string,
    action: ResolvedStaffConversationAuthorization['request']['action'],
  ) {
    captureStaffConversationWindow(proof, action, this.clock).assertCurrent()
    const row = this.records.get(id)
    if (
      !row ||
      stableJson(row.view.subject) !== stableJson(target.subject) ||
      stableJson(row.scope) !== stableJson(target.scope)
    )
      throw new ContentNotFoundError('Conversa não encontrada.')
    return row
  }
  readonly targets: SystemTeamConversationTargetReader = {
    bySubmission: async (proof, input) => {
      captureStaffConversationWindow(proof, proof.request.action, this.clock).assertCurrent()
      const source = this.submissionTarget(input.userId, input.blockId),
        identity = source.identity
      return {
        target: {
          subject:
            identity.kind === 'learner_profile'
              ? { kind: 'learner_profile', profileId: identity.profileId }
              : { kind: 'adult_account', accountId: identity.accountId },
          scope: structuredClone(source.scope),
        },
        metadata: structuredClone(source.metadata),
      }
    },
    byId: async (proof, id) => {
      captureStaffConversationWindow(proof, proof.request.action, this.clock).assertCurrent()
      const row = this.records.get(id)
      if (row?.scope.scopeKey !== 'profile')
        throw new ContentNotFoundError('Conversa não encontrada.')
      return { subject: structuredClone(row.view.subject), scope: structuredClone(row.scope) }
    },
    byContext: async (proof, input) => {
      captureStaffConversationWindow(proof, proof.request.action, this.clock).assertCurrent()
      const row = [...this.records.values()].find(
        (row) =>
          row.scope.scopeKey === 'profile' &&
          stableJson(row.view.subject) === stableJson(input.subject) &&
          row.view.contextType === input.contextType &&
          row.view.contextRef === input.contextRef,
      )
      return row
        ? {
            id: row.view.id,
            target: {
              subject: structuredClone(row.view.subject),
              scope: structuredClone(row.scope),
            },
          }
        : null
    },
  }
  readonly staff: StaffConversationRepository = {
    startForSubmission: async (proof, target, directory, command) => {
      captureStaffConversationWindow(proof, 'reply', this.clock).assertCurrent()
      const source = this.submissionTarget(command.userId, command.blockId),
        actual = await this.targets.bySubmission(proof, command)
      if (stableJson(actual.target) !== stableJson(target)) throw new LearningConflictError()
      if (source.identity.kind === 'learner_profile') {
        if (!directory) throw new LearningConflictError()
        const current = captureStaffRecipientDirectory(
            directory,
            {
              actor: proof.request.actor,
              query: { kind: 'select', profileIds: [source.identity.profileId] },
            },
            this.clock,
          ),
          profile = current.directory.records[0]?.profile
        if (
          profile?.status !== 'active' ||
          profile.admissionState !== 'ready' ||
          !profile.custody ||
          profile.familyState === 'closed' ||
          profile.creatorAccountSnapshotId !== source.identity.creatorAccountSnapshotId
        )
          throw new LearningConflictError()
      }
      const prior = this.requests.get(command.id)
      let row = prior
        ? this.owned(source.identity, source.scope, prior.conversationId)
        : [...this.records.values()].find(
            (row) =>
              stableJson(row.identity) === stableJson(source.identity) &&
              stableJson(row.scope) === stableJson(source.scope) &&
              row.view.contextType === 'studio_submission' &&
              row.view.contextRef === command.blockId,
          )
      row ??= this.create(
        source.identity,
        source.scope,
        { ...source.metadata, contextType: 'studio_submission', contextRef: command.blockId },
        command.id,
      )
      return this.append(row, command.id, command, {
        authorRole: 'teacher',
        authorId: proof.request.actor.userId,
        authorName: command.authorName,
        body: command.body,
        spoken: false,
        helpContext: null,
      })
    },
    start: async (proof, input, command) => {
      captureStaffConversationWindow(proof, 'reply', this.clock).assertCurrent()
      const current = captureStaffRecipientDirectory(
          input,
          {
            actor: proof.request.actor,
            query: { kind: 'select', profileIds: [command.profileId] },
          },
          this.clock,
        ),
        profile = current.directory.records[0]?.profile
      if (
        profile?.status !== 'active' ||
        profile.admissionState !== 'ready' ||
        !profile.custody ||
        profile.familyState === 'closed'
      )
        throw new ContentNotFoundError('Aprendiz indisponível.')
      const identity: LearningStorageIdentity = {
          kind: 'learner_profile',
          profileId: profile.profileId,
          creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
        },
        scope = { audience: 'kids' as const, scopeKey: 'profile' },
        prior = this.requests.get(command.id)
      let row = prior ? this.owned(identity, scope, prior.conversationId) : undefined
      if (!row && command.contextRef !== null)
        row = [...this.records.values()].find(
          (row) =>
            stableJson(row.identity) === stableJson(identity) &&
            stableJson(row.scope) === stableJson(scope) &&
            row.view.contextType === command.contextType &&
            row.view.contextRef === command.contextRef,
        )
      row ??= this.create(
        identity,
        scope,
        { ...command.metadata, contextType: command.contextType, contextRef: command.contextRef },
        command.id,
      )
      const receipt = this.append(row, command.id, command, {
        authorRole: 'teacher',
        authorId: proof.request.actor.userId,
        authorName: command.authorName,
        body: command.body,
        spoken: false,
        helpContext: null,
      })
      current.assertCurrent()
      return receipt
    },
    read: async (proof, target, id, before) => {
      const row = this.staffOwned(proof, target, id, 'read')
      return { conversation: this.view(row, proof.request.actor.userId), ...this.page(row, before) }
    },
    reply: async (proof, target, command) => {
      const row = this.staffOwned(proof, target, command.conversationId, 'reply')
      return this.append(row, command.id, command, {
        authorRole: 'teacher',
        authorId: proof.request.actor.userId,
        authorName: command.authorName,
        body: command.body,
        spoken: false,
        helpContext: null,
      })
    },
    markRead: async (proof, target, id) => {
      const row = this.staffOwned(proof, target, id, 'read')
      row.staffRead.set(proof.request.actor.userId, row.view.lastMessageSequence)
    },
    setWorkflow: async (proof, target, command) => {
      const row = this.staffOwned(proof, target, command.conversationId, 'manage')
      if (
        row.view.lastMessageSequence !== command.expected.lastMessageSequence ||
        row.view.workflowStatus !== command.expected.workflowStatus
      )
        throw new LearningConflictError()
      row.view.workflowStatus = command.workflowStatus
      return this.view(row, proof.request.actor.userId)
    },
  }
  readonly inbox: SystemTeamConversationInboxReader = {
    read: async (proof, query) => {
      captureStaffConversationWindow(proof, 'read', this.clock).assertCurrent()
      const rows = [...this.records.values()]
          .filter(
            (row) =>
              row.scope.scopeKey === 'profile' &&
              (!query.audience || row.scope.audience === query.audience) &&
              (!query.subject || stableJson(query.subject) === stableJson(row.view.subject)) &&
              (!query.subjectId || subjectId(row.identity) === query.subjectId) &&
              (!query.subjects ||
                query.subjects.some(
                  (subject) => stableJson(subject) === stableJson(row.view.subject),
                )) &&
              (!query.contextType || query.contextType === row.view.contextType) &&
              (!query.courseId || query.courseId === row.view.courseId) &&
              (!query.workflowStatus || query.workflowStatus === row.view.workflowStatus) &&
              (!query.unreadOnly || this.view(row, proof.request.actor.userId).unread),
          )
          .sort(
            (a, b) =>
              b.view.lastMessageAt.getTime() - a.view.lastMessageAt.getTime() ||
              b.view.id.localeCompare(a.view.id),
          ),
        visible = rows.filter(
          (row) =>
            !query.before ||
            exact(row.view.lastMessageAt) < query.before.lastMessageAt ||
            (exact(row.view.lastMessageAt) === query.before.lastMessageAt &&
              row.view.id < query.before.id),
        ),
        limit = query.limit ?? 50,
        page = visible.slice(0, limit),
        last = page.at(-1)
      return {
        conversations: page.map((row) => {
          const { studentLastReadAt: _read, ...view } = this.view(row, proof.request.actor.userId)
          return {
            ...view,
            courseTitle: view.courseTitle ?? null,
            lastMessageAt: exact(view.lastMessageAt),
            createdAt: exact(view.createdAt),
            lastMessagePreview: row.messages.at(-1)?.body.slice(0, 140) ?? null,
            lastMessageRole: row.messages.at(-1)?.authorRole ?? null,
            messageCount: row.messages.length,
          }
        }),
        total: rows.length,
        unreadCount: rows.filter((row) => this.view(row, proof.request.actor.userId).unread).length,
        nextCursor:
          visible.length > limit && last
            ? { lastMessageAt: exact(last.view.lastMessageAt), id: last.view.id }
            : null,
      }
    },
  }
  readonly reads: SystemTeamConversationReadRepository = {
    mark: async (proof, command) => {
      const rows = command.items.map((item) => ({
        item,
        row: this.staffOwned(
          proof,
          { subject: item.subject, scope: { audience: command.audience, scopeKey: 'profile' } },
          item.conversationId,
          'read',
        ),
      }))
      for (const { item, row } of rows)
        if (item.throughSequence > row.view.lastMessageSequence) throw new LearningConflictError()
      return {
        conversations: rows.map(({ item, row }) => {
          const old = row.staffRead.get(proof.request.actor.userId) ?? 0,
            next = Math.max(old, item.throughSequence)
          row.staffRead.set(proof.request.actor.userId, next)
          return { id: row.view.id, readSequence: next, changed: next > old }
        }),
      }
    },
  }
}
