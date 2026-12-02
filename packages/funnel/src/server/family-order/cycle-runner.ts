import type { FamilyOrderService } from '../checkout-components'
import { familyOrderDiagnostic } from './diagnostics'

/** Cada fila mantém sua própria execução; lentidão financeira não ocupa a fila de entregas. */
export function familyOrderCycleTick(
  orders: Pick<FamilyOrderService, 'runCycle' | 'runFinancialCycle' | 'runPaymentRecoveryCycle'>,
  log: (message: string, meta?: Record<string, unknown>) => void,
): () => void {
  const lanes = [
    { event: 'family_order.cycle', running: false, run: () => orders.runCycle() },
    {
      event: 'family_order.financial_cycle',
      running: false,
      run: () => orders.runFinancialCycle(),
    },
    {
      event: 'family_order.payment_recovery_cycle',
      running: false,
      run: () => orders.runPaymentRecoveryCycle(),
    },
  ]
  async function run(lane: (typeof lanes)[number]) {
    lane.running = true
    try {
      const claimed = await lane.run()
      if (claimed > 0) log(lane.event, { claimed })
    } catch (error) {
      log(`${lane.event}_error`, {
        message: familyOrderDiagnostic(error),
      })
    } finally {
      lane.running = false
    }
  }
  return () => {
    for (const lane of lanes) if (!lane.running) void run(lane)
  }
}
