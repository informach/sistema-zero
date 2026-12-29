import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  type GuardianConversation,
  type GuardianConversationSummary,
  GuardianConversationWithdrawCommandSchema,
  HelpRequestVersionCommandSchema,
} from '@sistemazero/core/support-routing'
import { LearningConversationCursorSchema } from '../../domain/conversations/learning-conversation'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type {
  GuardianConversationHeader,
  GuardianConversationReader,
} from '../../domain/ports/guardian-conversation-reader.port'
import type {
  HelpRouteRecord,
  SupportRoutingRepository,
} from '../../domain/ports/support-routing.port'
import { helpErrors } from '../../domain/support-routing/support-route'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'
import { toRequestView } from './help-request.service'

/**
 * Responsável autorizado lê a conversa pedagógica do filho (P1-14). A permissão `communicate`
 * é conferida no Auth a cada pedido; recusa vira 404 sem revelar o perfil e queda do Auth, 503.
 * Somente leitura: não marca nada como lido pela criança nem escreve no recado. Relatos
 * protegidos nunca estão aqui (ficam no atendimento protegido).
 */
export class GuardianHelpService {
  constructor(
    private readonly deps: {
      authority: GuardianAuthorizationAuthority | undefined
      reader: GuardianConversationReader
      repository: Pick<SupportRoutingRepository, 'cancel' | 'withdrawConversation'>
      clock: () => Date
    },
  ) {}

  private authorize(actor: ParentProfileActor, profileId: string) {
    return authorizeGuardianAction(this.deps.authority, this.deps.clock, {
      actor,
      profileId,
      permission: 'communicate',
    })
  }

  async conversations(
    actor: ParentProfileActor,
    profileId: string,
    page: number,
  ): Promise<{ conversations: GuardianConversationSummary[]; hasMore: boolean }> {
    if (!Number.isInteger(page) || page < 0 || page > 1000)
      throw new ValidationError('Página inválida.')
    const authority = await this.authorize(actor, profileId),
      pageData = await this.deps.reader.list(authority, page)
    return {
      conversations: pageData.conversations.map((row) =>
        toSummary(row, pageData.routes.get(row.id)),
      ),
      hasMore: pageData.hasMore,
    }
  }

  async conversation(
    actor: ParentProfileActor,
    profileId: string,
    conversationId: string,
    before: string | undefined,
  ): Promise<GuardianConversation> {
    let cursor: ReturnType<typeof LearningConversationCursorSchema.parse> | undefined
    if (before) {
      try {
        cursor = LearningConversationCursorSchema.parse(
          JSON.parse(Buffer.from(before, 'base64url').toString('utf8')),
        )
      } catch {
        throw new ValidationError('Página inválida.')
      }
    }
    const authority = await this.authorize(actor, profileId),
      page = await this.deps.reader.read(authority, conversationId, cursor)
    return {
      conversation: toSummary(page.conversation, page.route ?? undefined),
      messages: page.messages.map((message) => ({
        id: message.id,
        authorRole: message.authorRole,
        authorName: message.authorName,
        body: message.body,
        spoken: message.spoken,
        createdAt: message.createdAt.toISOString(),
      })),
      hasMore: page.nextCursor !== null,
      nextCursor: page.nextCursor
        ? Buffer.from(JSON.stringify(page.nextCursor)).toString('base64url')
        : null,
    }
  }

  async requests(actor: ParentProfileActor, profileId: string) {
    const authority = await this.authorize(actor, profileId)
    const rows = await this.deps.reader.requests(authority)
    return { requests: rows.map(toRequestView) }
  }

  async cancel(actor: ParentProfileActor, profileId: string, requestId: string, command: unknown) {
    const parsed = HelpRequestVersionCommandSchema.safeParse(command)
    if (!parsed.success) throw new ValidationError('Informe a versão do pedido.')
    const authority = await this.authorize(actor, profileId)
    const canceled = await this.deps.repository.cancel(
      requestId,
      parsed.data.expectedVersion,
      { kind: 'guardian', id: actor.userId },
      this.deps.clock(),
      { guardian: authority },
    )
    return toRequestView(canceled)
  }

  /**
   * Cancelar o pedido já entregue à equipe (Mesa da família, lote 6): só com `communicate`, na
   * conversa da criança esperando a equipe e antes de qualquer resposta dela. Compara o estado
   * que o responsável viu (`expected`); mudou, 409 `HELP_VERSION_CONFLICT`.
   */
  async withdraw(
    actor: ParentProfileActor,
    profileId: string,
    conversationId: string,
    command: unknown,
  ): Promise<GuardianConversationSummary> {
    const parsed = GuardianConversationWithdrawCommandSchema.safeParse(command)
    if (!parsed.success) throw new ValidationError('Informe o estado da conversa que você viu.')
    const authority = await this.authorize(actor, profileId)
    const result = await this.deps.repository.withdrawConversation(
      conversationId,
      parsed.data.expected,
      { kind: 'guardian', id: actor.userId },
      this.deps.clock(),
      authority,
    )
    return toSummary(result.conversation, result.route)
  }
}

/** Quem atende: `null` = conversa anterior ao roteamento (sem destino inventado). */
export function routeOwner(route: HelpRouteRecord | undefined | null) {
  if (!route) return null
  if (route.ownerKind === 'platform') return { kind: 'platform' } as const
  if (!route.ownerInstitutionId) throw helpErrors.state()
  return { kind: 'institution', institutionId: route.ownerInstitutionId } as const
}

function toSummary(
  thread: GuardianConversationHeader,
  route: HelpRouteRecord | undefined,
): GuardianConversationSummary {
  return {
    id: thread.id,
    title: thread.title,
    contextType: thread.contextType,
    owner: routeOwner(route),
    workflowStatus: thread.workflowStatus,
    lastMessageAt: thread.lastMessageAt.toISOString(),
    createdAt: thread.createdAt.toISOString(),
    ...(thread.lastMessageSequence === undefined
      ? {}
      : { lastMessageSequence: thread.lastMessageSequence }),
    ...(thread.lastMessagePreview === undefined
      ? {}
      : { lastMessagePreview: thread.lastMessagePreview }),
    ...(thread.lastMessageRole === undefined ? {} : { lastMessageRole: thread.lastMessageRole }),
    ...(thread.courseTitle === undefined ? {} : { courseTitle: thread.courseTitle }),
    ...(thread.lessonId === undefined ? {} : { lessonId: thread.lessonId }),
    ...(thread.lessonLabel === undefined ? {} : { lessonLabel: thread.lessonLabel }),
    ...(thread.teamReplied === undefined
      ? {}
      : {
          withdrawable:
            Boolean(route) && thread.workflowStatus === 'waiting_teacher' && !thread.teamReplied,
        }),
  }
}
