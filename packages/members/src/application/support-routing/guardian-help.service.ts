import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import {
  type GuardianConversation,
  type GuardianConversationSummary,
  HelpRequestVersionCommandSchema,
} from '@sistemazero/core/support-routing'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type {
  HelpRouteRecord,
  SupportRoutingRepository,
} from '../../domain/ports/support-routing.port'
import { helpErrors } from '../../domain/support-routing/support-route'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'
import type {
  TeacherThreadSummaryView,
  TeacherThreadsService,
  TeacherThreadView,
} from '../teacher-threads/teacher-threads.service'
import { toRequestView } from './help-request.service'

const PAGE_SIZE = 50
const MAX_OPEN_REQUESTS = 50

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
      threads: Pick<TeacherThreadsService, 'listForStudent' | 'getForStudent'>
      repository: SupportRoutingRepository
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
    await this.authorize(actor, profileId)
    const rows = await this.deps.threads.listForStudent(
      profileId,
      'kids',
      PAGE_SIZE + 1,
      page * PAGE_SIZE,
    )
    const visible = rows.slice(0, PAGE_SIZE)
    const routes = await this.deps.repository.routesOf(visible.map((row) => row.id))
    return {
      conversations: visible.map((row) => toSummary(row, routes.get(row.id))),
      hasMore: rows.length > PAGE_SIZE,
    }
  }

  async conversation(
    actor: ParentProfileActor,
    profileId: string,
    conversationId: string,
    before: string | undefined,
  ): Promise<GuardianConversation> {
    await this.authorize(actor, profileId)
    // Mesma posse da criança: conversa de outro perfil é 404, sem revelar que existe.
    const thread = await this.deps.threads.getForStudent(profileId, 'kids', conversationId, before)
    const routes = await this.deps.repository.routesOf([thread.id])
    return {
      conversation: toSummary(thread, routes.get(thread.id)),
      messages: thread.messages.map((message) => ({
        id: message.id,
        authorRole: message.authorRole,
        authorName: message.authorName,
        body: message.body,
        spoken: message.spoken,
        createdAt: message.createdAt,
      })),
      hasMore: thread.nextCursor !== null,
      nextCursor: thread.nextCursor,
    }
  }

  async requests(actor: ParentProfileActor, profileId: string) {
    await this.authorize(actor, profileId)
    const rows = await this.deps.repository.listForProfile(profileId, MAX_OPEN_REQUESTS)
    return { requests: rows.map(toRequestView) }
  }

  async cancel(actor: ParentProfileActor, profileId: string, requestId: string, command: unknown) {
    const parsed = HelpRequestVersionCommandSchema.safeParse(command)
    if (!parsed.success) throw new ValidationError('Informe a versão do pedido.')
    await this.authorize(actor, profileId)
    const request = await this.deps.repository.find(requestId)
    if (!request || request.profileId !== profileId) throw helpErrors.notFound()
    const canceled = await this.deps.repository.cancel(
      requestId,
      parsed.data.expectedVersion,
      { kind: 'guardian', id: actor.userId },
      this.deps.clock(),
    )
    return toRequestView(canceled)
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
  thread: TeacherThreadSummaryView | TeacherThreadView,
  route: HelpRouteRecord | undefined,
): GuardianConversationSummary {
  return {
    id: thread.id,
    title: thread.title,
    contextType: thread.contextType,
    owner: routeOwner(route),
    workflowStatus: thread.workflowStatus ?? 'waiting_student',
    lastMessageAt: thread.lastMessageAt,
    createdAt: thread.createdAt,
  }
}
