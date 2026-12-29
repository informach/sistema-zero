import {
  ConversationPageSchema,
  ConversationReceiptSchema,
  ConversationViewSchema,
} from '@sistemazero/core/conversations'
import { PintaRecoveryHelpReportSchema } from '@sistemazero/core/creations/pinta-recovery-help'
import { creatorStorageNamespace } from '@sistemazero/core/creations/storage-namespace'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import {
  LearningConversationCursorSchema,
  LearningConversationInboxCursorSchema,
} from '../../domain/conversations/learning-conversation'
import { captureLearningStorageWindow } from '../../domain/learning/learning-storage-window'
import type { LearningConversationRepository } from '../../domain/ports/learning-conversation-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { LearnerGateSubject } from '../learning/lesson-section-gate'
import {
  PINTA_RECOVERY_HELP_REF,
  PINTA_RECOVERY_HELP_TITLE,
  pintaRecoveryHelpBody,
} from './pinta-recovery-help'

const listQuery = z.strictObject({
  audience: z.enum(['kids', 'adult']),
  limit: z.number().int().min(1).max(100).default(50),
  before: z.string().max(300).optional(),
})
const replyBody = z.strictObject({
  id: IdentityUuidSchema,
  body: z.string().trim().min(1).max(8000),
  spoken: z.boolean().default(false),
})

export function encodeConversationCursor(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}
function decodeCursor(input: string | undefined): unknown {
  if (!input) return undefined
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(input)) throw new Error('invalid encoding')
    return JSON.parse(Buffer.from(input, 'base64url').toString('utf8'))
  } catch {
    throw new ValidationError('Cursor de conversa inválido')
  }
}
export function conversationMessageCursor(input: string | undefined) {
  const value = decodeCursor(input)
  if (value === undefined) return undefined
  const parsed = LearningConversationCursorSchema.safeParse(value)
  if (!parsed.success) throw new ValidationError('Cursor de mensagens inválido')
  return parsed.data
}
export function conversationInboxCursor(input: string | undefined) {
  const value = decodeCursor(input)
  if (value === undefined) return undefined
  const parsed = LearningConversationInboxCursorSchema.safeParse(value)
  if (!parsed.success) throw new ValidationError('Cursor da caixa de entrada inválido')
  return parsed.data
}

/** Current learner identity from Auth; no financial-owner or legacy fallback. */
export class LearnerConversationsService {
  constructor(
    private readonly repository: LearningConversationRepository,
    private readonly clock: () => Date,
  ) {}
  private async own(request: LearnerGateSubject, audience: 'kids' | 'adult') {
    const current = captureLearningStorageWindow(await request.storage.resolve(), this.clock)
    if (current.identity.kind === 'learner_profile' && audience !== 'kids')
      throw new ForbiddenError('Esta conversa não pertence a este espaço.')
    return { ...current, scope: { audience, scopeKey: 'profile' } }
  }
  async list(request: LearnerGateSubject, input: unknown) {
    const query = listQuery.parse(input),
      current = await this.own(request, query.audience),
      result = await this.repository.list(current.context, current.scope, {
        limit: query.limit,
        before: conversationInboxCursor(query.before),
      })
    current.assertCurrent()
    return ConversationPageSchema.parse({
      threads: result.conversations.map(({ studentLastReadAt: _readAt, ...thread }) => ({
        ...thread,
        lastMessageAt: thread.lastMessageAt.toISOString(),
        createdAt: thread.createdAt.toISOString(),
      })),
      nextCursor: result.nextCursor ? encodeConversationCursor(result.nextCursor) : null,
    })
  }
  async unread(request: LearnerGateSubject, audience: 'kids' | 'adult') {
    const current = await this.own(request, audience),
      count = await this.repository.unreadCount(current.context, current.scope)
    current.assertCurrent()
    return { count }
  }
  async read(
    request: LearnerGateSubject,
    audience: 'kids' | 'adult',
    idInput: string,
    before?: string,
  ) {
    const id = IdentityUuidSchema.parse(idInput),
      cursor = conversationMessageCursor(before),
      current = await this.own(request, audience),
      result = await this.repository.read(current.context, current.scope, id, cursor)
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
  async reply(
    request: LearnerGateSubject,
    audience: 'kids' | 'adult',
    idInput: string,
    input: unknown,
  ) {
    const id = IdentityUuidSchema.parse(idInput),
      command = replyBody.parse(input),
      current = await this.own(request, audience)
    const receipt = await this.repository.post(
      current.context,
      current.scope,
      {
        ...command,
        target: { kind: 'conversation', conversationId: id },
        authorName: null,
        helpContext: null,
      },
      { courseId: null, lessonId: null, title: null },
    )
    current.assertCurrent()
    return ConversationReceiptSchema.parse(receipt)
  }
  async markRead(request: LearnerGateSubject, audience: 'kids' | 'adult', idInput: string) {
    const id = IdentityUuidSchema.parse(idInput),
      current = await this.own(request, audience)
    await this.repository.markRead(current.context, current.scope, id)
    current.assertCurrent()
    return { ok: true as const }
  }
  async requestPintaRecoveryHelp(
    request: LearnerGateSubject,
    audience: 'kids' | 'adult',
    idInput: string,
    input: unknown,
  ) {
    const id = IdentityUuidSchema.parse(idInput),
      report = PintaRecoveryHelpReportSchema.parse(input),
      current = await this.own(request, audience)
    if (current.identity.kind === 'adult_account' && audience !== 'adult')
      throw new ForbiddenError('A recuperação pertence ao espaço de criação do aluno.')
    const userId =
      current.identity.kind === 'learner_profile'
        ? current.identity.profileId
        : current.identity.accountId
    if (report.profile !== creatorStorageNamespace(userId, audience))
      throw new ForbiddenError('Este pedido de recuperação não pertence ao perfil atual.')
    const receipt = await this.repository.post(
      current.context,
      current.scope,
      {
        id,
        target: {
          kind: 'context',
          contextType: 'pinta_recovery',
          contextRef: PINTA_RECOVERY_HELP_REF,
        },
        body: pintaRecoveryHelpBody(report),
        spoken: false,
        authorName: null,
        helpContext: null,
      },
      { courseId: null, lessonId: null, title: PINTA_RECOVERY_HELP_TITLE },
    )
    current.assertCurrent()
    return { threadId: receipt.conversationId }
  }
}
