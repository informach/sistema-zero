import type { Database } from '../../db/client'
import type { GatewayClient } from '../../lib/gateway-client'
import { createFamilyOrderService, type FamilyOrderService } from '../checkout-components'
import {
  gatewayCatalogQuotes,
  gatewayCredits,
  gatewayMembersDelivery,
  gatewayPayments,
} from './gateway-adapters'
import { pendingFamilyAuthority, pendingLibraryDirectory, pendingWorkshopQuotes } from './ports'
import { createFamilyOrderStore } from './store'

const CYCLE_MS = 30_000
let service: FamilyOrderService | undefined
let started = false
let running = false

/**
 * Pedido familiar V2 (P1-05) com as portas reais (Catalog, Payments, Members pelo Gateway). Família
 * de quem compra, perfis admitidos e escolha de perfis (P1-02), bibliotecas publicadas (P1-10) e
 * ingressos (P1-16) ficam nas portas pendentes: o pedido recusa sem simular nada.
 */
export function familyOrderService(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
): FamilyOrderService {
  service ??= createFamilyOrderService({
    store: createFamilyOrderStore(db),
    catalog: gatewayCatalogQuotes(gateway),
    family: pendingFamilyAuthority,
    libraries: pendingLibraryDirectory,
    workshops: pendingWorkshopQuotes,
    payments: gatewayPayments(gateway),
    credits: gatewayCredits(gateway),
    members: gatewayMembersDelivery(gateway),
    clock: () => new Date(),
    log,
  })
  return service
}

/** Retomada das entregas pendentes (Members fora, timeout): uma vez por processo, `SKIP LOCKED`. */
export function startFamilyOrderCycle(
  db: Database,
  gateway: GatewayClient,
  log: (msg: string, meta?: Record<string, unknown>) => void,
): void {
  if (started) return
  started = true
  const orders = familyOrderService(db, gateway, log)
  const timer = setInterval(() => {
    if (running) return
    running = true
    void orders
      .runCycle()
      .then((claimed) => {
        if (claimed > 0) log('family_order.cycle', { claimed })
      })
      .catch((error: unknown) =>
        log('family_order.cycle_error', {
          message: error instanceof Error ? error.message : String(error),
        }),
      )
      .finally(() => {
        running = false
      })
  }, CYCLE_MS)
  timer.unref?.()
}
