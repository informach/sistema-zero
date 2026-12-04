import type { Database } from '../../db/client'
import type { GatewayClient } from '../../lib/gateway-client'
import { createFamilyOrderService, type FamilyOrderService } from '../checkout-components'
import { createAnnualNoticeStore } from './annual-notice-store'
import {
  createAnnualRenewalNotices,
  gatewayAnnualNoticeRecipients,
  gatewayAnnualNoticeSender,
} from './annual-notices'
import { createCourseCreditAuthorizationStore } from './course-credit-authorization-store'
import { familyOrderCycleTick } from './cycle-runner'
import {
  gatewayCatalogQuotes,
  gatewayCourseCreditFacts,
  gatewayCredits,
  gatewayFamilyAuthority,
  gatewayLibraryDirectory,
  gatewayMembersDelivery,
  gatewayPayments,
} from './gateway-adapters'
import { pendingWorkshopQuotes } from './ports'
import { createFamilyOrderStore } from './store'

const CYCLE_MS = 30_000
let service: FamilyOrderService | undefined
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
    clock: () => new Date(),
    log,
  })
  return service
}

/**
 * Filas por processo: entregas, retomada financeira e recuperação (com reivindicação no banco) e
 * os avisos do plano de 12 meses (`accountUrl`: a conta no Família, onde a família renova).
 */
export function startFamilyOrderCycle(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
  options: Readonly<{ accountUrl: string }>,
): void {
  if (started) return
  started = true
  const orders = familyOrderService(db, gateway, log)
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
    ]),
    CYCLE_MS,
  )
  timer.unref?.()
}
