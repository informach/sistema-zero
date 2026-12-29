import type { AccessGrant, GrantBeneficiary } from '@sistemazero/core/access-rights'
import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
} from '@sistemazero/core/commerce/family-order'
import {
  FAMILY_EXTRA_PROFILES_MAX,
  familyGraceAccessEnd,
  isFamilyBaseDelivery,
} from '@sistemazero/core/family-commerce'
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

/**
 * Base familiar já entregue, lida sob a trava da fonte dela, para a criança extra comprada depois
 * (proposta Família: "Ela entra no contrato da sua base e termina na mesma data").
 */
export type ExistingFamilyBase = Readonly<{
  source: Readonly<{
    version: number
    state: string
    beneficiaryKind: string
    beneficiaryId: string
  }> | null
  /** Período pago da base que contém o início da extra; `null` sem linha única. */
  period: Readonly<{ startsAt: string; endsAt: string }> | null
  grants: readonly Pick<AccessGrant, 'resource' | 'actions' | 'startsAt' | 'endsAt'>[]
  /** Crianças extras confirmadas já ligadas a esta base no mesmo período. */
  extraProfiles: number
}>

type GrantTemplate = Readonly<{
  resource: AccessGrant['resource']
  actions: readonly AccessGrant['actions'][number][]
  startsAt: string
  endsAt: string | null
}>

const needsReview = (
  command: ComponentFulfillmentCommand,
  reason: string,
): ComponentFulfillmentReceipt => ({
  status: 'needs_review',
  operationId: command.operationId,
  reason,
})

/**
 * Recursos da base que a criança extra recebe: os que valem no início dela, até onde o acesso da
 * própria base vai (o fim pago, mais a carência quando a base é cobrada por ciclo; nunca além
 * disso). A base precisa ser a cotada (mesma versão, confirmada, da mesma família) e o período,
 * o mesmo; o teto de extras é conferido aqui, sob a trava da base.
 */
function existingBaseTemplates(
  command: ComponentFulfillmentCommand,
  base: ExistingFamilyBase | undefined,
  baseSubscriptionEnded: boolean,
): GrantTemplate[] | ComponentFulfillmentReceipt {
  const delivery = command.component.delivery
  if (
    delivery.kind !== 'family_profile_extension' ||
    delivery.parent.kind !== 'existing_family_license'
  )
    return needsReview(command, 'Perfil extra sem base vigente.')
  const source = base?.source
  if (!base || !source)
    return needsReview(command, 'A base desta criança extra não foi encontrada.')
  // MP-13 (Passo 2): o encerramento a pedido da base (a marca da MP-56) sobe a versão dela. O ciclo
  // da extra cotado antes dele continua valendo: a versão cotada pode ser anterior à de agora,
  // nunca posterior; fora do encerramento, só a mesma versão.
  const expected = delivery.parent.expectedLicenseVersion
  if (
    source.state !== 'confirmed' ||
    (baseSubscriptionEnded ? source.version < expected : source.version !== expected)
  )
    return needsReview(
      command,
      'O plano da família mudou desde a cotação; a entrega precisa de revisão.',
    )
  const beneficiary = command.beneficiary
  if (
    beneficiary.kind !== 'family' ||
    source.beneficiaryKind !== 'family' ||
    source.beneficiaryId.toLowerCase() !== beneficiary.familyId.toLowerCase()
  )
    return needsReview(command, 'A base desta criança extra é de outra família.')
  const { startsAt, endsAt } = command.period
  const period = base.period
  if (
    !period ||
    endsAt === null ||
    Date.parse(period.endsAt) !== Date.parse(endsAt) ||
    Date.parse(period.startsAt) > Date.parse(startsAt) ||
    Date.parse(startsAt) >= Date.parse(endsAt)
  )
    return needsReview(command, 'A criança extra não termina junto com o período atual da base.')
  if (base.extraProfiles + delivery.additionalProfiles > FAMILY_EXTRA_PROFILES_MAX)
    return needsReview(command, 'A família já tem o máximo de crianças extras neste período.')
  const start = Date.parse(startsAt)
  const accessCap = familyGraceAccessEnd(endsAt)
  const seen = new Set<string>()
  const templates: GrantTemplate[] = []
  for (const grant of base.grants) {
    const grantEnd = grant.endsAt === null ? Number.POSITIVE_INFINITY : Date.parse(grant.endsAt)
    if (Date.parse(grant.startsAt) > start || grantEnd <= start) continue
    const actions = [...new Set(grant.actions)].sort()
    const key = JSON.stringify([grant.resource, actions])
    if (seen.has(key)) continue
    seen.add(key)
    templates.push({
      resource: grant.resource,
      actions,
      startsAt,
      endsAt: grantEnd < Date.parse(accessCap) ? (grant.endsAt as string) : accessCap,
    })
  }
  if (!templates.length)
    return needsReview(command, 'O plano principal do perfil extra não concede recursos.')
  return templates
}

/**
 * Base familiar que a renovação do plano de 12 meses continua (`renew_license`), lida sob a trava
 * dela: a fonte, se algum período pago dela termina exatamente onde o novo começa, e quantas outras
 * bases da mesma família já começam nesse instante.
 */
export type RenewedFamilyBase = Readonly<{
  source: Readonly<{
    version: number
    state: string
    beneficiaryKind: string
    beneficiaryId: string
  }> | null
  endsWhereRenewalStarts: boolean
  otherSuccessors: number
}>

/**
 * Renovação com novo aceite (proposta Família, "Plano de 12 meses"): a base nova continua a cotada
 * (mesma versão, confirmada, da mesma família), começa no fim de um período pago dela e ninguém
 * renovou antes. Fora disso a entrega vai para revisão; `null` = pode entregar.
 */
export function renewalReview(
  command: ComponentFulfillmentCommand,
  renewed: RenewedFamilyBase | undefined,
): ComponentFulfillmentReceipt | null {
  const acquisition = command.component.acquisition
  if (acquisition.kind !== 'renew_license') return null
  const beneficiary = command.beneficiary
  if (!isFamilyBaseDelivery(command.component.delivery) || beneficiary.kind !== 'family')
    return needsReview(command, 'Só o plano principal da família renova outro plano.')
  const source = renewed?.source
  if (!renewed || !source) return needsReview(command, 'O plano renovado não foi encontrado.')
  if (source.state !== 'confirmed' || source.version !== acquisition.expectedLicenseVersion)
    return needsReview(
      command,
      'O plano renovado mudou desde a cotação; a entrega precisa de revisão.',
    )
  if (
    source.beneficiaryKind !== 'family' ||
    source.beneficiaryId.toLowerCase() !== beneficiary.familyId.toLowerCase()
  )
    return needsReview(command, 'O plano renovado é de outra família.')
  if (!renewed.endsWhereRenewalStarts)
    return needsReview(command, 'A renovação não começa no fim do período do plano renovado.')
  if (renewed.otherSuccessors > 0)
    return needsReview(command, 'O próximo período deste plano já foi contratado.')
  return null
}

/** Only the acquired component supplies resources; pending workshops never become a broad grant. */
export function purchaseDeliveryPlan(
  command: ComponentFulfillmentCommand,
  existingBase?: ExistingFamilyBase,
  /** MP-13 (Passo 2): a base vigente da extra teve a assinatura encerrada a pedido. */
  options: Readonly<{ baseSubscriptionEnded?: boolean }> = {},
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
  let templates: readonly GrantTemplate[]
  let capacity: number | null
  let preselected: readonly string[] = []
  // Cobrado por ciclo: o acesso vai até o fim pago mais a carência da proposta (a cobrança
  // recusada se regulariza sem a família perder nada); o período pago guardado não muda.
  const period = {
    startsAt: command.period.startsAt,
    endsAt:
      component.duration.kind === 'billing_cycle' && command.period.endsAt !== null
        ? familyGraceAccessEnd(command.period.endsAt)
        : command.period.endsAt,
  }
  if (delivery.kind === 'resource_access') {
    capacity = delivery.profileCapacity
    templates = delivery.resources.map((resource) => ({
      resource,
      actions: delivery.actions,
      ...period,
    }))
  } else {
    capacity = delivery.additionalProfiles
    if (delivery.allocation.kind === 'selected_profiles')
      preselected = delivery.allocation.profileIds
    if (delivery.parent.kind === 'existing_family_license') {
      const fromBase = existingBaseTemplates(
        command,
        existingBase,
        options.baseSubscriptionEnded === true,
      )
      if (!Array.isArray(fromBase)) return fromBase
      templates = fromBase
    } else {
      const resources = command.parentComponent?.delivery
      if (!resources)
        return needsReview(command, 'Perfil extra sem o plano principal do mesmo pedido.')
      if (resources.kind !== 'resource_access')
        return needsReview(command, 'O plano principal do perfil extra não concede recursos.')
      templates = resources.resources.map((resource) => ({
        resource,
        actions: resources.actions,
        ...period,
      }))
    }
  }
  const beneficiary = command.beneficiary
  if ((beneficiary.kind === 'profile') !== (capacity === null))
    return needsReview(command, 'Beneficiário incompatível com a capacidade comprada.')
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
    grants: templates.map((template, index) => ({
      id: stableAccessId('purchase-grant', source.id, String(source.version), String(index)),
      beneficiary,
      source,
      resource: template.resource,
      actions: [...template.actions],
      startsAt: template.startsAt,
      endsAt: template.endsAt,
      policyVersion: PURCHASE_FULFILLMENT_POLICY,
      status: 'active',
    })),
  }
}

export type PurchaseSourceTerm = Readonly<{
  sourceId: string
  periodStartsAt: string
  periodEndsAt: string
  pricingMode: 'one_time' | 'subscription'
  baseSourceId: string | null
  additionalProfiles: number | null
}>

/**
 * Período pago da base familiar ou da criança extra ligada a ela (proposta Família), guardado na
 * entrega para a cotação seguinte saber a periodicidade, o término e as extras da base. A extra
 * aponta para a base do mesmo pedido ou para a base vigente que ela acompanha. Outros
 * componentes (biblioteca, jogo ou ferramentas avulsos) não guardam nada aqui.
 */
export function purchaseSourceTerm(
  command: ComponentFulfillmentCommand,
  sourceId: string,
): PurchaseSourceTerm | null {
  const { component, period } = command
  if (command.beneficiary.kind !== 'family' || period.endsAt === null) return null
  const delivery = component.delivery
  const common = {
    sourceId,
    periodStartsAt: period.startsAt,
    periodEndsAt: period.endsAt,
    pricingMode:
      component.duration.kind === 'billing_cycle'
        ? ('subscription' as const)
        : ('one_time' as const),
  }
  if (delivery.kind === 'family_profile_extension')
    return {
      ...common,
      baseSourceId:
        delivery.parent.kind === 'purchase_component'
          ? purchaseSourceId(command.orderId, delivery.parent.componentId)
          : delivery.parent.licenseId,
      additionalProfiles: delivery.additionalProfiles,
    }
  return isFamilyBaseDelivery(delivery)
    ? { ...common, baseSourceId: null, additionalProfiles: null }
    : null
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

/**
 * MP-56: a cobertura de uma assinatura encerrada a pedido (renovação parada), refeita dos
 * PERÍODOS PAGOS já gravados da fonte, em qualquer ordem de chegada. Cada período vale do começo
 * ao fim pago mais a carência (cobrança por ciclo); o encerramento a pedido corta tudo no maior
 * fim pago, sem a carência. Assim, o ciclo pago ANTES do encerramento que chega DEPOIS dele (a
 * reentrega fora de ordem) entra na fonte, e a carência de um período no meio (antes de um
 * buraco) continua, como se as notícias tivessem chegado em ordem. Os recursos são os do plano
 * desta entrega (o mesmo componente em todos os ciclos). `null` quando não há período.
 */
export function stoppedSubscriptionGrants(
  plan: PurchaseDeliveryPlan,
  command: Pick<ComponentFulfillmentCommand, 'component'>,
  periods: readonly Readonly<{ startsAt: string; endsAt: string }>[],
  version: number,
  /** A cobertura vigente da fonte (já cortada ou não): nunca diminui. */
  current: readonly AccessGrant[] = [],
): AccessGrant[] | null {
  if (periods.length === 0) return null
  // MP-56: a criança extra que acompanha a mensalidade de uma base vigente tem, a cada período
  // pago, a mesma carência da base (na entrega de sempre, `existingBaseTemplates` dá a ela o fim
  // pago mais a carência). Sem isso, o ciclo dela entregue depois do encerramento perdia a
  // carência entre ciclos que a entrega em ordem dava: o resultado dependia da ordem de chegada.
  const delivery = command.component.delivery
  const graced =
    command.component.duration.kind === 'billing_cycle' ||
    (delivery.kind === 'family_profile_extension' &&
      delivery.parent.kind === 'existing_family_license')
  const source = { ...plan.source, version }
  const funded = fundedPurchaseGrants({ ...plan, source, grants: [] }, [
    ...current,
    ...periods.flatMap((period) =>
      plan.grants.map((template) => ({
        ...template,
        source,
        startsAt: period.startsAt,
        endsAt: graced ? familyGraceAccessEnd(period.endsAt) : period.endsAt,
      })),
    ),
  ])
  const paidEnd = Math.max(...periods.map((period) => Date.parse(period.endsAt)))
  const paidEndsAt = new Date(paidEnd).toISOString()
  const capped = funded
    .filter((grant) => Date.parse(grant.startsAt) < paidEnd)
    .map((grant, index) => ({
      ...grant,
      id: stableAccessId('purchase-grant-stopped', source.id, String(version), String(index)),
      source,
      actions: [...grant.actions],
      status: 'active' as const,
      endsAt:
        grant.endsAt !== null && Date.parse(grant.endsAt) <= paidEnd ? grant.endsAt : paidEndsAt,
    }))
  return capped.length ? capped : null
}

/**
 * Assinatura encerrada a pedido (proposta Família: "Cancelar o mensal: acesso até o fim do
 * período pago"): a nova revisão da fonte leva as mesmas concessões, cada uma terminando no fim
 * PAGO, sem a carência. Concessão que só começaria depois do fim pago sai. `null` quando nada
 * muda (já terminavam no fim pago) ou quando nada sobraria (uma fonte confirmada precisa de
 * concessões; fica como está e o motivo vai para o recibo de quem chamou).
 */
export function paidEndRevisionGrants(
  source: Readonly<{ id: string; version: number }>,
  grants: readonly AccessGrant[],
  paidEndsAt: string,
): AccessGrant[] | null {
  const paidEnd = Date.parse(paidEndsAt)
  if (!grants.some((grant) => grant.endsAt === null || Date.parse(grant.endsAt) > paidEnd))
    return null
  const version = source.version + 1
  const revised = grants
    .filter((grant) => Date.parse(grant.startsAt) < paidEnd)
    .map((grant, index) => ({
      ...grant,
      id: stableAccessId('purchase-grant-paid-end', source.id, String(version), String(index)),
      source: { kind: 'purchase' as const, id: source.id, version },
      actions: [...grant.actions],
      status: 'active' as const,
      endsAt:
        grant.endsAt !== null && Date.parse(grant.endsAt) <= paidEnd ? grant.endsAt : paidEndsAt,
    }))
  return revised.length ? revised : null
}
