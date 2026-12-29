import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import {
  StaffConversationAuthorizationSchema,
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import type { HelpQueueSummary, HelpRouteStaffView } from '@sistemazero/core/support-routing'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'
import type { SupportRoutingRepository } from '../../domain/ports/support-routing.port'
import type { SystemTeamConversationTargetReader } from '../../domain/ports/system-team-conversation-target-reader.port'
import type { HelpRequestService } from './help-request.service'

const CYCLE_BATCH = 20

/**
 * Equipe (P1-14): origem, destino e histórico de cada recado já entregue, e o resumo da fila só
 * com contagens. Pedido guardado (pendente) nunca aparece com texto, perfil ou família aqui.
 */
export class HelpRoutingStaffService {
  constructor(
    private readonly deps: {
      repository: Pick<SupportRoutingRepository, 'routeHistory' | 'queueSummary'>
      authority: StaffConversationAuthority
      targets: Pick<SystemTeamConversationTargetReader, 'byId'>
      clock: () => Date
    },
  ) {}

  private async current(actor: StaffConversationRequest['actor']) {
    const request = StaffConversationRequestSchema.parse({ actor, action: 'read' })
    let proof: ReturnType<typeof StaffConversationAuthorizationSchema.parse>
    try {
      proof = StaffConversationAuthorizationSchema.parse(await this.deps.authority.read(request))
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
      throw new ForbiddenError('Esta leitura exige autorização atual da equipe.')
    return captureStaffConversationWindow(proof, 'read', this.deps.clock)
  }

  async route(actor: StaffConversationRequest['actor'], id: string): Promise<HelpRouteStaffView> {
    const conversationId = IdentityUuidSchema.parse(id),
      current = await this.current(actor),
      target = await this.deps.targets.byId(current.authorization, conversationId)
    current.assertCurrent()
    const { route, events } = await this.deps.repository.routeHistory(
      current.authorization,
      target,
      conversationId,
    )
    current.assertCurrent()
    return {
      conversationId,
      route: route
        ? {
            purpose: route.purpose,
            originKind: route.originKind,
            owner:
              route.ownerKind === 'institution' && route.ownerInstitutionId
                ? { kind: 'institution', institutionId: route.ownerInstitutionId }
                : { kind: 'platform' },
            state: route.state,
            reason: route.reason,
            policyVersion: route.policyVersion,
            decidedAt: route.decidedAt.toISOString(),
          }
        : null,
      events: events.map((event) => ({
        kind: event.kind,
        reason: event.reason,
        actorKind: event.actorKind,
        occurredAt: event.occurredAt.toISOString(),
      })),
    }
  }

  async summary(actor: StaffConversationRequest['actor']): Promise<HelpQueueSummary> {
    const current = await this.current(actor),
      result = await this.deps.repository.queueSummary(current.authorization, this.deps.clock())
    current.assertCurrent()
    return result
  }
}

/**
 * Recuperação: conclui entregas que pararam no meio (queda depois de gravar o pedido ou fonte de
 * recados pausada), com a mesma chave e sem duplicar o recado. Espera crescente entre tentativas.
 */
export class HelpRoutingCycleService {
  constructor(
    private readonly deps: {
      repository: SupportRoutingRepository
      requests: Pick<HelpRequestService, 'deliver'>
      clock: () => Date
      logger: Logger
    },
  ) {}

  async runCycle() {
    const stalled = await this.deps.repository.listStalled(this.deps.clock(), CYCLE_BATCH)
    let delivered = 0
    for (const request of stalled) {
      try {
        await this.deps.requests.deliver(request)
        delivered += 1
      } catch {
        // The writer is atomic; a failed attempt is deferred, and concurrent replicas replay its receipt.
      }
    }
    if (stalled.length > 0)
      this.deps.logger.info('help.cycle_completed', { claimed: stalled.length, delivered })
    return { claimed: stalled.length, delivered }
  }
}
