import { createHash } from 'node:crypto'
import {
  type FamilyRefundAttribution,
  type FamilyRefundScope,
  FamilyRefundScopeSchema,
  familyCashAllocationCanonical,
  readFamilyCashAllocation,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { FAMILY_BONUS_BASIS_KEYS, readFamilyBonusBasis } from '@sistemazero/core/referrals'
import {
  type PartialRefund,
  PartialRefundConflictError,
  partialRefundCommittedCents,
} from './partial-refund'

function readAllocation(metadata: Record<string, unknown>) {
  try {
    return readFamilyCashAllocation(metadata)
  } catch {
    throw new PartialRefundConflictError('Alocação financeira inválida.')
  }
}

export function resolveFamilyRefundAttribution(
  metadata: Record<string, unknown>,
  amountCents: bigint,
  requested?: FamilyRefundScope,
): FamilyRefundAttribution | undefined {
  const allocation = readAllocation(metadata)
  if (!requested) {
    if (allocation) throw new PartialRefundConflictError('Identifique o componente da devolução.')
    return undefined
  }
  const parsed = FamilyRefundScopeSchema.safeParse(requested)
  if (!parsed.success) throw new PartialRefundConflictError('Atribuição da devolução inválida.')
  const scope = parsed.data
  if (!allocation) return { ...scope, qualification: 'legacy_unqualified' }
  if (
    allocation.familyId !== scope.familyId ||
    allocation.orderId !== scope.orderId ||
    !allocation.components.some((item) => item.componentId === scope.componentId)
  )
    throw new PartialRefundConflictError('Componente de outro pagamento ou pedido.')
  if (BigInt(allocation.components.reduce((sum, item) => sum + item.cashCents, 0)) !== amountCents)
    throw new PartialRefundConflictError('Alocação diverge do caixa do pagamento.')
  return {
    ...scope,
    qualification: 'qualified',
    chargeId: allocation.chargeId,
    allocationHash: createHash('sha256')
      .update(familyCashAllocationCanonical(allocation))
      .digest('hex'),
  }
}
export function sameRefundAttribution(
  actual: FamilyRefundAttribution | undefined,
  requested?: FamilyRefundScope,
): boolean {
  if (!requested) return actual === undefined
  return (
    actual !== undefined &&
    actual.kind === requested.kind &&
    actual.familyId === requested.familyId &&
    actual.orderId === requested.orderId &&
    actual.componentId === requested.componentId
  )
}
export function assertFamilyRefundBounds(
  metadata: Record<string, unknown>,
  amountCents: bigint,
  refunds: readonly PartialRefund[],
) {
  const allocation = readAllocation(metadata)
  if (
    allocation &&
    BigInt(allocation.components.reduce((sum, item) => sum + item.cashCents, 0)) !== amountCents
  )
    throw new PartialRefundConflictError('Alocação diverge do caixa do pagamento.')
  if (allocation) {
    if (
      allocation.familyId !== metadata.familyId ||
      allocation.orderId !== metadata.familyOrderId ||
      allocation.chargeId !== metadata.chargeId
    )
      throw new PartialRefundConflictError('Alocação de outro pedido ou cobrança.')
    const basis = readFamilyBonusBasis(metadata),
      base = allocation.components.find((item) => item.role === 'base')
    if (
      (Object.values(FAMILY_BONUS_BASIS_KEYS).some((key) => key in metadata) && !basis) ||
      (basis &&
        (!base || base.offerId !== basis.offerId || base.cashCents !== basis.eligiblePaidCents))
    )
      throw new PartialRefundConflictError('Base do bônus diverge da alocação financeira.')
  }
  for (const refund of refunds) {
    if (refund.attribution) {
      const resolved = resolveFamilyRefundAttribution(metadata, amountCents, {
        kind: refund.attribution.kind,
        familyId: refund.attribution.familyId,
        orderId: refund.attribution.orderId,
        componentId: refund.attribution.componentId,
      })
      if (JSON.stringify(resolved) !== JSON.stringify(refund.attribution))
        throw new PartialRefundConflictError('Atribuição financeira da devolução foi alterada.')
    } else if (allocation)
      throw new PartialRefundConflictError('Devolução sem componente qualificado.')
  }
  for (const component of allocation?.components ?? []) {
    const matching = refunds.filter(
      (item) =>
        item.attribution?.qualification === 'qualified' &&
        item.attribution.componentId === component.componentId,
    )
    if (partialRefundCommittedCents(matching) > BigInt(component.cashCents))
      throw new PartialRefundConflictError('A devolução passa do caixa deste componente.')
  }
}
