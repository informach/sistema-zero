import type { AccessGrant, GrantBeneficiary } from '@sistemazero/core/access-rights'
import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
} from '@sistemazero/core/commerce/family-order'
import { stableAccessId } from '../access-rights/stable-id'
import { EntitlementConflictError } from '../entitlement/entitlement.errors'

export const PURCHASE_FULFILLMENT_POLICY = 'family-purchase-fulfillment-v1'
const WORKSHOP_RESOURCES = new Set([
  'workshop_occurrence',
  'official_workshop_participation',
  'official_workshop_group',
  'workshop_package',
])

export function purchaseSourceId(orderId: string, componentId: string) {
  return stableAccessId('purchase-source', orderId, componentId)
}

export type PurchaseDeliveryPlan = Readonly<{
  status: 'ready'
  source: { kind: 'purchase'; id: string; version: number }
  beneficiary: GrantBeneficiary
  capacity: number | null
  preselected: readonly string[]
  grants: AccessGrant[]
}>

/** Only the acquired component supplies resources; pending workshops never become a broad grant. */
export function purchaseDeliveryPlan(
  command: ComponentFulfillmentCommand,
): PurchaseDeliveryPlan | ComponentFulfillmentReceipt {
  const component = command.component,
    delivery = component.delivery
  if (
    component.duration.kind === 'workshop_occurrences' ||
    (delivery.kind === 'resource_access' &&
      delivery.resources.some((resource) => WORKSHOP_RESOURCES.has(resource.kind)))
  )
    return {
      status: 'awaiting_dependency',
      operationId: command.operationId,
      dependency: 'P1-16',
      reason: 'Ingresso da oficina: ocorrência e participação são da P1-16.',
    }
  let grantsFrom = component
  let capacity: number | null
  let preselected: readonly string[] = []
  if (delivery.kind === 'resource_access') capacity = delivery.profileCapacity
  else {
    if (delivery.parent.kind !== 'purchase_component' || !command.parentComponent)
      return {
        status: 'needs_review',
        operationId: command.operationId,
        reason: 'Perfil extra em plano já existente é da troca de plano (P1-06).',
      }
    grantsFrom = command.parentComponent
    capacity = delivery.additionalProfiles
    if (delivery.allocation.kind === 'selected_profiles')
      preselected = delivery.allocation.profileIds
  }
  const resources = grantsFrom.delivery
  if (resources.kind !== 'resource_access')
    return {
      status: 'needs_review',
      operationId: command.operationId,
      reason: 'O plano principal do perfil extra não concede recursos.',
    }
  const beneficiary = command.beneficiary
  if ((beneficiary.kind === 'profile') !== (capacity === null))
    return {
      status: 'needs_review',
      operationId: command.operationId,
      reason: 'Beneficiário incompatível com a capacidade comprada.',
    }
  const source: PurchaseDeliveryPlan['source'] = {
    kind: 'purchase',
    id: purchaseSourceId(command.orderId, command.componentId),
    version: command.generation,
  }
  return {
    status: 'ready',
    source,
    beneficiary,
    capacity,
    preselected,
    grants: resources.resources.map((resource, index) => ({
      id: stableAccessId('purchase-grant', source.id, String(source.version), String(index)),
      beneficiary,
      source,
      resource,
      actions: [...resources.actions],
      startsAt: command.period.startsAt,
      endsAt: command.period.endsAt,
      policyVersion: PURCHASE_FULFILLMENT_POLICY,
      status: 'active',
    })),
  }
}

/** Paid intervals only merge for equal resources/actions/policy; unpaid gaps stay intact. */
export function fundedPurchaseGrants(
  plan: PurchaseDeliveryPlan,
  previous: readonly AccessGrant[],
): AccessGrant[] {
  const groups = new Map<string, AccessGrant[]>()
  for (const grant of [...previous, ...plan.grants]) {
    if (
      grant.endsAt === null ||
      JSON.stringify(grant.beneficiary) !== JSON.stringify(plan.beneficiary)
    )
      throw new EntitlementConflictError('Cobertura anterior exige revisão antes da renovação.')
    const key = JSON.stringify([
      grant.beneficiary,
      grant.resource,
      [...grant.actions].sort(),
      grant.policyVersion,
    ])
    const group = groups.get(key) ?? []
    group.push(grant)
    groups.set(key, group)
  }
  const intervals: AccessGrant[] = []
  for (const group of groups.values()) {
    group.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    let current: AccessGrant | undefined
    for (const grant of group) {
      if (current?.endsAt && Date.parse(grant.startsAt) <= Date.parse(current.endsAt)) {
        if (grant.endsAt && Date.parse(grant.endsAt) > Date.parse(current.endsAt)) {
          current = { ...current, endsAt: grant.endsAt }
          intervals[intervals.length - 1] = current
        }
      } else {
        current = { ...grant, source: plan.source, status: 'active', actions: [...grant.actions] }
        intervals.push(current)
      }
    }
  }
  if (intervals.length > 1_000)
    throw new EntitlementConflictError('Cobertura adquirida excede o limite; revisão necessária.')
  return intervals.map((grant, index) => ({
    ...grant,
    id: stableAccessId(
      'purchase-grant',
      plan.source.id,
      String(plan.source.version),
      String(index),
    ),
  }))
}
