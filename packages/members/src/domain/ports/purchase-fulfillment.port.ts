import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
  LicenseEarlyEndCommand,
  LicenseEarlyEndReceipt,
  ProfileSelectionCommand,
  ProfileSelectionReceipt,
  SubscriptionEndCommand,
  SubscriptionEndReceipt,
} from '@sistemazero/core/commerce/family-order'
import type { PreparedFamilyDependency } from '../access-rights/prepared-family-dependency'
import type { AcceptedEarlyExit } from '../commerce/accepted-early-exit'

/** One transaction includes the complete commercial command, all effects and its receipt. */
export interface PurchaseFulfillment {
  fulfill(
    command: ComponentFulfillmentCommand,
    now: Date,
    dependency?: PreparedFamilyDependency,
  ): Promise<ComponentFulfillmentReceipt>
  selectProfiles(
    command: ProfileSelectionCommand,
    now: Date,
    authorization?: { assertCurrent(): void; currentTime(): Date; remainingMs?(): number },
    dependency?: PreparedFamilyDependency,
  ): Promise<ProfileSelectionReceipt>
  /** Assinatura da base encerrada a pedido: base e extras ligadas voltam a terminar no fim pago. */
  endSubscription(command: SubscriptionEndCommand, now: Date): Promise<SubscriptionEndReceipt>
  /** Saída antecipada de um componente de prazo fixo: a base arrasta as extras ligadas. */
  endLicenseEarly(
    command: LicenseEarlyEndCommand,
    now: Date,
    accepted?: AcceptedEarlyExit,
  ): Promise<LicenseEarlyEndReceipt>
}
