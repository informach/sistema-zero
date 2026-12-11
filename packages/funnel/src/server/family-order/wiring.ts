import type { Database } from '../../db/client'
import type { GatewayClient } from '../../lib/gateway-client'
import { createFamilyOrderService, type FamilyOrderService } from '../checkout-components'
import { type AccountCourseCredit, createAccountCourseCredit } from './account-course-credit'
import { type AccountLibrary, createAccountLibrary } from './account-library'
import { type AccountSubscribe, createAccountSubscribe } from './account-subscribe'
import { createAnnualNoticeStore } from './annual-notice-store'
import {
  createAnnualRenewalNotices,
  gatewayAnnualNoticeRecipients,
  gatewayAnnualNoticeSender,
} from './annual-notices'
import { createCourseCreditAuthorizationStore } from './course-credit-authorization-store'
import { familyOrderCycleTick } from './cycle-runner'
import { createEarlyExits, type EarlyExits } from './early-exit'
import { createEarlyExitStore } from './early-exit-store'
import {
  gatewayFamilyBillingRecipientSource,
  gatewayFamilyRenewalDirectorySource,
  gatewayFamilyRenewalFamilySource,
} from './family-authority.adapter'
import {
  gatewayCatalogQuotes,
  gatewayCourseCreditFacts,
  gatewayCredits,
  gatewayFamilyAuthority,
  gatewayFamilyPackageCatalog,
  gatewayLibraryDirectory,
  gatewayMembersDelivery,
  gatewayPartialRefunds,
  gatewayPayments,
  gatewayPixCharges,
  gatewayRecurringAmounts,
  gatewayWorkshopCancellationSource,
  gatewayWorkshopGroupWithdrawals,
  gatewayWorkshopHolds,
} from './gateway-adapters'
import { pendingWorkshopQuotes } from './ports'
import { createRecurringRiderStore } from './recurring-rider-store'
import { createRecurringRiders, type RecurringRiders } from './recurring-riders'
import { createFamilyRenewals, type FamilyRenewals } from './renewal'
import { gatewayFamilyRenewalPayments, gatewayFamilyRenewalSender } from './renewal.gateway'
import { createFamilyRenewalStore } from './renewal-store'
import { gatewayRiderReviewReceipts } from './rider-review-receipt.gateway'
import { createFamilyOrderStore } from './store'
import { createFamilySubscriptionClosureNotices } from './subscription-closure-notices'
import { createFamilySubscriptionClosureStore } from './subscription-closure-store'
import { createWorkshopCancellations, type WorkshopCancellations } from './workshop-cancellation'
import { createWorkshopCancellationStore } from './workshop-cancellation-store'
import { createFamilyWorkshopRefunds } from './workshop-refund-overview'
import { createWorkshopWithdrawals, type WorkshopWithdrawals } from './workshop-withdrawal'
import { createWorkshopWithdrawalStore } from './workshop-withdrawal-store'

const CYCLE_MS = 30_000
let service: FamilyOrderService | undefined
let earlyExits: EarlyExits | undefined
let recurringRiders: RecurringRiders | undefined
let renewals: FamilyRenewals | undefined
let accountCourseCredit: AccountCourseCredit | undefined
let accountSubscribe: AccountSubscribe | undefined
let accountLibrary: AccountLibrary | undefined
let workshopWithdrawals: WorkshopWithdrawals | undefined
let workshopCancellations: WorkshopCancellations | undefined
let started = false

/**
 * Pedido familiar V2 (P1-05) com as portas reais (Catalog, Payments, Members pelo Gateway; as
 * bibliotecas publicadas da P1-10 também). Família de quem compra, perfis admitidos e escolha de
 * perfis (P1-02) e ingressos (P1-16) ficam nas portas pendentes: o pedido recusa sem simular nada.
 */
export function familyOrderService(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
): FamilyOrderService {
  service ??= createFamilyOrderService({
    store: createFamilyOrderStore(db),
    catalog: gatewayCatalogQuotes(gateway),
    family: gatewayFamilyAuthority(gateway),
    libraries: gatewayLibraryDirectory(gateway),
    workshops: pendingWorkshopQuotes,
    payments: gatewayPayments(gateway),
    credits: gatewayCredits(gateway),
    courseCredits: gatewayCourseCreditFacts(gateway),
    courseCreditAuthorizations: createCourseCreditAuthorizationStore(db),
    members: gatewayMembersDelivery(gateway),
    workshopHolds: gatewayWorkshopHolds(gateway),
    clock: () => new Date(),
    log,
  })
  return service
}

/** Saída antecipada do anual com devolução por componente (pedida pela equipe no Admin). */
export function familyEarlyExits(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
): EarlyExits {
  earlyExits ??= createEarlyExits({
    store: createEarlyExitStore(db),
    members: gatewayMembersDelivery(gateway),
    refunds: gatewayPartialRefunds(gateway),
    clock: () => new Date(),
    log,
    workshopRefunds: createFamilyWorkshopRefunds(db),
  })
  return earlyExits
}

/**
 * Crianças extras que acompanham a mensalidade da base: a fila muda o valor da assinatura no
 * Payments e a família retira a extra (pelo BFF, com a autoridade de quem cuida da cobrança).
 */
export function familyRecurringRiders(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
): RecurringRiders {
  recurringRiders ??= createRecurringRiders({
    store: createRecurringRiderStore(db),
    payments: gatewayRecurringAmounts(gateway),
    reviewReceipts: gatewayRiderReviewReceipts(gateway),
    family: gatewayFamilyAuthority(gateway),
    clock: () => new Date(),
    log,
  })
  return recurringRiders
}

/** Shared billing administration; rights and payer ownership remain with their original services. */
export function familyRenewals(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
  options: Readonly<{ accountUrl: string }>,
): FamilyRenewals {
  renewals ??= createFamilyRenewals({
    store: createFamilyRenewalStore(db),
    family: gatewayFamilyRenewalFamilySource(gateway),
    billingRecipients: gatewayFamilyBillingRecipientSource(gateway),
    directory: gatewayFamilyRenewalDirectorySource(gateway),
    payments: gatewayFamilyRenewalPayments(gateway),
    recipients: gatewayAnnualNoticeRecipients(gateway),
    send: gatewayFamilyRenewalSender(gateway),
    accountUrl: new URL('/conta/compras', options.accountUrl).href,
    clock: () => new Date(),
    log,
  })
  return renewals
}

/** Crédito do curso avulso pela conta do Família: o titular autoriza o outro adulto. */
export function familyAccountCourseCredit(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
): AccountCourseCredit {
  accountCourseCredit ??= createAccountCourseCredit({
    family: gatewayFamilyAuthority(gateway),
    orders: familyOrderService(db, gateway, log),
  })
  return accountCourseCredit
}

/** Assinatura do pacote pela conta do Família (cotação; o pedido usa o mesmo serviço). */
export function familyAccountSubscribe(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
  options: Readonly<{ enabled: boolean }>,
): AccountSubscribe {
  accountSubscribe ??= createAccountSubscribe({
    family: gatewayFamilyAuthority(gateway),
    catalog: gatewayFamilyPackageCatalog(gateway),
    orders: familyOrderService(db, gateway, log),
    pix: gatewayPixCharges(gateway),
    workshopHolds: gatewayWorkshopHolds(gateway),
    enabled: options.enabled,
  })
  return accountSubscribe
}

/** A desistência da turma exclusiva no prazo (CDC, art. 49): libera no Members e devolve. */
export function familyWorkshopWithdrawals(
  db: Database,
  gateway: GatewayClient,
  options: Readonly<{ enabled: boolean }>,
): WorkshopWithdrawals {
  workshopWithdrawals ??= createWorkshopWithdrawals({
    store: createWorkshopWithdrawalStore(db),
    members: gatewayWorkshopGroupWithdrawals(gateway),
    refunds: gatewayPartialRefunds(gateway),
    clock: () => new Date(),
    enabled: options.enabled,
  })
  return workshopWithdrawals
}

/** A devolução das compras da turma cancelada por não formar (técnica 08, seção 11). */
export function familyWorkshopCancellations(
  db: Database,
  gateway: GatewayClient,
  log: (message: string, meta?: Record<string, unknown>) => void = () => {},
): WorkshopCancellations {
  workshopCancellations ??= createWorkshopCancellations({
    store: createWorkshopCancellationStore(db),
    source: gatewayWorkshopCancellationSource(gateway),
    refunds: gatewayPartialRefunds(gateway),
    clock: () => new Date(),
    log,
  })
  return workshopCancellations
}

/** Biblioteca avulsa pela conta do Família: a vitrine e a cotação (o pedido é o da assinatura). */
export function familyAccountLibrary(
  gateway: GatewayClient,
  options: Readonly<{ enabled: boolean }>,
): AccountLibrary {
  accountLibrary ??= createAccountLibrary({
    family: gatewayFamilyAuthority(gateway),
    catalog: gatewayFamilyPackageCatalog(gateway),
    enabled: options.enabled,
  })
  return accountLibrary
}

/**
 * Filas por processo: entregas, retomada financeira e recuperação (com reivindicação no banco) e
 * os avisos do plano de 12 meses, as saídas antecipadas paradas, as extras na mensalidade (`accountUrl`: a conta no Família, onde a família renova).
 */
export function startFamilyOrderCycle(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
  options: Readonly<{ accountUrl: string; commerceEnabled?: boolean }>,
): void {
  if (started) return
  started = true
  const orders = familyOrderService(db, gateway, log)
  const exits = familyEarlyExits(db, gateway, log)
  const riders = familyRecurringRiders(db, gateway, log)
  const renewals = familyRenewals(db, gateway, log, options)
  const closureNotices = createFamilySubscriptionClosureNotices({
    store: createFamilySubscriptionClosureStore(db),
    billingRecipients: gatewayFamilyBillingRecipientSource(gateway),
    contacts: gatewayAnnualNoticeRecipients(gateway),
    send: gatewayFamilyRenewalSender(gateway),
    accountUrl: new URL('/conta/compras', options.accountUrl).href,
    clock: () => new Date(),
    log,
  })
  const annualNotices = createAnnualRenewalNotices({
    store: createAnnualNoticeStore(db),
    recipients: gatewayAnnualNoticeRecipients(gateway),
    send: gatewayAnnualNoticeSender(gateway),
    accountUrl: options.accountUrl,
    clock: () => new Date(),
    log,
  })
  const timer = setInterval(
    familyOrderCycleTick(orders, log, [
      { event: 'family_order.annual_notice_cycle', run: annualNotices },
      { event: 'family_order.early_exit_cycle', run: () => exits.cycle() },
      { event: 'family_order.recurring_rider_cycle', run: () => riders.cycle() },
      { event: 'family_order.renewal_cycle', run: () => renewals.cycle() },
      { event: 'family_order.subscription_closure_notice_cycle', run: closureNotices },
      {
        event: 'family_order.workshop_cancellation_cycle',
        run: () => familyWorkshopCancellations(db, gateway, log).cycle(),
      },
      {
        event: 'family_order.workshop_withdrawal_cycle',
        run: () =>
          familyWorkshopWithdrawals(db, gateway, {
            enabled: options.commerceEnabled ?? true,
          }).cycle(),
      },
    ]),
    CYCLE_MS,
  )
  timer.unref?.()
}
