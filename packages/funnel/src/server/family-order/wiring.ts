import type { Database } from '../../db/client'
import type { GatewayClient } from '../../lib/gateway-client'
import { createFamilyOrderService, type FamilyOrderService } from '../checkout-components'
import { familyOrderCycleTick } from './cycle-runner'
import {
  gatewayCatalogQuotes,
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
    members: gatewayMembersDelivery(gateway),
    clock: () => new Date(),
    log,
  })
  return service
}

/** Duas filas por processo: entregas e retomada financeira, ambas com reivindicação no banco. */
export function startFamilyOrderCycle(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
): void {
  if (started) return
  started = true
  const orders = familyOrderService(db, gateway, log)
  const timer = setInterval(familyOrderCycleTick(orders, log), CYCLE_MS)
  timer.unref?.()
}
