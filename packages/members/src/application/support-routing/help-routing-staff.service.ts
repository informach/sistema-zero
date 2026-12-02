import type { Logger } from '@sistemazero/core/logging'
import type { HelpQueueSummary, HelpRouteStaffView } from '@sistemazero/core/support-routing'
import type { SupportRoutingRepository } from '../../domain/ports/support-routing.port'
import type { HelpRequestService } from './help-request.service'

const CYCLE_BATCH = 20

/**
 * Equipe (P1-14): origem, destino e histórico de cada recado já entregue, e o resumo da fila só
 * com contagens. Pedido guardado (pendente) nunca aparece com texto, perfil ou família aqui.
 */
export class HelpRoutingStaffService {
  constructor(private readonly deps: { repository: SupportRoutingRepository; clock: () => Date }) {}

  async route(conversationId: string): Promise<HelpRouteStaffView> {
    const { route, events } = await this.deps.repository.routeHistory(conversationId)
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

  summary(): Promise<HelpQueueSummary> {
    return this.deps.repository.queueSummary(this.deps.clock())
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
        // `deliver` já devolveu o lease e reagendou; outra entrega em curso também cai aqui.
      }
    }
    if (stalled.length > 0)
      this.deps.logger.info('help.cycle_completed', { claimed: stalled.length, delivered })
    return { claimed: stalled.length, delivered }
  }
}
