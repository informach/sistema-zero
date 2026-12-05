import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
} from '@sistemazero/core/commerce/family-order'
import { purchaseSourceId } from '../../domain/commerce/purchase-delivery'
import { LiveNotFoundError } from '../../domain/live/live.errors'
import type { LiveService } from '../live/live.service'

/**
 * Entrega do ingresso da oficina oficial (proposta Família, Etapa 4; decisões preservadas 8, 10
 * e 21). O componente pago aponta a vaga reservada na cotação
 * (`official_workshop_participation.participantId`) e os encontros comprados; o serviço das
 * oficinas confirma sob a trava da turma. Pagamento sem lugar ou ingresso torto voltam como
 * `needs_review` (a fila de atenção do funil), nunca como vaga a mais.
 *
 * A turma exclusiva (`official_workshop_group`) ainda não é entregue aqui.
 */
export class WorkshopTicketFulfillment {
  constructor(private readonly deps: { live: Pick<LiveService, 'confirmPurchasedSeat'> }) {}

  static handles(command: ComponentFulfillmentCommand): boolean {
    return command.component.duration.kind === 'workshop_occurrences'
  }

  async fulfill(command: ComponentFulfillmentCommand): Promise<ComponentFulfillmentReceipt> {
    const { component } = command
    const duration = component.duration
    const review = (reason: string): ComponentFulfillmentReceipt => ({
      status: 'needs_review',
      operationId: command.operationId,
      reason,
    })
    if (duration.kind !== 'workshop_occurrences') return review('O ingresso não é de oficina.')
    const delivery = component.delivery
    if (delivery.kind !== 'resource_access') return review('O ingresso não entrega acesso.')
    if (delivery.resources.some((resource) => resource.kind === 'official_workshop_group'))
      return {
        status: 'awaiting_dependency',
        operationId: command.operationId,
        dependency: 'P1-16',
        reason: 'Turma exclusiva: a entrega por convites chega numa etapa própria.',
      }
    const participants = delivery.resources.flatMap((resource) =>
      resource.kind === 'official_workshop_participation' ? [resource] : [],
    )
    const holds = new Set(participants.map((resource) => resource.participantId))
    const covered = new Set(participants.map((resource) => resource.occurrenceId))
    if (
      holds.size !== 1 ||
      participants.length !== delivery.resources.length ||
      covered.size !== duration.occurrenceIds.length ||
      duration.occurrenceIds.some((occurrenceId) => !covered.has(occurrenceId))
    )
      return review('O ingresso não aponta uma vaga só para os encontros comprados.')
    try {
      const result = await this.deps.live.confirmPurchasedSeat({
        holdId: [...holds][0]!,
        cohortId: duration.offeringId,
        occurrenceIds: duration.occurrenceIds,
        profileId: command.beneficiary.kind === 'profile' ? command.beneficiary.profileId : null,
        purchase: {
          orderId: command.orderId,
          componentId: command.componentId,
          operationId: command.operationId,
          generation: command.generation,
          continuationEndsAt: duration.continuationEndsAt,
          exportEndsAt: duration.exportEndsAt,
        },
      })
      if (result.kind === 'review') return review(result.reason)
      return {
        status: 'completed',
        operationId: command.operationId,
        source: {
          kind: 'purchase',
          id: purchaseSourceId(command.orderId, command.componentId),
          version: command.generation,
        },
        grantIds: result.grantIds,
        allocationIds: [],
      }
    } catch (error) {
      if (error instanceof LiveNotFoundError) return review('A turma do ingresso não existe mais.')
      throw error
    }
  }
}
