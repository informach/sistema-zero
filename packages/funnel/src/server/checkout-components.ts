import { createHash } from 'node:crypto'
import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import {
  type ComponentFulfillmentReceipt,
  FAMILY_ORDER_BILLING_SOURCE,
  FamilyAccountExtraOrderRequestSchema,
  FamilyAccountSubscribeOrderRequestSchema,
  FamilyAccountWorkshopGroupOrderRequestSchema,
  FamilyAccountWorkshopOrderRequestSchema,
  FamilyOrderCardSchema,
  type FamilyOrderChargeState,
  FamilyOrderPayerSchema,
  type FamilyOrderState,
  type FulfillmentOperationState,
  fundingGroups,
  subscriptionEndedByRequest,
} from '@sistemazero/core/commerce/family-order'
import type {
  CourseCreditReceipt,
  FamilyPricingQuote,
  FamilyQuoteCoverage,
  PurchasedOfferComponent,
} from '@sistemazero/core/family-commerce'
import {
  FAMILY_EXTRA_PROFILES_MAX,
  familyAnnualRenewal,
  familyQuoteLibraryScope,
  riderCycleComponent,
} from '@sistemazero/core/family-commerce'
import { z } from 'zod'
import type { CurrentFamilyAccountAuthority } from './family-order/account-authority'
import { AttentionInputSchema, type AttentionPage } from './family-order/attention'
import { buildFamilyOrder, stableUuid } from './family-order/build-order'
import {
  type CourseCreditOption,
  courseCreditOptions,
  grantCourseCreditAuthorization,
  type OwnCourseCreditAuthorizations,
  ownCourseCreditAuthorizations,
  resolveOrderCourseCredit,
  revokeCourseCreditAuthorization,
} from './family-order/course-credit'
import { type UnplannedPaidCycle, unplannedPaidCycles } from './family-order/cycle-attention'
import { familyOrderDiagnostic as errorText } from './family-order/diagnostics'
import { creditDecision, creditRequiresReview } from './family-order/plan'
import {
  type CatalogQuotes,
  type CourseCreditAuthorizations,
  type CourseCreditFacts,
  CreditRefusedError,
  type CreditsPort,
  DeliveryRefusedError,
  FAMILY_EXTRA_REFUSAL_MESSAGES,
  type FamilyAuthority,
  FamilyExtraRefusedError,
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  FamilyOrderValidationError,
  FamilyQuoteExpiredError,
  type LibraryDirectory,
  type MembersDelivery,
  OrderDependencyUnavailableError,
  type PaymentsPort,
  type WorkshopHolds,
  type WorkshopQuotes,
} from './family-order/ports'
import {
  familyCashAllocationMetadata,
  familyReferralBasisMetadata,
} from './family-order/referral-basis'
import { readOrderSnapshot } from './family-order/snapshot'
import type { ChargeRow, FamilyOrderStore, OperationRow, OrderDetail } from './family-order/store'
import {
  buildWorkshopGroupTicket,
  buildWorkshopTicket,
  workshopGroupTerms,
  workshopTicketTerms,
} from './family-order/workshop-ticket'

const uuid = z.uuid()
export const CreateFamilyOrderInputSchema = z.strictObject({
  indicacao: FamilyAccountSubscribeOrderRequestSchema.shape.indicacao,
  accountId: uuid,
  idempotencyKey: uuid,
  quoteId: uuid,
  checkoutContextId: uuid,
  acceptances: z
    .array(
      z.strictObject({
        componentId: uuid,
        termsVersion: z.string().min(1).max(100),
        termsSha256: z.string().regex(/^[0-9a-f]{64}$/),
        acceptedAt: z.iso.datetime(),
      }),
    )
    .min(1)
    .max(100),
  workshopRefs: z.array(z.string().min(1).max(200)).max(20).default([]),
  /**
   * Crédito do curso avulso (proposta Família): a tela diz qual curso e o valor que mostrou; o
   * servidor confere tudo de novo e recusa se o valor não for o mesmo. Nunca um valor livre.
   */
  courseCredit: z
    .strictObject({
      sourcePaymentId: uuid,
      expectedCreditCents: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    })
    .nullable()
    .default(null),
  // Os mesmos limites do `POST /payments` e `POST /subscriptions` (Core, `FamilyOrderPayerSchema`):
  // dado que o Payments recusaria para aqui, antes de reservar crédito ou gravar o pedido.
  payer: FamilyOrderPayerSchema.nullable().default(null),
  oneTimeMethod: z
    .discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('pix') }),
      FamilyOrderCardSchema.extend({ kind: z.literal('card') }),
    ])
    .nullable()
    .default(null),
  recurringCard: FamilyOrderCardSchema.nullable().default(null),
})
export type CreateFamilyOrderInput = z.input<typeof CreateFamilyOrderInputSchema>

/** O ingresso da oficina pela conta: a reserva (operação + turma + perfil) e o texto aceito. */
export const CreateWorkshopOrderInputSchema = z.strictObject({
  accountId: uuid,
  idempotencyKey: uuid,
  operationId: uuid,
  cohortId: uuid,
  profileId: uuid.nullable(),
  /** A turma inteira (exclusiva) em vez de uma vaga; sem perfil: as vagas vêm dos convites. */
  exclusive: z.boolean().default(false),
  termsVersion: z.string().min(1).max(100),
  termsSha256: z.string().regex(/^[0-9a-f]{64}$/),
  payer: FamilyOrderPayerSchema,
  oneTimeMethod: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('pix') }),
    FamilyOrderCardSchema.extend({ kind: z.literal('card') }),
  ]),
})
export type CreateWorkshopOrderInput = z.input<typeof CreateWorkshopOrderInputSchema>
type ParsedOrderInput = z.output<typeof CreateFamilyOrderInputSchema>
/** O que a cotação de um pedido pela conta pode trazer (`no_coterm`: assinatura e biblioteca). */
export type AccountQuoteShape = 'no_coterm' | 'extra_only'

export const CourseCreditOptionsInputSchema = z.strictObject({
  accountId: uuid,
  /** A base mostrada na tela (só para exibir quanto abate; o pedido confere de novo). */
  baseNetCents: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  /** A base mostrada é a mensal (o crédito zera o primeiro mês ou reduz só a primeira cobrança). */
  baseRecurring: z.boolean(),
})

export const CourseCreditAuthorizationsInputSchema = z.strictObject({ accountId: uuid })
/** O titular (`accountId`, do BFF autenticado) autoriza o outro adulto nesta família. */
export const GrantCourseCreditAuthorizationInputSchema = z.strictObject({
  accountId: uuid,
  familyId: uuid,
  sourcePaymentId: uuid,
  granteeAccountId: uuid,
})
export const RevokeCourseCreditAuthorizationInputSchema = z.strictObject({
  accountId: uuid,
  familyId: uuid,
  sourcePaymentId: uuid,
})

export const SelectOrderProfilesInputSchema = z.strictObject({
  accountId: uuid,
  orderId: uuid,
  componentId: uuid,
  operationId: uuid,
  profileIds: z.array(uuid).min(1).max(100),
})

export type FamilyOrderView = Readonly<{
  orderId: string
  state: FamilyOrderState
  reviewReason: string | null
  saleTotalCents: number
  appliedCreditCents: number
  newMoneyCents: number
  components: readonly Readonly<{
    componentId: string
    description: string
    fundingKind: 'recurring' | 'one_time'
    fundingState: 'pending' | 'funded'
    deliveryState: FulfillmentOperationState
    period: { startsAt: string; endsAt: string | null } | null
    /** Por que o componente está em revisão; nunca pede outro pagamento. */
    reviewReason: string | null
    /** Etapa que falta (`P1-16`) ou `payments_period`: pago, aguardando a conferência do período. */
    dependency: string | null
  }>[]
  charges: readonly Readonly<{
    kind: 'subscription' | 'one_time'
    state: FamilyOrderChargeState
    amountCents: number
    /** Para o BFF buscar o PIX da cobrança no Payments. */
    paymentId: string | null
  }>[]
}>
/** Pedido pago sem entrega, com o que a operação precisa para agir. */
export type FamilyOrderAttention = FamilyOrderView &
  Readonly<{
    /** Financial observation and operational review stay separate. */
    credit: Readonly<{ state: OrderDetail['order']['creditState']; requiresReview: boolean }>
    unplannedCycles: readonly UnplannedPaidCycle[]
    operations: readonly Readonly<{
      componentId: string
      generation: number
      state: FulfillmentOperationState
      attempts: number
      lastError: string | null
    }>[]
  }>

export type FamilyOrderDeps = Readonly<{
  verifyReferral?: (code: string) => Promise<boolean | null>
  store: FamilyOrderStore
  catalog: CatalogQuotes
  family: FamilyAuthority
  libraries: LibraryDirectory
  workshops: WorkshopQuotes
  /** Reserva da vaga da oficina oficial no Members (ingresso pela conta, Etapa 4). */
  workshopHolds?: WorkshopHolds
  payments: PaymentsPort
  credits: CreditsPort
  courseCredits: CourseCreditFacts
  /** Autorizações do titular de um curso para o outro adulto usar o crédito (proposta Família). */
  courseCreditAuthorizations: CourseCreditAuthorizations
  members: MembersDelivery
  clock: () => Date
  log: (msg: string, meta?: Record<string, unknown>) => void
}>

const LEASE_MS = 60_000
/** Lote pequeno: 5 chamadas de até 10 s ao Members cabem dentro do lease de 60 s. */
const CLAIM_BATCH = 5
/** Pago sem entrega há mais que isto aparece para a operação (proposta: alerta em 5 min). */
export const PAID_WITHOUT_DELIVERY_ALERT_MS = 5 * 60_000
/** Chamada de crédito interrompida: o ciclo espera a requisição original terminar ou morrer. */
const CREDIT_RESUME_MS = 2 * 60_000
/** No máximo5 créditos por rodada; RPCs financeiros reais têm timeout próprio no Gateway. */
const FINANCIAL_BATCH = 5
/** Leitura canônica tem fila e orçamento próprios, independentes da retomada de crédito. */
const PAYMENT_LOOKUP_IDLE_MS = 2 * 60_000
const PAYMENT_LOOKUP_BATCH = 5
/** Compra sem nenhuma cobrança registrada: depois disso a família volta a poder comprar. */
export const STALE_ORDER_MS = 24 * 60 * 60_000

function retryDelay(attempts: number) {
  return Math.min(30_000 * 2 ** Math.max(0, attempts - 1), 30 * 60_000)
}

function assertOrderCredit(
  receipt: CourseCreditReceipt,
  order: OrderDetail['order'],
  claimId?: string,
) {
  const claim = receipt.claim
  if (
    claim.operationId !== stableUuid(order.id, 'credit') ||
    claim.buyerAccountId !== order.accountId ||
    claim.orderId !== order.id ||
    claim.familyId !== order.familyId ||
    claim.sourcePaymentId !== order.creditSourcePaymentId ||
    claim.amountCents !== order.appliedCreditCents ||
    (claimId !== undefined && claim.id !== claimId)
  )
    throw new OrderDependencyUnavailableError('payments', 'Recibo de crédito divergente do pedido.')
}

function view(detail: OrderDetail): FamilyOrderView {
  const read = readOrderSnapshot(detail.order)
  const descriptions = new Map(
    read.ok ? read.snapshot.components.map((item) => [item.id, item.description]) : [],
  )
  return {
    orderId: detail.order.id,
    state: detail.order.state,
    reviewReason: detail.order.reviewReason,
    saleTotalCents: detail.order.saleTotalCents,
    appliedCreditCents: detail.order.appliedCreditCents,
    newMoneyCents: detail.order.newMoneyCents,
    components: detail.components.map((component) => {
      const operations = detail.operations.filter(
        (item) => item.componentId === component.componentId,
      )
      const receipt = operations.find((item) => item.state === component.deliveryState)?.receipt
      const charge = detail.charges.find((item) =>
        item.componentIds.includes(component.componentId),
      )
      const awaitingPeriod = detail.cycles.some(
        (item) => item.chargeId === charge?.id && item.state === 'awaiting_period',
      )
      return {
        componentId: component.componentId,
        description: descriptions.get(component.componentId) ?? '',
        fundingKind: component.fundingKind,
        fundingState: component.fundingState,
        deliveryState: component.deliveryState,
        period: operations.at(-1)?.period ?? null,
        reviewReason:
          component.reviewReason ?? (receipt?.status === 'needs_review' ? receipt.reason : null),
        dependency:
          receipt?.status === 'awaiting_dependency'
            ? receipt.dependency
            : awaitingPeriod
              ? 'payments_period'
              : null,
      }
    }),
    charges: detail.charges.map((charge) => ({
      kind: charge.kind,
      state: charge.state,
      amountCents: charge.amountCents,
      paymentId: charge.paymentId,
    })),
  }
}

/**
 * Checkout misto da família (P1-05): plano mensal, biblioteca anual e oficina no mesmo pedido, cada
 * um com termos, vigência e financiamento próprios. O pedido é gravado antes de qualquer efeito
 * externo, e cada passo (reservar crédito, cobrar, aplicar crédito, entregar) pode ser repetido:
 * a mesma chave retoma a compra, o webhook confirma o dinheiro e o ciclo conclui o que ficou aberto.
 */
export function createFamilyOrderService(deps: FamilyOrderDeps) {
  const creditFacts = {
    family: deps.family,
    courseCredits: deps.courseCredits,
    authorizations: deps.courseCreditAuthorizations,
    familyHadBase: (familyId: string, exceptOrderId: string | null) =>
      deps.store.familyHadBase(familyId, exceptOrderId),
    clock: deps.clock,
  }
  async function detailOrThrow(orderId: string) {
    const detail = await deps.store.detail(orderId)
    if (!detail) throw new FamilyOrderNotFoundError('Pedido não encontrado.')
    return detail
  }

  /** `retry` = o Members não respondeu; o ciclo tenta de novo. */
  async function deliver(operation: OperationRow): Promise<'done' | 'retry'> {
    const { order } = await detailOrThrow(operation.orderId)
    const review = async (reason: string) => {
      const receipt: ComponentFulfillmentReceipt = {
        status: 'needs_review',
        operationId: operation.id,
        reason: reason.slice(0, 500),
      }
      await deps.store.finishOperation(operation, { receipt }, deps.clock())
      return 'done' as const
    }
    const read = readOrderSnapshot(order)
    if (!read.ok) return review(read.reason)
    const components = read.snapshot.components
    const purchased = components.find((item) => item.id === operation.componentId)
    if (!purchased) return review('Componente ausente do snapshot.')
    let component = purchased
    let fundedAt = operation.fundedAt.toISOString()
    // Criança extra que acompanha a mensalidade da base: o período novo da base, pelo preço aceito.
    // Coterminal começa no `fundedAt` (contrato do Core): a geração do ciclo começa onde o período
    // da base começa, que o plano já conferiu ser o fim do período anterior da extra.
    if (
      operation.generation > 1 &&
      purchased.delivery.kind === 'family_profile_extension' &&
      purchased.delivery.parent.kind === 'existing_family_license'
    ) {
      const licenseVersion = await deps.store.riderBaseVersion(operation)
      if (licenseVersion === null || !operation.period?.endsAt)
        return review('Renovação da criança extra sem a entrega da base conferida.')
      component = riderCycleComponent(purchased, {
        licenseVersion,
        periodEndsAt: operation.period.endsAt,
      })
      fundedAt = operation.period.startsAt
    }
    // Só a oficina não tem vigência aqui (o Members não abre licença para ela, P1-16).
    const period =
      operation.period ??
      (component.duration.kind === 'workshop_occurrences'
        ? { startsAt: fundedAt, endsAt: null }
        : null)
    if (!period) return review('Operação sem vigência comprada.')
    const delivery = component.delivery
    const parent: PurchasedOfferComponent | null =
      delivery.kind === 'family_profile_extension' && delivery.parent.kind === 'purchase_component'
        ? (components.find(
            (item) =>
              delivery.parent.kind === 'purchase_component' &&
              item.id === delivery.parent.componentId,
          ) ?? null)
        : null
    try {
      const receipt = await deps.members.fulfill({
        operationId: operation.id,
        orderId: operation.orderId,
        componentId: operation.componentId,
        generation: operation.generation,
        snapshotSha256: order.snapshotSha256,
        component,
        parentComponent: parent,
        beneficiary: { kind: 'family', familyId: order.familyId },
        fundedAt,
        period,
      })
      await deps.store.finishOperation(operation, { receipt }, deps.clock())
      return 'done'
    } catch (error) {
      if (error instanceof DeliveryRefusedError) return review(errorText(error))
      const now = deps.clock()
      deps.log('family_order.fulfillment_retry', {
        orderId: operation.orderId,
        componentId: operation.componentId,
        generation: operation.generation,
        attempts: operation.attempts,
      })
      await deps.store.finishOperation(
        operation,
        {
          retryAt: new Date(now.getTime() + retryDelay(operation.attempts)),
          error: errorText(error),
        },
        now,
      )
      return 'retry'
    }
  }

  /** Entrega já na requisição, uma a uma. Se o Members não responde, o ciclo assume o resto. */
  async function deliverOrder(orderId: string) {
    for (;;) {
      const [operation] = await deps.store.claimOperations({
        now: deps.clock(),
        limit: 1,
        leaseMs: LEASE_MS,
        orderId,
      })
      if (!operation || (await deliver(operation)) === 'retry') return
    }
  }

  /**
   * Reserva, aplica ou devolve o crédito conforme o que está gravado. Cada chamada ao Payments é
   * idempotente; resposta perdida é retomada aqui pela mesma chave, pelo webhook ou pelo ciclo.
   */
  async function settleCredit(orderId: string) {
    let detail = await detailOrThrow(orderId)
    if (detail.order.snapshotInvalidAt || !readOrderSnapshot(detail.order).ok) {
      await deps.store.settle(orderId, deps.clock())
      return
    }
    if (creditRequiresReview(detail.components)) return
    if (detail.order.creditState === 'pending') {
      const sourcePaymentId = detail.order.creditSourcePaymentId
      // Crédito gravado antes do crédito do curso não tem origem: uma pessoa confere.
      if (!sourcePaymentId) {
        await deps.store.holdCredit(
          orderId,
          'Crédito do pedido sem origem identificada.',
          deps.clock(),
        )
        return
      }
      let reserved: Awaited<ReturnType<CreditsPort['reserve']>>
      try {
        reserved = await deps.credits.reserve({
          operationId: stableUuid(orderId, 'credit'),
          orderId,
          familyId: detail.order.familyId,
          sourcePaymentId,
          buyerAccountId: detail.order.accountId,
          amountCents: detail.order.appliedCreditCents,
        })
        assertOrderCredit(reserved, detail.order)
      } catch (error) {
        if (!(error instanceof CreditRefusedError)) throw error
        if (
          error.reason === 'not_available' &&
          (await deps.store.creditReservationRefused(orderId, deps.clock()))
        ) {
          throw new FamilyOrderValidationError(error.message)
        }
        await deps.store.holdCredit(
          orderId,
          `O Payments recusou reservar o crédito: ${error.message}`,
          deps.clock(),
        )
        return
      }
      await deps.store.attachCredit(orderId, reserved.claim.id, deps.clock())
      detail = await detailOrThrow(orderId)
    }
    const { order } = detail
    if (creditRequiresReview(detail.components)) return
    if (order.creditState !== 'reserved' || !order.creditApplicationId) return
    const decision = creditDecision(detail)
    if (decision === 'wait') return
    let claim: CourseCreditReceipt['claim']
    try {
      // Sem cobrança nenhuma, o crédito financia tudo e aplica direto da reserva.
      const receipt =
        decision === 'apply'
          ? await deps.credits.apply(order.creditApplicationId, detail.charges.length === 0)
          : await deps.credits.release(order.creditApplicationId)
      claim = receipt.claim
      assertOrderCredit(receipt, order, order.creditApplicationId)
    } catch (error) {
      if (!(error instanceof CreditRefusedError)) throw error
      // Recusa definitiva com dinheiro possivelmente já recebido: uma pessoa precisa conferir.
      deps.log('family_order.credit_refused', { orderId, decision, message: errorText(error) })
      await deps.store.holdCredit(
        orderId,
        `O Payments recusou ${decision === 'apply' ? 'aplicar' : 'devolver'} o crédito: ${errorText(error)}`,
        deps.clock(),
      )
      return
    }
    if (decision === 'apply' && claim.state === 'applied')
      await deps.store.creditApplied(orderId, new Date(claim.updatedAt), deps.clock())
    else if (decision === 'release' && claim.state === 'released')
      await deps.store.creditReleased(orderId, deps.clock())
    else throw new OrderDependencyUnavailableError('payments', 'Estado do crédito não confirmado.')
  }

  /**
   * Antes da primeira cobrança de um pedido com crédito, o Payments registra todas as cobranças do
   * pedido na reserva (idempotente). Sem a reserva viva, nada é cobrado.
   */
  async function startCredit(detail: OrderDetail): Promise<boolean> {
    const { order } = detail
    if (order.appliedCreditCents === 0) return true
    if (order.creditState !== 'reserved' || !order.creditApplicationId) return false
    const targets = [...detail.charges]
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((charge) => ({ idempotencyKey: charge.idempotencyKey, chargeId: charge.id }))
    try {
      const receipt = await deps.credits.start(order.creditApplicationId, targets)
      assertOrderCredit(receipt, order, order.creditApplicationId)
      if (receipt.claim.state !== 'executing')
        throw new OrderDependencyUnavailableError('payments', 'Crédito do curso não iniciado.')
    } catch (error) {
      if (!(error instanceof CreditRefusedError)) throw error
      deps.log('family_order.credit_refused', { orderId: order.id, decision: 'start' })
      await deps.store.holdCredit(
        order.id,
        `O Payments recusou iniciar o crédito: ${errorText(error)}`,
        deps.clock(),
      )
      return false
    }
    return true
  }

  /**
   * Cobra o que falta, a assinatura primeiro. Para na primeira cobrança recusada ou sem resposta:
   * não cobra os avulsos de uma compra cujo plano ainda está indefinido.
   */
  async function dispatch(detail: OrderDetail, input: ParsedOrderInput) {
    const charges = [...detail.charges].sort(
      (a, b) => Number(a.kind === 'one_time') - Number(b.kind === 'one_time'),
    )
    let creditStarted = false
    for (const charge of charges) {
      if (
        charge.kind === 'subscription' &&
        charge.state === 'dispatched' &&
        charge.initialOutcome !== 'open'
      )
        return
      if (charge.state !== 'pending') continue
      const { payer, recurringCard, oneTimeMethod } = input
      if (!payer) return
      const read = readOrderSnapshot(detail.order)
      const referral = input.indicacao
        ? { code: input.indicacao, accountId: input.accountId }
        : undefined
      const metadata = {
        // O comprador é o adulto tanto na recorrência quanto no pagamento único do anual.
        billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
        familyOrderId: charge.orderId,
        familyId: detail.order.familyId,
        chargeId: charge.id,
        // Bônus do embaixador proporcional ao dinheiro elegível da base (proposta Família).
        ...(read.ok
          ? familyReferralBasisMetadata(read.snapshot, charge.componentIds, referral)
          : {}),
        ...(read.ok && charge.kind === 'one_time'
          ? familyCashAllocationMetadata(read.snapshot, charge, detail.order.familyId)
          : {}),
      }
      const common = {
        idempotencyKey: charge.idempotencyKey,
        amountCents: charge.amountCents,
        payer,
        metadata,
      }
      let send: () => ReturnType<PaymentsPort['createOneTime']>
      if (charge.kind === 'subscription') {
        if (!recurringCard) return
        const intervalMonths = chargeInterval(detail, charge)
        if (intervalMonths === null) return
        // Primeira cobrança reduzida pelo crédito do curso: o Payments confere a reserva iniciada.
        const courseCredit =
          charge.firstChargeCents !== null && detail.order.creditApplicationId
            ? {
                firstChargeCents: charge.firstChargeCents,
                courseCreditId: detail.order.creditApplicationId,
              }
            : null
        if (charge.firstChargeCents !== null && !courseCredit) return
        send = () =>
          deps.payments.createSubscription({
            ...common,
            intervalMonths,
            description: 'Sistema Zero — plano da família',
            card: recurringCard,
            courseCredit,
          })
      } else {
        if (!oneTimeMethod) return
        send = () =>
          deps.payments.createOneTime({
            ...common,
            description: 'Sistema Zero — compra da família',
            method: oneTimeMethod,
          })
      }
      if (!creditStarted) {
        if (!(await startCredit(detail))) return
        creditStarted = true
      }
      const authority = await deps.family.buyerFamily(input.accountId, detail.order.familyId)
      authority.assertCurrent()
      if (!(await deps.store.beginDispatch(charge, deps.clock(), authority))) return
      authority.assertCurrent()
      const result = await send()
      if (result.state === 'unknown') {
        deps.log('family_order.charge_unknown', { orderId: charge.orderId, chargeId: charge.id })
        return
      }
      if (result.state === 'rejected') {
        await deps.store.closeCharge(charge, deps.clock())
        return
      }
      await deps.store.recordDispatch(
        charge,
        {
          paymentId: result.paymentId,
          subscriptionId: result.subscriptionId,
          initialOutcome: result.outcome,
        },
        deps.clock(),
      )
      if (result.outcome === 'closed') await deps.store.closeCharge(charge, deps.clock())
      if (result.outcome !== 'open') return
    }
  }

  function chargeInterval(detail: OrderDetail, charge: ChargeRow): number | null {
    const read = readOrderSnapshot(detail.order)
    const duration = read.ok
      ? read.snapshot.components.find((item) => charge.componentIds.includes(item.id))?.duration
      : null
    return duration?.kind === 'billing_cycle' ? duration.intervalMonths : null
  }

  /**
   * A compra da oficina que fechou sem pagamento (pedido `canceled` ou `expired`) devolve a vaga ou
   * a turma reservada na hora, sem esperar o prazo da reserva. O Members só libera o que ainda está
   * `held` e com a mesma operação da reserva (gravada na linha da cotação), então repetir é seguro e
   * uma vaga já confirmada nunca é desfeita. Falha fica no log: a varredura do Members ainda libera
   * a reserva quando ela vence.
   */
  async function releaseWorkshopHolds(orderId: string) {
    const holds = deps.workshopHolds
    if (!holds) return
    const detail = await detailOrThrow(orderId)
    if (detail.order.state !== 'canceled' && detail.order.state !== 'expired') return
    const read = readOrderSnapshot(detail.order)
    if (!read.ok) return
    const operations = new Map(
      read.snapshot.pricingQuoteSnapshot.lines.flatMap((line) =>
        line.quantityBasis.kind === 'purchase_selection'
          ? [[line.componentId, line.quantityBasis.operationId] as const]
          : [],
      ),
    )
    const releases = new Map<string, () => Promise<unknown>>()
    for (const component of read.snapshot.components) {
      const operationId = operations.get(component.id)
      if (!operationId || component.delivery.kind !== 'resource_access') continue
      for (const resource of component.delivery.resources) {
        if (resource.kind === 'official_workshop_participation')
          releases.set(`seat:${resource.participantId}`, () =>
            holds.release(resource.participantId, operationId),
          )
        else if (resource.kind === 'official_workshop_group')
          releases.set(`group:${resource.offeringId}`, () =>
            holds.releaseGroup(resource.offeringId, operationId),
          )
      }
    }
    for (const [key, release] of releases)
      try {
        await release()
      } catch (error) {
        deps.log('family_order.workshop_release_failed', {
          orderId,
          hold: key,
          message: errorText(error),
        })
      }
  }

  /**
   * A família de quem compra no começo de uma etapa. Pela conta, a sessão é relida junto
   * (`renew`): cada etapa do pedido tem a sua conferência de 2 s, em vez de o pedido inteiro caber
   * numa só (MP-12, 28/12/2026). Sem conta (pedido interno), só a família.
   */
  function stageFamily(
    account: CurrentFamilyAccountAuthority | undefined,
    accountId: string,
    familyId?: string,
  ) {
    const read = () => deps.family.buyerFamily(accountId, familyId)
    return account ? account.renew(read) : read()
  }

  /** Abre a etapa seguinte do pedido pela conta (sessão e família relidas); sem conta, nada. */
  async function renewStage(
    account: CurrentFamilyAccountAuthority | undefined,
    accountId: string,
    familyId: string,
  ) {
    if (account) await account.renew(() => deps.family.buyerFamily(accountId, familyId))
  }

  /**
   * Continua o pedido e, pela conta, confere a sessão de novo antes de devolver a vista: a
   * cobrança no Payments não roda sob a conferência da conta (cada efeito relê a família) e pode
   * passar de 2 s sozinha; a vista (e o Pix lido depois) só sai para a sessão ainda atual.
   */
  async function proceedFor(
    orderId: string,
    input: ParsedOrderInput,
    familyId: string,
    account: CurrentFamilyAccountAuthority | undefined,
  ) {
    const view = await proceed(orderId, input)
    await renewStage(account, input.accountId, familyId)
    return view
  }

  /** Continua o pedido de onde parou. Criar e repetir a mesma chave passam por aqui. */
  async function proceed(orderId: string, input: ParsedOrderInput): Promise<FamilyOrderView> {
    await deps.store.settle(orderId, deps.clock())
    // A retomada interativa também exige autoridade atual antes de novo efeito financeiro.
    const current = await detailOrThrow(orderId)
    const authority = await deps.family.buyerFamily(input.accountId, current.order.familyId)
    authority.assertCurrent()
    // Crédito reservado antes de cobrar: sem saldo, nenhuma cobrança é criada.
    await settleCredit(orderId)
    const detail = await detailOrThrow(orderId)
    if (detail.order.state === 'awaiting_payment') {
      await dispatch(detail, input)
      await settleCredit(orderId)
    }
    await releaseWorkshopHolds(orderId)
    await deliverOrder(orderId)
    return view(await detailOrThrow(orderId))
  }

  async function confirmPayment(
    charge: ChargeRow,
    event: Readonly<{
      paymentId: string
      paidAt: Date
      access: SubscriptionCycleAccess | null
    }>,
  ) {
    await deps.store.recordPayment(
      {
        orderId: charge.orderId,
        chargeId: charge.id,
        paymentId: event.paymentId,
        paidAt: event.paidAt,
        access: event.access,
      },
      deps.clock(),
    )
    await settleCredit(charge.orderId)
    await deliverOrder(charge.orderId)
  }

  async function resumeOrders() {
    const now = deps.clock().getTime()
    const guarded = async (orderId: string, step: () => Promise<unknown>) => {
      try {
        await step()
      } catch (error) {
        deps.log('family_order.resume_failed', { orderId, message: errorText(error) })
      }
    }
    for (const orderId of await deps.store.staleOrders(new Date(now - STALE_ORDER_MS)))
      await guarded(orderId, async () => {
        if (await deps.store.closeUncharged(orderId, 'expired', deps.clock())) {
          deps.log('family_order.expired', { orderId })
          await releaseWorkshopHolds(orderId)
        }
      })
    const creditOrders = await deps.store.claimCreditDue({
      cutoff: new Date(now - CREDIT_RESUME_MS),
      now: new Date(now),
      limit: FINANCIAL_BATCH,
    })
    for (const orderId of creditOrders) await guarded(orderId, () => settleCredit(orderId))
    return creditOrders.length
  }

  async function recoverPayments() {
    const now = deps.clock()
    const charges = await deps.store.claimPaymentLookups({
      cutoff: new Date(now.getTime() - PAYMENT_LOOKUP_IDLE_MS),
      now,
      limit: PAYMENT_LOOKUP_BATCH,
    })
    for (const charge of charges) {
      try {
        const payment = await deps.payments.lookupPaidOneTime(charge.idempotencyKey)
        if (!payment) continue
        if (
          payment.orderId !== charge.orderId ||
          payment.chargeId !== charge.id ||
          payment.amountCents !== charge.amountCents ||
          payment.subscriptionId !== null ||
          (charge.paymentId !== null && charge.paymentId !== payment.paymentId) ||
          !Number.isFinite(payment.paidAt.getTime()) ||
          payment.paidAt.getTime() > deps.clock().getTime()
        )
          throw new OrderDependencyUnavailableError(
            'payments',
            'Pagamento divergente da cobrança original.',
          )
        if (charge.paymentId === null && !(await deps.store.adoptPayment(payment, deps.clock())))
          continue
        await confirmPayment(charge, {
          paymentId: payment.paymentId,
          paidAt: payment.paidAt,
          access: null,
        })
      } catch (error) {
        deps.log('family_order.payment_recovery_failed', {
          orderId: charge.orderId,
          chargeId: charge.id,
          message: errorText(error),
        })
      }
    }
    return charges.length
  }

  /**
   * O que a cotação reservada pode ser, por porta da conta (Mesa da família, lote 6). A assinatura
   * e a biblioteca nunca levam criança extra coterminal (ela tem porta própria, com login recente e
   * as guardas da mensalidade); a criança extra só leva crianças extras da base vigente da família,
   * no meio que a cotação mostrou e sem passar do teto. Só vale para pedido NOVO: a repetição de um
   * pedido conhecido sai antes, igual a qualquer outro.
   */
  function assertAccountQuoteShape(
    shape: AccountQuoteShape,
    quote: FamilyPricingQuote,
    coverage: FamilyQuoteCoverage,
    input: ParsedOrderInput,
  ) {
    if (shape === 'no_coterm') {
      if (quote.components.some((component) => component.coTerm))
        throw new FamilyOrderValidationError(
          'Esta cotação é de criança extra. Inclua a criança extra pela Conta.',
        )
      return
    }
    const base = coverage.activeFamilyPlan?.base
    if (!base)
      throw new FamilyExtraRefusedError(
        'FAMILY_EXTRA_BASE_NOT_CURRENT',
        FAMILY_EXTRA_REFUSAL_MESSAGES.FAMILY_EXTRA_BASE_NOT_CURRENT,
      )
    const count = quote.components.length
    if (
      count < 1 ||
      count > FAMILY_EXTRA_PROFILES_MAX ||
      count !== input.acceptances.length ||
      quote.components.some(
        (component) =>
          component.unit !== 'additional_profile' ||
          component.quantity !== 1 ||
          !component.coTerm ||
          component.coTerm.licenseId !== base.licenseId ||
          component.coTerm.licenseVersion !== base.licenseVersion,
      )
    )
      throw new FamilyOrderValidationError('Esta cotação não é de criança extra da sua família.')
    if (Date.parse(quote.snapshot.expiresAt) <= deps.clock().getTime())
      throw new FamilyQuoteExpiredError()
    if (base.extraProfiles + count > FAMILY_EXTRA_PROFILES_MAX)
      throw new FamilyExtraRefusedError(
        'FAMILY_EXTRA_LIMIT',
        FAMILY_EXTRA_REFUSAL_MESSAGES.FAMILY_EXTRA_LIMIT,
      )
    const method = input.oneTimeMethod?.kind
    if (
      input.recurringCard ||
      input.courseCredit ||
      !method ||
      quote.components.some((component) => !component.paymentMethods.includes(method))
    )
      throw new FamilyOrderValidationError('Este meio de pagamento não vale para esta cotação.')
  }

  async function createOrder(
    rawInput: CreateFamilyOrderInput,
    account?: CurrentFamilyAccountAuthority,
    shape?: AccountQuoteShape,
  ): Promise<FamilyOrderView> {
    const input = CreateFamilyOrderInputSchema.parse(rawInput)
    account?.assertAccount(input.accountId)
    if (input.indicacao && (!account || shape !== 'no_coterm'))
      throw new FamilyOrderValidationError('Indicação exclusiva da assinatura pela conta.')
    const requestHash = createHash('sha256').update(JSON.stringify(input)).digest('hex')
    const known = await deps.store.findByIdempotency(input.accountId, input.idempotencyKey, account)
    account?.assertCurrent()
    // O hash vincula o código ao comando original. Um código de campanha, presente ou
    // desativado não é indicação pessoal. Falha de consulta nunca vira venda sem origem.
    if (input.indicacao) {
      const active = await deps.verifyReferral?.(input.indicacao)
      account?.assertCurrent()
      if (active == null)
        throw new OrderDependencyUnavailableError(
          'referrals',
          'Não foi possível conferir a indicação agora.',
        )
      if (!active) delete input.indicacao
    }
    if (known) {
      if (known.requestHash !== requestHash)
        throw new FamilyOrderConflictError('Esta chave já foi usada com outro pedido.')
      return proceedFor(known.id, input, known.familyId, account)
    }
    const family = await stageFamily(account, input.accountId)
    const { familyId } = family
    const orderId = stableUuid(input.accountId, input.idempotencyKey)
    account?.assertCurrent()
    // Só leituras, depois de identificar a família. A reserva continua depois da
    // conferência do escopo e da cobertura. A gravação compara o estado de novo.
    const [quoteScope, expectedFamilyState] = await Promise.all([
      deps.catalog.scope(input.quoteId, input.checkoutContextId),
      deps.store.captureFamilyState(familyId, account),
    ])
    account?.assertCurrent()
    if (
      quoteScope.quoteId !== input.quoteId ||
      quoteScope.checkoutContextId !== input.checkoutContextId
    )
      throw new OrderDependencyUnavailableError('catalog', 'Escopo de cotação divergente.')
    const coverage = await deps.family.coverage({
      accountId: input.accountId,
      familyId,
      libraries: quoteScope.libraries,
    })
    account?.assertCurrent()
    // A reserva no Catalog é outra etapa: sessão e família conferidas de novo, com janela própria.
    await renewStage(account, input.accountId, familyId)
    const quote = await deps.catalog.claim(input.quoteId, {
      checkoutContextId: input.checkoutContextId,
      orderId,
      coverage,
    })
    account?.assertCurrent()
    if (shape) assertAccountQuoteShape(shape, quote, coverage, input)
    // Claim antigo não é um pedido financeiro já aceito. Num retry sem pedido persistido,
    // a cobertura atual ainda impede criar outra base; o replay conhecido saiu acima.
    const base = quote.components.find((item) => item.benefits.familyProfileCapacity > 0)
    if (base) {
      const renews = base.renewsLicense
      const current = coverage.activeFamilyPlan
      if (current || renews) {
        const term = current?.base
        const window = term ? familyAnnualRenewal(term, deps.clock()) : null
        if (
          !renews ||
          !term ||
          term.licenseId !== renews.licenseId ||
          term.licenseVersion !== renews.licenseVersion ||
          window?.state !== 'open' ||
          window.startsAt !== renews.startsAt ||
          window.endsAt !== renews.endsAt
        )
          throw new FamilyOrderConflictError(
            'O plano atual da família mudou; solicite uma nova cotação.',
          )
      }
    }
    const claimedScope = familyQuoteLibraryScope(quote)
    if (
      claimedScope.quoteId !== quoteScope.quoteId ||
      claimedScope.checkoutContextId !== quoteScope.checkoutContextId ||
      JSON.stringify(claimedScope.libraries) !== JSON.stringify([...quoteScope.libraries].sort())
    )
      throw new OrderDependencyUnavailableError(
        'catalog',
        'A seleção reservada diverge da cotação conferida.',
      )
    const libraryIds: Record<string, string | null> = {}
    for (const component of quote.components) {
      const library = component.benefits.library
      if (!library) continue
      account?.assertCurrent()
      const libraryId = await deps.libraries.publishedLibraryId(library)
      // Sem id publicado não há o que entregar: recusa com a dependência, sem inventar recurso.
      if (!libraryId)
        throw new OrderDependencyUnavailableError(
          'P1-10',
          `A biblioteca "${component.description}" ainda não foi publicada (P1-10).`,
        )
      account?.assertCurrent()
      libraryIds[library] = libraryId
    }
    if (input.courseCredit) {
      // O crédito lê compras e autorizações dos adultos (Members, Payments e banco): etapa própria.
      account?.assertCurrent()
      await renewStage(account, input.accountId, familyId)
    }
    const courseCredit = input.courseCredit
      ? await resolveOrderCourseCredit(creditFacts, {
          accountId: input.accountId,
          familyId,
          orderId,
          quote,
          coverage,
          sourcePaymentId: input.courseCredit.sourcePaymentId,
          expectedCreditCents: input.courseCredit.expectedCreditCents,
        })
      : null
    const workshops = []
    for (const workshopRef of input.workshopRefs)
      workshops.push(await deps.workshops.priced({ accountId: input.accountId, workshopRef }))
    account?.assertCurrent()
    const now = deps.clock()
    const built = buildFamilyOrder({
      orderId,
      accountId: input.accountId,
      quote,
      acceptances: input.acceptances,
      libraryIds,
      workshops,
      courseCredit,
      acceptedAt: input.acceptances.reduce(
        (latest, item) => (item.acceptedAt > latest ? item.acceptedAt : latest),
        input.acceptances[0]?.acceptedAt ?? now.toISOString(),
      ),
    })
    return persistBuiltOrder({
      input,
      account,
      built,
      orderId,
      familyId,
      expectedFamilyState,
      requestHash,
      quoteId: input.quoteId,
      creditSourcePaymentId: courseCredit?.sourcePaymentId ?? null,
      now,
    })
  }

  /** O final comum de qualquer pedido já montado: cobranças, financiamentos, gravação e cobrança. */
  async function persistBuiltOrder(args: {
    input: ParsedOrderInput
    account: CurrentFamilyAccountAuthority | undefined
    built: ReturnType<typeof buildFamilyOrder>
    orderId: string
    familyId: string
    expectedFamilyState: Awaited<ReturnType<FamilyOrderStore['captureFamilyState']>>
    requestHash: string
    quoteId: string
    creditSourcePaymentId: string | null
    now: Date
  }): Promise<FamilyOrderView> {
    const {
      input,
      account,
      built,
      orderId,
      familyId,
      expectedFamilyState,
      requestHash,
      quoteId,
      creditSourcePaymentId,
      now,
    } = args
    const snapshot = built.snapshot
    const lines = new Map(
      snapshot.pricingQuoteSnapshot.lines.map((line) => [line.componentId, line]),
    )
    const groups = fundingGroups(snapshot.components)
    const oneTimeNewMoney = groups.oneTime.reduce(
      (sum, item) => sum + (lines.get(item.componentId)?.newMoneyCents ?? 0),
      0,
    )
    if (groups.recurring.length && (!input.payer || !input.recurringCard))
      throw new FamilyOrderValidationError('A assinatura mensal exige cartão e dados do pagador.')
    if (oneTimeNewMoney > 0 && (!input.payer || !input.oneTimeMethod))
      throw new FamilyOrderValidationError('Escolha como pagar os componentes avulsos.')
    const charges = [
      ...groups.recurring.map((group) => {
        // Mensal com o crédito do curso: só a primeira cobrança sai reduzida.
        const credit = group.componentIds.reduce(
          (sum, id) => sum + (lines.get(id)?.creditAppliedCents ?? 0),
          0,
        )
        return {
          id: stableUuid(orderId, 'charge', 'subscription', group.agreementRef),
          orderId,
          kind: 'subscription' as const,
          agreementRef: group.agreementRef,
          componentIds: [...group.componentIds],
          amountCents: group.amountCents,
          firstChargeCents: credit > 0 ? group.amountCents - credit : null,
          idempotencyKey: `family-order:${orderId}:subscription:${group.agreementRef}`,
        }
      }),
      ...(oneTimeNewMoney > 0
        ? [
            {
              id: stableUuid(orderId, 'charge', 'one-time'),
              orderId,
              kind: 'one_time' as const,
              agreementRef: null,
              componentIds: groups.oneTime
                .filter((item) => (lines.get(item.componentId)?.newMoneyCents ?? 0) > 0)
                .map((item) => item.componentId),
              amountCents: oneTimeNewMoney,
              firstChargeCents: null,
              idempotencyKey: `family-order:${orderId}:one-time`,
            },
          ]
        : []),
    ]
    const fundings = snapshot.components.flatMap((component) => {
      const line = lines.get(component.id)
      const rows = []
      if (line && line.creditAppliedCents > 0)
        rows.push({
          id: stableUuid(orderId, 'funding', component.id, 'credit'),
          orderId,
          componentId: component.id,
          sourceKind: 'credit' as const,
          chargeId: null,
          amountCents: line.creditAppliedCents,
        })
      const charge = charges.find((item) => item.componentIds.includes(component.id))
      if (line && line.newMoneyCents > 0 && charge)
        rows.push({
          id: stableUuid(orderId, 'funding', component.id, charge.id),
          orderId,
          componentId: component.id,
          sourceKind: 'payment' as const,
          chargeId: charge.id,
          amountCents: line.newMoneyCents,
        })
      return rows
    })
    // A gravação é a sua própria etapa: sessão e família relidas juntas antes de gravar.
    const authority = await stageFamily(account, input.accountId, familyId)
    authority.assertCurrent()
    const order = await deps.store.create(
      {
        expectedFamilyState,
        order: {
          id: orderId,
          accountId: input.accountId,
          familyId,
          idempotencyKey: input.idempotencyKey,
          requestHash,
          snapshot,
          snapshotSha256: built.sha256,
          quoteId,
          creditSourcePaymentId,
        },
        components: snapshot.components.map((component, position) => ({
          orderId,
          componentId: component.id,
          position,
          fundingKind: component.duration.kind === 'billing_cycle' ? 'recurring' : 'one_time',
          netCents: component.netCents,
          creditCents: lines.get(component.id)?.creditAppliedCents ?? 0,
          offerId: component.sourceOffer.offerId,
          offerRevision: component.sourceOffer.offerRevision,
          termsVersion: component.sourceOffer.termsVersion,
          termsSha256: component.sourceOffer.termsSha256,
        })),
        acceptances: snapshot.components.map((component) => ({
          id: component.sourceOffer.acceptanceRecordRef,
          orderId,
          componentId: component.id,
          accountId: input.accountId,
          termsVersion: component.sourceOffer.termsVersion,
          termsSha256: component.sourceOffer.termsSha256,
          acceptedAt: new Date(component.sourceOffer.acceptedAt),
        })),
        charges,
        fundings,
      },
      now,
      account ?? authority,
    )
    return proceedFor(order.id, input, familyId, account)
  }

  /**
   * Ingresso da oficina oficial pela conta (proposta Família, Etapa 4). Sem cotação do Catalog: a
   * oferta oficial é da turma. Relê a MESMA reserva no Members (idempotente pela operação), confere
   * o texto aceito, monta o ingresso e grava pelo mesmo final de qualquer pedido. A reserva vencida
   * ou fora da venda recusa sem cobrar.
   */
  async function createWorkshopOrder(
    raw: CreateWorkshopOrderInput,
    account?: CurrentFamilyAccountAuthority,
  ): Promise<FamilyOrderView> {
    const input = CreateWorkshopOrderInputSchema.parse(raw)
    account?.assertAccount(input.accountId)
    const requestHash = createHash('sha256').update(JSON.stringify(input)).digest('hex')
    const parsed: ParsedOrderInput = {
      accountId: input.accountId,
      idempotencyKey: input.idempotencyKey,
      quoteId: stableUuid(input.operationId, 'workshop-quote'),
      checkoutContextId: stableUuid(input.operationId, 'workshop-checkout'),
      acceptances: [],
      workshopRefs: [],
      courseCredit: null,
      payer: input.payer,
      oneTimeMethod: input.oneTimeMethod,
      recurringCard: null,
    }
    const known = await deps.store.findByIdempotency(input.accountId, input.idempotencyKey, account)
    account?.assertCurrent()
    if (known) {
      if (known.requestHash !== requestHash)
        throw new FamilyOrderConflictError('Esta chave já foi usada com outro pedido.')
      return proceedFor(known.id, parsed, known.familyId, account)
    }
    if (!deps.workshopHolds)
      throw new OrderDependencyUnavailableError('members', 'Oficinas indisponíveis agora.')
    if (input.exclusive && input.profileId !== null)
      throw new FamilyOrderValidationError('A turma exclusiva não escolhe criança na compra.')
    const family = await stageFamily(account, input.accountId)
    const { familyId } = family
    if (
      input.profileId !== null &&
      !(await deps.family.canSelectProfiles(input.accountId, familyId, [input.profileId]))
    )
      throw new FamilyOrderValidationError('Escolha uma criança da sua família.')
    account?.assertCurrent()
    const orderId = stableUuid(input.accountId, input.idempotencyKey)
    const expectedFamilyState = await deps.store.captureFamilyState(familyId, account)
    account?.assertCurrent()
    // A reserva no Members é outra etapa: sessão e família conferidas de novo, com janela própria.
    await renewStage(account, input.accountId, familyId)
    const reserve = { operationId: input.operationId, cohortId: input.cohortId }
    const reservation = input.exclusive
      ? {
          kind: 'group' as const,
          hold: await deps.workshopHolds.holdGroup({ ...reserve, accountId: input.accountId }),
        }
      : {
          kind: 'seat' as const,
          hold: await deps.workshopHolds.hold({
            ...reserve,
            accountId: input.accountId,
            profileId: input.profileId,
          }),
        }
    account?.assertCurrent()
    const terms =
      reservation.kind === 'group'
        ? workshopGroupTerms(reservation.hold)
        : workshopTicketTerms(reservation.hold)
    if (terms.version !== input.termsVersion || terms.sha256 !== input.termsSha256)
      throw new FamilyOrderConflictError(
        reservation.kind === 'group'
          ? 'O texto da turma mudou. Leia de novo antes de pagar.'
          : 'O texto do ingresso mudou. Leia de novo antes de pagar.',
      )
    const now = deps.clock()
    const acceptedAt = now.toISOString()
    const build = { orderId, operationId: input.operationId, acceptedAt }
    const ticket =
      reservation.kind === 'group'
        ? buildWorkshopGroupTicket({ ...build, hold: reservation.hold })
        : buildWorkshopTicket({ ...build, hold: reservation.hold })
    const built = buildFamilyOrder({
      orderId,
      accountId: input.accountId,
      quote: ticket.quote,
      acceptances: [],
      libraryIds: {},
      workshops: [{ component: ticket.component, line: ticket.line }],
      courseCredit: null,
      acceptedAt,
    })
    return persistBuiltOrder({
      input: parsed,
      account,
      built,
      orderId,
      familyId,
      expectedFamilyState,
      requestHash,
      quoteId: parsed.quoteId,
      creditSourcePaymentId: null,
      now,
    })
  }

  return {
    /** Retomada financeira tem fila própria; não segura a entrega de quem já está financiado. */
    runFinancialCycle: resumeOrders,
    runPaymentRecoveryCycle: recoverPayments,

    /** Somente entregas pendentes; devolve as operações reivindicadas. */
    async runCycle(limit = 50): Promise<number> {
      let claimed = 0
      while (claimed < limit) {
        const operations = await deps.store.claimOperations({
          now: deps.clock(),
          limit: Math.min(CLAIM_BATCH, limit - claimed),
          leaseMs: LEASE_MS,
        })
        if (!operations.length) break
        claimed += operations.length
        for (const operation of operations) await deliver(operation)
      }
      return claimed
    },

    /** Cursos avulsos dos adultos e quanto cada um abate da base mostrada (proposta Família). */
    async courseCreditOptions(raw: unknown): Promise<{ options: readonly CourseCreditOption[] }> {
      const input = CourseCreditOptionsInputSchema.parse(raw)
      const { familyId } = await deps.family.buyerFamily(input.accountId)
      const coverage = await deps.family.coverage({
        accountId: input.accountId,
        familyId,
        libraries: [],
      })
      return {
        options: await courseCreditOptions(creditFacts, {
          accountId: input.accountId,
          familyId,
          coverage,
          base: { netCents: input.baseNetCents, recurring: input.baseRecurring },
        }),
      }
    },

    /** Cursos avulsos do titular e as autorizações vivas de cada um. */
    async courseCreditAuthorizations(
      raw: unknown,
      authority?: CurrentFamilyAccountAuthority,
    ): Promise<{ courses: readonly OwnCourseCreditAuthorizations[] }> {
      const input = CourseCreditAuthorizationsInputSchema.parse(raw)
      return { courses: await ownCourseCreditAuthorizations(creditFacts, input, authority) }
    },

    async authorizeCourseCredit(raw: unknown, authority?: CurrentFamilyAccountAuthority) {
      const input = GrantCourseCreditAuthorizationInputSchema.parse(raw)
      const result = await grantCourseCreditAuthorization(creditFacts, input, authority)
      if (result.created)
        deps.log('family_order.course_credit_authorized', {
          authorizationId: result.authorization.id,
          familyId: input.familyId,
          sourcePaymentId: input.sourcePaymentId,
        })
      return result
    },

    async revokeCourseCreditAuthorization(raw: unknown, authority?: CurrentFamilyAccountAuthority) {
      const input = RevokeCourseCreditAuthorizationInputSchema.parse(raw)
      const result = await revokeCourseCreditAuthorization(creditFacts, input, authority)
      if (result.revoked)
        deps.log('family_order.course_credit_authorization_revoked', {
          familyId: input.familyId,
          sourcePaymentId: input.sourcePaymentId,
        })
      return result
    },

    create: (rawInput: CreateFamilyOrderInput) => createOrder(rawInput),

    /** Aceite próprio atual. Depois do COMMIT o pedido/hash exatos são a operação durável. */
    /** Ingresso da oficina pela conta da sessão (a conta e o e-mail vêm da borda). */
    /** O ingresso pela conta: só o comando que a sessão atual autorizou (`workshop-order`). */
    async createWorkshopForAccount(
      rawInput: CreateWorkshopOrderInput,
      account: CurrentFamilyAccountAuthority,
      rawRequest: unknown,
    ): Promise<FamilyOrderView> {
      account.assertAccount(rawInput.accountId)
      account.assertFor('workshop-order', rawRequest)
      const body = FamilyAccountWorkshopOrderRequestSchema.parse(rawRequest)
      const input = CreateWorkshopOrderInputSchema.parse(rawInput)
      const { email: _email, ...payer } = input.payer
      const reconstructed = FamilyAccountWorkshopOrderRequestSchema.parse({
        idempotencyKey: input.idempotencyKey,
        operationId: input.operationId,
        cohortId: input.cohortId,
        profileId: input.profileId,
        termsVersion: input.termsVersion,
        termsSha256: input.termsSha256,
        payer,
        payment: input.oneTimeMethod,
      })
      if (JSON.stringify(body) !== JSON.stringify(reconstructed) || input.exclusive)
        throw new FamilyOrderValidationError(
          'O pedido difere do comando autorizado pela sessão atual.',
        )
      return createWorkshopOrder(input, account)
    },

    /** A turma exclusiva pela conta: só o comando que a sessão autorizou (`workshop-group-order`). */
    async createWorkshopGroupForAccount(
      rawInput: CreateWorkshopOrderInput,
      account: CurrentFamilyAccountAuthority,
      rawRequest: unknown,
    ): Promise<FamilyOrderView> {
      account.assertAccount(rawInput.accountId)
      account.assertFor('workshop-group-order', rawRequest)
      const body = FamilyAccountWorkshopGroupOrderRequestSchema.parse(rawRequest)
      const input = CreateWorkshopOrderInputSchema.parse(rawInput)
      const { email: _email, ...payer } = input.payer
      const reconstructed = FamilyAccountWorkshopGroupOrderRequestSchema.parse({
        idempotencyKey: input.idempotencyKey,
        operationId: input.operationId,
        cohortId: input.cohortId,
        termsVersion: input.termsVersion,
        termsSha256: input.termsSha256,
        payer,
        payment: input.oneTimeMethod,
      })
      if (
        JSON.stringify(body) !== JSON.stringify(reconstructed) ||
        !input.exclusive ||
        input.profileId !== null
      )
        throw new FamilyOrderValidationError(
          'O pedido difere do comando autorizado pela sessão atual.',
        )
      return createWorkshopOrder(input, account)
    },

    async createForAccount(
      rawInput: CreateFamilyOrderInput,
      account: CurrentFamilyAccountAuthority,
      rawRequest: unknown,
    ): Promise<FamilyOrderView> {
      account.assertAccount(rawInput.accountId)
      account.assertFor('subscribe-order', rawRequest)
      const body = FamilyAccountSubscribeOrderRequestSchema.parse(rawRequest)
      const input = CreateFamilyOrderInputSchema.parse(rawInput)
      if (!input.payer) throw new FamilyOrderValidationError('Pagador ausente.')
      const { email: _email, ...payer } = input.payer
      const payment = input.recurringCard
        ? { kind: 'card' as const, ...input.recurringCard }
        : input.oneTimeMethod
      const sameMethod = input.recurringCard
        ? input.oneTimeMethod?.kind === 'card' &&
          input.oneTimeMethod.token === input.recurringCard.token &&
          input.oneTimeMethod.brand === input.recurringCard.brand &&
          input.oneTimeMethod.last4 === input.recurringCard.last4
        : input.oneTimeMethod?.kind === 'pix'
      const reconstructed = FamilyAccountSubscribeOrderRequestSchema.parse({
        idempotencyKey: input.idempotencyKey,
        quoteId: input.quoteId,
        checkoutContextId: input.checkoutContextId,
        acceptances: input.acceptances.map(({ acceptedAt: _acceptedAt, ...item }) => item),
        courseCredit: input.courseCredit,
        indicacao: input.indicacao,
        payer,
        payment,
      })
      if (
        JSON.stringify(body) !== JSON.stringify(reconstructed) ||
        input.workshopRefs.length ||
        !sameMethod
      )
        throw new FamilyOrderValidationError(
          'O pedido difere do comando autorizado pela sessão atual.',
        )
      return createOrder(input, account, 'no_coterm')
    },

    /**
     * A criança extra depois de assinar pela conta (Mesa da família, lote 6): só o comando que a
     * sessão autorizou (`extra-order`), cobrança única (Pix ou cartão, sem assinatura nova nem
     * crédito do curso) e uma cotação só de crianças extras da base vigente (`extra_only`).
     */
    async createExtraForAccount(
      rawInput: CreateFamilyOrderInput,
      account: CurrentFamilyAccountAuthority,
      rawRequest: unknown,
    ): Promise<FamilyOrderView> {
      account.assertAccount(rawInput.accountId)
      account.assertFor('extra-order', rawRequest)
      const body = FamilyAccountExtraOrderRequestSchema.parse(rawRequest)
      const input = CreateFamilyOrderInputSchema.parse(rawInput)
      if (!input.payer || !input.oneTimeMethod)
        throw new FamilyOrderValidationError('Pagador ausente.')
      const { email: _email, ...payer } = input.payer
      const reconstructed = FamilyAccountExtraOrderRequestSchema.parse({
        idempotencyKey: input.idempotencyKey,
        quoteId: input.quoteId,
        checkoutContextId: input.checkoutContextId,
        acceptances: input.acceptances.map(({ acceptedAt: _acceptedAt, ...item }) => item),
        payer,
        payment: input.oneTimeMethod,
      })
      if (
        JSON.stringify(body) !== JSON.stringify(reconstructed) ||
        input.workshopRefs.length ||
        input.recurringCard ||
        input.courseCredit
      )
        throw new FamilyOrderValidationError(
          'O pedido difere do comando autorizado pela sessão atual.',
        )
      return createOrder(input, account, 'extra_only')
    },

    /** Webhook `payment.paid`/`subscription_period_confirmed`: `not_order` = segue o fluxo V1. */
    async handlePayment(
      event: Readonly<{
        paymentId: string
        subscriptionId: string | null
        paidAt: Date
        access: SubscriptionCycleAccess | null
      }>,
    ): Promise<'handled' | 'not_order'> {
      const charge = await deps.store.chargeForPayment(event.paymentId, event.subscriptionId)
      if (!charge) return 'not_order'
      await confirmPayment(charge, event)
      return 'handled'
    },

    /**
     * Pagamento que ninguém reconheceu (nem pedido, nem lead): pode ser de uma cobrança cuja
     * resposta se perdeu. Pergunta ao Payments de quem ele é e, se for nosso, confirma.
     */
    async adoptPayment(
      event: Readonly<{
        paymentId: string
        subscriptionId: string | null
        paidAt: Date
        access: SubscriptionCycleAccess | null
      }>,
    ): Promise<'handled' | 'not_order'> {
      const origin = await deps.payments.origin(event.paymentId)
      if (!origin || origin.subscriptionId !== event.subscriptionId) return 'not_order'
      const charge = await deps.store.adoptPayment(
        { ...origin, paymentId: event.paymentId },
        deps.clock(),
      )
      if (!charge) {
        deps.log('family_order.payment_not_adopted', {
          orderId: origin.orderId,
          chargeId: origin.chargeId,
          paymentId: event.paymentId,
        })
        return 'not_order'
      }
      await confirmPayment(charge, event)
      return 'handled'
    },

    /**
     * Cobrança encerrada no Payments (recusa ou vencimento). Recusa do 1º ciclo da assinatura não
     * entra aqui: a operadora ainda pode recuperar; o encerramento vem no evento da assinatura.
     * Assinatura já paga encerrada A PEDIDO (cancelar o mensal, troca de plano): a proposta Família
     * dá acesso até o fim do período pago, então o Members tira a carência de cada componente
     * dela. Encerramento por falta de pagamento mantém a carência (é para isso que ela existe).
     */
    async handleClosed(
      event:
        | Readonly<{ kind: 'payment'; paymentId: string }>
        | Readonly<{
            kind: 'subscription'
            subscriptionId: string
            cancellationOrigin?: string | null
          }>,
    ): Promise<'handled' | 'not_order'> {
      const charge =
        event.kind === 'payment'
          ? await deps.store.chargeForPayment(event.paymentId, null)
          : await deps.store.chargeForPayment(null, event.subscriptionId)
      if (!charge) return 'not_order'
      const closes = event.kind === 'payment' ? 'one_time' : 'subscription'
      if (charge.kind === closes) {
        await deps.store.closeCharge(charge, deps.clock())
        await settleCredit(charge.orderId)
        await releaseWorkshopHolds(charge.orderId)
      }
      // Sem assinatura da base, nenhuma criança extra renova com ela nem muda o valor.
      if (event.kind === 'subscription' && charge.kind === 'subscription')
        await deps.store.endRecurringRiders(charge, deps.clock())
      if (
        event.kind === 'subscription' &&
        charge.kind === 'subscription' &&
        charge.state === 'paid' &&
        subscriptionEndedByRequest(event.cancellationOrigin)
      )
        for (const componentId of charge.componentIds)
          await deps.members.endSubscription({
            operationId: stableUuid(event.subscriptionId, componentId, 'subscription-end'),
            orderId: charge.orderId,
            componentId,
          })
      return 'handled'
    },

    /**
     * Decisão 5 (24/12/2026): estorno TOTAL de um pagamento do pedido. O Members revoga só o que
     * cada entrega financiada por ele concedeu (a avulsa inteira; o ciclo, só o período dele) e
     * grava a marca, que segura também a entrega que ainda não aconteceu. `not_order`: o pagamento
     * não é de pedido (segue o fluxo antigo). Members fora do ar: lança (o webhook reentrega; cada
     * comando é idempotente pela operação). A recusa do Members vira conferência, sem lançar.
     */
    async handleRefund(event: Readonly<{ paymentId: string }>): Promise<
      | 'not_order'
      | Readonly<{
          review: string | null
          results: readonly Readonly<{
            orderId: string
            componentId: string
            generation: number
            status: string
            reason: string | null
          }>[]
        }>
    > {
      const targets = await deps.store.refundTargets(event.paymentId)
      if (!targets.orders.length) return 'not_order'
      const results: {
        orderId: string
        componentId: string
        generation: number
        status: string
        reason: string | null
      }[] = []
      for (const operation of targets.operations) {
        const order = targets.orders.find((item) => item.id === operation.orderId)
        const period = operation.period ?? {
          startsAt: operation.fundedAt.toISOString(),
          endsAt: null,
        }
        try {
          const receipt = await deps.members.refundPurchase({
            operationId: stableUuid(event.paymentId, operation.id, 'purchase-refund'),
            orderId: operation.orderId,
            componentId: operation.componentId,
            fulfillmentOperationId: operation.id,
            period,
            notifyAccountIds: order ? [order.accountId] : [],
          })
          // Entregue aqui e desconhecida no ledger de direitos do Members: é o ingresso da oficina
          // (a vaga é confirmada pelo serviço das oficinas, P1-16). O estorno não a libera.
          const outsideLedger =
            receipt.status === 'not_delivered' && operation.state === 'completed'
          results.push({
            orderId: operation.orderId,
            componentId: operation.componentId,
            generation: operation.generation,
            status: outsideLedger
              ? 'needs_review'
              : receipt.status === 'completed'
                ? receipt.effect
                : receipt.status,
            reason: outsideLedger
              ? 'Entrega fora dos direitos do Members (ingresso de oficina): conferir a vaga.'
              : receipt.status === 'needs_review'
                ? receipt.reason
                : null,
          })
        } catch (error) {
          if (!(error instanceof DeliveryRefusedError)) throw error
          results.push({
            orderId: operation.orderId,
            componentId: operation.componentId,
            generation: operation.generation,
            status: 'needs_review',
            reason: errorText(error),
          })
        }
      }
      deps.log('family_order.refund', {
        paymentId: event.paymentId,
        operations: results.length,
        review: results.filter((item) => item.status === 'needs_review').length,
      })
      const reviews = results.filter((item) => item.status === 'needs_review')
      return {
        review: reviews.length
          ? reviews.map((item) => item.reason ?? 'Conferir a revogação.').join(' | ')
          : null,
        results,
      }
    },

    /** Escolha posterior dos perfis: nenhuma cobrança; autoridade da família é da P1-02. */
    async selectProfiles(raw: z.input<typeof SelectOrderProfilesInputSchema>) {
      const input = SelectOrderProfilesInputSchema.parse(raw)
      const detail = await detailOrThrow(input.orderId)
      const { familyId } = detail.order
      if (!(await deps.family.canSelectProfiles(input.accountId, familyId, input.profileIds)))
        throw new FamilyOrderConflictError(
          'Só quem administra a família escolhe os perfis, e todos precisam ser dela.',
        )
      // Uma geração já entregue basta: renovação a caminho não impede a escolha.
      const delivered = detail.operations.some(
        (item) => item.componentId === input.componentId && item.state === 'completed',
      )
      if (!delivered) throw new FamilyOrderConflictError('Este componente ainda não foi entregue.')
      return deps.members.selectProfiles(
        {
          operationId: input.operationId,
          orderId: input.orderId,
          componentId: input.componentId,
          beneficiary: { kind: 'family', familyId },
          profileIds: input.profileIds,
        },
        input.accountId,
      )
    },

    /**
     * O instante do aceite já gravado para esta chave (`null` = pedido ainda não existe). A porta
     * da conta carimba o relógio do servidor no aceite; repetir a mesma chave precisa do MESMO
     * instante, senão o pedido repetido pareceria outro (o hash do pedido inclui o aceite).
     */
    async acceptedAt(
      accountId: string,
      idempotencyKey: string,
      account?: CurrentFamilyAccountAuthority,
    ): Promise<string | null> {
      const known = await deps.store.findByIdempotency(accountId, idempotencyKey, account)
      if (!known) return null
      const read = readOrderSnapshot(known)
      const acceptedAt = read.ok ? read.snapshot.components[0]?.sourceOffer.acceptedAt : undefined
      if (!acceptedAt)
        throw new FamilyOrderConflictError('Este pedido está com a equipe para conferência.')
      return acceptedAt
    },

    async status(
      accountId: string,
      reference: string | { idempotencyKey: string; quoteId: string },
      account?: CurrentFamilyAccountAuthority,
    ): Promise<FamilyOrderView> {
      account?.assertAccount(accountId)
      let orderId: string
      if (typeof reference === 'string') orderId = reference
      else {
        if (!account) throw new FamilyOrderNotFoundError('Pedido não encontrado.')
        const known = await deps.store.findByIdempotency(
          accountId,
          reference.idempotencyKey,
          account,
        )
        account.assertCurrent()
        if (!known || known.accountId !== accountId || known.quoteId !== reference.quoteId)
          throw new FamilyOrderNotFoundError('Pedido não encontrado.')
        orderId = known.id
      }
      const detail = account
        ? await deps.store.detailForAccount(accountId, orderId, account)
        : await detailOrThrow(orderId)
      if (!detail) throw new FamilyOrderNotFoundError('Pedido não encontrado.')
      if (detail.order.accountId !== accountId)
        throw new FamilyOrderNotFoundError('Pedido não encontrado.')
      return view(detail)
    },

    async attention(rawInput: unknown = {}): Promise<AttentionPage<FamilyOrderAttention>> {
      const pagination = AttentionInputSchema.parse(rawInput)
      const { ids, nextCursor } = await deps.store.attention(
        new Date(deps.clock().getTime() - PAID_WITHOUT_DELIVERY_ALERT_MS),
        pagination,
      )
      if (ids.length) deps.log('order.paid_without_delivery', { count: ids.length })
      const orders: FamilyOrderAttention[] = []
      for (const id of ids) {
        const detail = await detailOrThrow(id)
        orders.push({
          ...view(detail),
          credit: {
            state: detail.order.creditState,
            requiresReview: creditRequiresReview(detail.components),
          },
          unplannedCycles: unplannedPaidCycles(detail),
          operations: detail.operations
            .filter((item) => item.state !== 'completed')
            .map((item) => ({
              componentId: item.componentId,
              generation: item.generation,
              state: item.state,
              attempts: item.attempts,
              lastError: item.lastError,
            })),
        })
      }
      return { orders, nextCursor }
    },
  }
}
export type FamilyOrderService = ReturnType<typeof createFamilyOrderService>
export { OrderDependencyUnavailableError }
