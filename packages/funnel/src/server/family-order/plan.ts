import {
  componentPeriod,
  type FamilyOrderState,
  type FulfillmentOperationState,
} from '@sistemazero/core/commerce/family-order'
import {
  isFamilyBaseDelivery,
  type PurchasedOfferComponent,
  type PurchasedOfferSnapshotV2,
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

/**
 * Criança extra numa base mensal que entrou na mensalidade (`recurring_riders`): os ciclos pagos
 * da assinatura da base, com a entrega da base daquele ciclo já concluída (`baseDelivered`).
 * Só os ciclos pagos depois da entrada confirmada e antes da saída confirmada levam a extra.
 */
export type RiderCycle = Readonly<{
  paymentId: string
  paidAt: Date
  period: Period
  baseDelivered: boolean
}>
export type RiderPlan = Readonly<{
  componentId: string
  joinedAt: Date
  leftAt: Date | null
  cycles: readonly RiderCycle[]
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

type GroupFunding = Readonly<{ kind: 'ready'; at: Date }> | Readonly<{ kind: 'waiting' | 'review' }>

/** Uma base e as extras da mesma compra têm um calendário, não um por aviso financeiro. */
function calendarFamilyFunding(
  components: readonly PurchasedOfferComponent[],
  rows: ReadonlyMap<string, Component>,
  operations: readonly Operation[],
): ReadonlyMap<string, GroupFunding> {
  const result = new Map<string, GroupFunding>()
  for (const base of components) {
    if (
      !isFamilyBaseDelivery(base.delivery) ||
      base.duration.kind !== 'calendar_months' ||
      base.acquisition.kind !== 'new_license'
    )
      continue
    const months = base.duration.months
    const extras = components.filter(
      (item) =>
        item.delivery.kind === 'family_profile_extension' &&
        item.delivery.parent.kind === 'purchase_component' &&
        item.delivery.parent.componentId === base.id &&
        item.duration.kind === 'calendar_months' &&
        item.duration.months === months &&
        item.acquisition.kind === 'new_license',
    )
    if (!extras.length) continue
    const group = [base, ...extras]
    const facts = group.map((item) => rows.get(item.id))
    let state: GroupFunding = { kind: 'waiting' }
    if (facts.every((row) => row?.fundingState === 'funded' && row.fundedAt && !row.reviewReason)) {
      const at = new Date(Math.max(...facts.map((row) => row?.fundedAt?.getTime() ?? NaN)))
      const expected = periodOf(base, at, null)
      const existing = operations.filter((op) => group.some((item) => item.id === op.componentId))
      // Um ACK pode ter se perdido: nem operação pendente autoriza mover vigência já aceita.
      state =
        expected &&
        existing.every(
          (op) => op.period?.startsAt === expected.startsAt && op.period.endsAt === expected.endsAt,
        )
          ? { kind: 'ready', at }
          : { kind: 'review' }
    }
    for (const item of group) result.set(item.id, state)
  }
  return result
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
    riders?: readonly RiderPlan[]
  }>,
): OperationPlan {
  const rows = new Map(input.components.map((row) => [row.componentId, row]))
  const familyFunding = calendarFamilyFunding(input.snapshot.components, rows, input.operations)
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
    // Depois do primeiro ciclo, a extra mensal inicial segue apenas os ciclos em que
    // sua linha ainda integrava a cobrança. Ausência/revisão da linha nunca autoriza renovar.
    if (
      own.length &&
      component.duration.kind === 'billing_cycle' &&
      delivery.kind === 'family_profile_extension' &&
      delivery.parent.kind === 'purchase_component'
    ) {
      const rider = input.riders?.find((item) => item.componentId === component.id)
      if (rider) planRider(component.id, rider, own, operations, reviews)
      continue
    }
    if (component.duration.kind !== 'billing_cycle') {
      if (own.length) {
        const rider = input.riders?.find((item) => item.componentId === component.id)
        if (rider) planRider(component.id, rider, own, operations, reviews)
        continue
      }
      const group = familyFunding.get(component.id)
      if (group?.kind === 'waiting') continue
      if (group?.kind === 'review') {
        reviews.push({
          componentId: component.id,
          reason:
            'O calendário da base e das crianças extras precisa de conferência; o período já aceito foi preservado.',
        })
        continue
      }
      const fundedAt = group?.kind === 'ready' ? group.at : row.fundedAt
      const period = periodOf(component, fundedAt, null)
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
        fundedAt,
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

/**
 * A extra renova a cada ciclo da base que a família pagou com ela na mensalidade: geração seguinte
 * da mesma fonte, com o período do ciclo da base. Espera a base daquele ciclo ser entregue (a
 * versão da base renovada é o pai da extra). Um ciclo que não começa onde a extra termina vai para
 * a equipe: a Efí cobrou um período que a extra não emenda.
 */
function planRider(
  componentId: string,
  rider: RiderPlan,
  own: readonly Operation[],
  operations: PlannedOperation[],
  reviews: { componentId: string; reason: string }[],
): void {
  let generation = Math.max(0, ...own.map((item) => item.generation))
  let coveredUntil = Math.max(
    0,
    ...own.map((item) => (item.period?.endsAt ? Date.parse(item.period.endsAt) : 0)),
  )
  const cycles = [...rider.cycles].sort(
    (a, b) =>
      Date.parse(a.period.startsAt) - Date.parse(b.period.startsAt) ||
      a.paidAt.getTime() - b.paidAt.getTime(),
  )
  for (const cycle of cycles) {
    if (own.some((item) => item.cyclePaymentId === cycle.paymentId)) continue
    if (cycle.paidAt.getTime() <= rider.joinedAt.getTime()) continue
    if (rider.leftAt && cycle.paidAt.getTime() >= rider.leftAt.getTime()) continue
    const endsAt = Date.parse(cycle.period.endsAt)
    if (endsAt <= coveredUntil) continue
    if (!cycle.baseDelivered) return
    if (Date.parse(cycle.period.startsAt) !== coveredUntil) {
      reviews.push({
        componentId,
        reason:
          'A mensalidade da base renovou com um período que não emenda no da criança extra; conferir a cobrança.',
      })
      return
    }
    generation += 1
    coveredUntil = endsAt
    operations.push({
      componentId,
      generation,
      fundedAt: cycle.paidAt,
      period: { startsAt: cycle.period.startsAt, endsAt: cycle.period.endsAt },
      cyclePaymentId: cycle.paymentId,
    })
  }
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

/** One shared credit application must stop while any credit-dependent component needs review. */
export function creditRequiresReview(
  components: readonly Readonly<{ creditCents: number; reviewReason: string | null }>[],
): boolean {
  return components.some(
    (component) => component.creditCents > 0 && component.reviewReason !== null,
  )
}
