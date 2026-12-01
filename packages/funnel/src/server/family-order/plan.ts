import {
  addCalendarMonths,
  componentPeriod,
  type FamilyOrderState,
  type FulfillmentOperationState,
} from '@sistemazero/core/commerce/family-order'
import type {
  PurchasedOfferComponent,
  PurchasedOfferSnapshotV2,
} from '@sistemazero/core/family-commerce'

/**
 * Regras puras do pedido familiar (P1-05). O store relê o que está gravado, sob a trava do pedido,
 * e aplica estas funções: nada depende de um passo anterior ter terminado, então reentrega de
 * webhook, retomada da compra ou o ciclo completam o que faltou sem duplicar.
 */
export type Period = Readonly<{ startsAt: string; endsAt: string }>
type Funding = Readonly<{ componentId: string; state: 'pending' | 'confirmed' | 'failed' }>
type Charge = Readonly<{
  id: string
  kind: 'subscription' | 'one_time'
  state: 'pending' | 'dispatched' | 'paid' | 'failed'
  componentIds: readonly string[]
}>
type Cycle = Readonly<{
  paymentId: string
  chargeId: string
  paidAt: Date
  state: 'verified' | 'awaiting_period'
  period: Period | null
}>
type Operation = Readonly<{
  componentId: string
  generation: number
  state: FulfillmentOperationState
  period: Readonly<{ startsAt: string; endsAt: string | null }> | null
  cyclePaymentId: string | null
}>
type Component = Readonly<{
  componentId: string
  fundingState: 'pending' | 'funded'
  fundedAt: Date | null
  reviewReason: string | null
}>

export type PlannedOperation = Readonly<{
  componentId: string
  generation: number
  fundedAt: Date
  period: Readonly<{ startsAt: string; endsAt: string | null }> | null
  cyclePaymentId: string | null
}>
export type OperationPlan = Readonly<{
  operations: readonly PlannedOperation[]
  reviews: readonly Readonly<{ componentId: string; reason: string }>[]
}>

/**
 * Período do primeiro ciclo. O Payments não manda `cycleAccess` na captura inicial da assinatura
 * (só nas renovações): a licença nova começa no financiamento confirmado
 * (`new_license.startsOn = financing_confirmed`) e dura um intervalo contratado.
 */
export function initialCyclePeriod(paidAt: Date, intervalMonths: number): Period | null {
  try {
    const startsAt = paidAt.toISOString()
    return { startsAt, endsAt: addCalendarMonths(startsAt, intervalMonths) }
  } catch {
    // Calendário inválido não derruba o registro do dinheiro: o ciclo espera conferência.
    return null
  }
}

function periodOf(
  component: PurchasedOfferComponent,
  fundedAt: Date,
  cycle: Period | null,
): ReturnType<typeof componentPeriod> {
  try {
    return componentPeriod(component, fundedAt.toISOString(), cycle)
  } catch {
    return null
  }
}

/** Operações que faltam para o que já foi pago. Geração só é consumida com vigência conhecida. */
export function planOperations(
  input: Readonly<{
    snapshot: PurchasedOfferSnapshotV2
    components: readonly Component[]
    fundings: readonly Funding[]
    charges: readonly Charge[]
    cycles: readonly Cycle[]
    operations: readonly Operation[]
  }>,
): OperationPlan {
  const rows = new Map(input.components.map((row) => [row.componentId, row]))
  const operations: PlannedOperation[] = []
  const reviews: { componentId: string; reason: string }[] = []
  for (const component of input.snapshot.components) {
    const row = rows.get(component.id)
    if (row?.fundingState !== 'funded' || !row.fundedAt || row.reviewReason) continue
    const delivery = component.delivery
    if (
      delivery.kind === 'family_profile_extension' &&
      delivery.parent.kind === 'purchase_component'
    ) {
      const parentId = delivery.parent.componentId
      if (rows.get(parentId)?.fundingState !== 'funded') {
        const refused = input.fundings.some(
          (item) => item.componentId === parentId && item.state === 'failed',
        )
        if (refused)
          reviews.push({
            componentId: component.id,
            reason: 'Perfil extra pago, mas o plano principal do pedido não foi financiado.',
          })
        continue
      }
    }
    const own = input.operations.filter((item) => item.componentId === component.id)
    if (component.duration.kind !== 'billing_cycle') {
      if (own.length) continue
      const period = periodOf(component, row.fundedAt, null)
      // Oficina não abre licença por período (P1-16). Para o resto, sem vigência não há entrega.
      if (!period && component.duration.kind !== 'workshop_occurrences') {
        reviews.push({
          componentId: component.id,
          reason: 'Vigência comprada inválida ou já encerrada no financiamento.',
        })
        continue
      }
      operations.push({
        componentId: component.id,
        generation: 1,
        fundedAt: row.fundedAt,
        period,
        cyclePaymentId: null,
      })
      continue
    }
    const charge = input.charges.find(
      (item) => item.kind === 'subscription' && item.componentIds.includes(component.id),
    )
    const cycles = input.cycles
      .filter((item) => item.chargeId === charge?.id && item.state === 'verified' && item.period)
      .sort(
        (a, b) =>
          Date.parse(a.period?.startsAt ?? '') - Date.parse(b.period?.startsAt ?? '') ||
          a.paidAt.getTime() - b.paidAt.getTime(),
      )
    let generation = Math.max(0, ...own.map((item) => item.generation))
    let coveredUntil = Math.max(
      0,
      ...own.map((item) => (item.period?.endsAt ? Date.parse(item.period.endsAt) : 0)),
    )
    for (const cycle of cycles) {
      if (!cycle.period || own.some((item) => item.cyclePaymentId === cycle.paymentId)) continue
      const period = periodOf(component, cycle.paidAt, cycle.period)
      if (!period?.endsAt) {
        reviews.push({
          componentId: component.id,
          reason: 'Período da assinatura incompatível com o componente comprado.',
        })
        break
      }
      // Ciclo antigo confirmado depois de um mais novo: registrado, mas não volta a vigência.
      if (Date.parse(period.endsAt) <= coveredUntil) continue
      generation += 1
      coveredUntil = Date.parse(period.endsAt)
      operations.push({
        componentId: component.id,
        generation,
        fundedAt: cycle.paidAt,
        period,
        cyclePaymentId: cycle.paymentId,
      })
    }
  }
  return { operations, reviews }
}

/** A entrega do componente é a da primeira geração ainda não concluída (renovação inclusive). */
export function deriveDelivery(
  reviewReason: string | null,
  operations: readonly Pick<Operation, 'generation' | 'state'>[],
): FulfillmentOperationState {
  if (reviewReason) return 'needs_review'
  if (!operations.length) return 'pending'
  const open = [...operations]
    .sort((a, b) => a.generation - b.generation)
    .find((item) => item.state !== 'completed')
  return open?.state ?? 'completed'
}

/**
 * Estado do pedido. `awaiting_payment` vale enquanto qualquer financiamento estiver em aberto,
 * mesmo com outro componente já pago e entregue: é o que segura uma compra paralela da família.
 */
export function deriveOrderState(
  input: Readonly<{
    current: FamilyOrderState
    reviewReason: string | null
    components: readonly Readonly<{
      componentId: string
      fundingState: 'pending' | 'funded'
      deliveryState: FulfillmentOperationState
    }>[]
    fundings: readonly Funding[]
    cycles: readonly Pick<Cycle, 'state'>[]
  }>,
): FamilyOrderState {
  const partial = input.components.some((component) => {
    const own = input.fundings.filter((item) => item.componentId === component.componentId)
    return (
      own.some((item) => item.state === 'confirmed') && own.some((item) => item.state === 'failed')
    )
  })
  if (
    input.reviewReason ||
    partial ||
    input.components.some((item) => item.deliveryState === 'needs_review')
  )
    return 'needs_review'
  if (input.fundings.length && input.fundings.every((item) => item.state === 'failed'))
    return input.current === 'expired' ? 'expired' : 'canceled'
  if (input.fundings.some((item) => item.state === 'pending')) return 'awaiting_payment'
  const undelivered =
    input.components.some(
      (item) => item.fundingState === 'funded' && item.deliveryState !== 'completed',
    ) || input.cycles.some((item) => item.state === 'awaiting_period')
  return undelivered ? 'paid_pending_fulfillment' : 'fulfilled'
}

/**
 * O que fazer com a reserva de crédito. Financiamento por crédito já encerrado sempre devolve,
 * mesmo que um pagamento chegue atrasado depois. Com cobrança única, o crédito acompanha o
 * desfecho dela. Sem cobrança única (avulsos 100% no crédito), espera a assinatura do mesmo
 * pedido: se ela for recusada, nada foi pago e a reserva volta inteira.
 */
export function creditDecision(
  input: Readonly<{
    charges: readonly Pick<Charge, 'kind' | 'state'>[]
    fundings: readonly Readonly<{ sourceKind: 'payment' | 'credit'; state: Funding['state'] }>[]
  }>,
) {
  const { charges } = input
  if (input.fundings.some((item) => item.sourceKind === 'credit' && item.state === 'failed'))
    return 'release' as const
  const oneTime = charges.filter((item) => item.kind === 'one_time')
  if (oneTime.length) {
    if (oneTime.some((item) => item.state === 'failed')) return 'release' as const
    return oneTime.every((item) => item.state === 'paid') ? ('apply' as const) : ('wait' as const)
  }
  if (!charges.length || charges.some((item) => item.state === 'paid')) return 'apply' as const
  return charges.some((item) => item.state !== 'failed') ? ('wait' as const) : ('release' as const)
}
