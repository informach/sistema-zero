import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
  LicenseEarlyEndCommand,
  LicenseEarlyEndReceipt,
  ProfileSelectionCommand,
  ProfileSelectionReceipt,
  PurchaseRefundCommand,
  PurchaseRefundReceipt,
  SubscriptionEndCommand,
  SubscriptionEndReceipt,
} from '@sistemazero/core/commerce/family-order'
import type { AcceptedEarlyExit } from '../commerce/accepted-early-exit'

/** One transaction includes the complete commercial command, all effects and its receipt. */
export interface PurchaseFulfillment {
  fulfill(command: ComponentFulfillmentCommand, now: Date): Promise<ComponentFulfillmentReceipt>
  selectProfiles(
    command: ProfileSelectionCommand,
    now: Date,
    authorization?: { assertCurrent(): void; currentTime(): Date },
  ): Promise<ProfileSelectionReceipt>
  /** Assinatura da base encerrada a pedido: base e extras ligadas voltam a terminar no fim pago. */
  endSubscription(command: SubscriptionEndCommand, now: Date): Promise<SubscriptionEndReceipt>
  /**
   * Estorno total do pagamento que financiou uma entrega: revoga só o que ela concedeu (decisão 5).
   * Gravado mesmo antes da entrega; a entrega que chegar depois não concede nada.
   */
  refundPurchase(command: PurchaseRefundCommand, now: Date): Promise<PurchaseRefundReceipt>
  /** Saída antecipada de um componente de prazo fixo: a base arrasta as extras ligadas. */
  endLicenseEarly(
    command: LicenseEarlyEndCommand,
    now: Date,
    accepted?: AcceptedEarlyExit,
  ): Promise<LicenseEarlyEndReceipt>
}
