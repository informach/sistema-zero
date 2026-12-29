import type { OrderDetail } from './store'

export type UnplannedPaidCycle = Readonly<{
  paymentId: string
  paidAt: string
  period: Readonly<{ startsAt: string; endsAt: string }>
  componentIds: readonly string[]
  status: 'requires_review'
  reason: 'no_incremental_operation'
}>

/** A data final máxima não prova cobertura integral nem decide o destino de outro pagamento. */
export function unplannedPaidCycles(detail: OrderDetail): UnplannedPaidCycle[] {
  if (detail.order.snapshotInvalidAt || detail.order.reviewReason !== null) return []
  const pending: UnplannedPaidCycle[] = []
  for (const cycle of detail.cycles) {
    if (cycle.state !== 'verified' || !cycle.period) continue
    const charge = detail.charges.find(
      (item) => item.id === cycle.chargeId && item.kind === 'subscription',
    )
    if (!charge) continue
    const componentIds = detail.components
      .filter(
        (component) =>
          component.fundingKind === 'recurring' &&
          component.fundingState === 'funded' &&
          component.reviewReason === null &&
          charge.componentIds.includes(component.componentId) &&
          !detail.operations.some(
            (operation) =>
              operation.componentId === component.componentId &&
              operation.cyclePaymentId === cycle.paymentId,
          ),
      )
      .map((component) => component.componentId)
    if (componentIds.length)
      pending.push({
        paymentId: cycle.paymentId,
        paidAt: cycle.paidAt.toISOString(),
        period: { ...cycle.period },
        componentIds,
        status: 'requires_review',
        reason: 'no_incremental_operation',
      })
  }
  return pending.sort(
    (a, b) => Date.parse(a.paidAt) - Date.parse(b.paidAt) || a.paymentId.localeCompare(b.paymentId),
  )
}
