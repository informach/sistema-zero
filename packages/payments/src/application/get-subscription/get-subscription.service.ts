import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { SubscriptionNotFoundError } from '../../domain/subscription/subscription.errors'
import {
  emptySubscriptionBilling,
  type SubscriptionBillingRepository,
} from '../../domain/subscription/subscription-billing'
import type { SubscriptionOperationRepository } from '../../domain/subscription/subscription-operation'
import {
  pendingOperationView,
  type SubscriptionView,
  toSubscriptionView,
} from '../mappers/subscription-view'

/** Caso de uso de consulta de uma assinatura pelo identificador. */
export class GetSubscriptionService {
  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly operations: SubscriptionOperationRepository,
    private readonly billing: SubscriptionBillingRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /**
   * Consulta **escopada por consumidor**: um consumidor só enxerga as próprias
   * assinaturas. Assinatura de outro dono é 404 (sem revelar o id) — evita IDOR/BOLA.
   *
   * Lote 15 (Famílias e Escolas): a view leva o `billing` (período pago, cobrança paga do ciclo
   * em curso e próxima cobrança observada) e a `pendingOperation` (troca de cartão ou nova
   * tentativa em andamento). É leitura: não concede acesso nem autoriza cobrança.
   */
  async execute(consumerId: string, id: string): Promise<SubscriptionView> {
    const subscription = await this.subscriptions.findById(id)
    if (!subscription || subscription.consumerId !== consumerId) {
      throw new SubscriptionNotFoundError(id)
    }
    const now = this.clock()
    const operation = await this.operations.findActiveForSubscription(subscription.id, now)
    const billing = await this.billing.readForSubscriptions([subscription.id], now)
    return {
      ...toSubscriptionView(subscription),
      billing: billing.get(subscription.id) ?? emptySubscriptionBilling(),
      pendingOperation: pendingOperationView(operation),
    }
  }
}
