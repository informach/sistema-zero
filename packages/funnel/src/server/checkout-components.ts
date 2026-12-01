import { createHash } from 'node:crypto'
import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import {
  type ComponentFulfillmentReceipt,
  componentPeriod,
  type FamilyOrderState,
  fundingGroups,
} from '@sistemazero/core/commerce/family-order'
import {
  type PurchasedOfferComponent,
  PurchasedOfferSnapshotV2Schema,
} from '@sistemazero/core/family-commerce'
import { z } from 'zod'
import { buildFamilyOrder, stableUuid } from './family-order/build-order'
import {
  type CatalogQuotes,
  type CreditsPort,
  type FamilyAuthority,
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  FamilyOrderValidationError,
  type LibraryDirectory,
  type MembersDelivery,
  OrderDependencyUnavailableError,
  type PaymentsPort,
  type WorkshopQuotes,
} from './family-order/ports'
import type { FamilyOrderStore, OperationRow, OrderDetail } from './family-order/store'

const uuid = z.uuid()
const card = z.strictObject({
  token: z.string().min(1).max(255),
  brand: z.string().min(1).max(40),
  last4: z.string().regex(/^\d{4}$/),
})
export const CreateFamilyOrderInputSchema = z.strictObject({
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
  creditCents: z.number().int().min(0).default(0),
  payer: z
    .strictObject({
      name: z.string().min(1).max(200),
      email: z.string().min(3).max(320),
      document: z.string().min(11).max(18),
      phone: z.string().min(8).max(20),
      birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      address: z.record(z.string(), z.string().max(200)),
    })
    .nullable()
    .default(null),
  oneTimeMethod: z
    .discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('pix') }),
      card.extend({ kind: z.literal('card') }),
    ])
    .nullable()
    .default(null),
  recurringCard: card.nullable().default(null),
})
export type CreateFamilyOrderInput = z.input<typeof CreateFamilyOrderInputSchema>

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
    deliveryState: string
    period: { startsAt: string; endsAt: string | null } | null
    dependency: string | null
  }>[]
  charges: readonly Readonly<{ kind: string; state: string; amountCents: number }>[]
}>

export type FamilyOrderDeps = Readonly<{
  store: FamilyOrderStore
  catalog: CatalogQuotes
  family: FamilyAuthority
  libraries: LibraryDirectory
  workshops: WorkshopQuotes
  payments: PaymentsPort
  credits: CreditsPort
  members: MembersDelivery
  clock: () => Date
  log: (msg: string, meta?: Record<string, unknown>) => void
}>

const LEASE_MS = 60_000
/** Pago sem entrega há mais que isto aparece para a operação (proposta: alerta em 5 min). */
export const PAID_WITHOUT_DELIVERY_ALERT_MS = 5 * 60_000

function retryDelay(attempts: number) {
  return Math.min(30_000 * 2 ** Math.max(0, attempts - 1), 30 * 60_000)
}

function view(detail: OrderDetail): FamilyOrderView {
  const snapshot = PurchasedOfferSnapshotV2Schema.safeParse(detail.order.snapshot)
  const descriptions = new Map(
    snapshot.success
      ? snapshot.data.components.map((component) => [component.id, component.description])
      : [],
  )
  return {
    orderId: detail.order.id,
    state: detail.order.state,
    reviewReason: detail.order.reviewReason,
    saleTotalCents: detail.order.saleTotalCents,
    appliedCreditCents: detail.order.appliedCreditCents,
    newMoneyCents: detail.order.newMoneyCents,
    components: detail.components.map((component) => {
      const last = detail.operations.filter((op) => op.componentId === component.componentId).at(-1)
      return {
        componentId: component.componentId,
        description: descriptions.get(component.componentId) ?? '',
        fundingKind: component.fundingKind,
        fundingState: component.fundingState,
        deliveryState: component.deliveryState,
        period: last?.period ?? null,
        dependency:
          last?.receipt?.status === 'awaiting_dependency' ? last.receipt.dependency : null,
      }
    }),
    charges: detail.charges.map((charge) => ({
      kind: charge.kind,
      state: charge.state,
      amountCents: charge.amountCents,
    })),
  }
}

/**
 * Checkout misto da família (P1-05): plano mensal, biblioteca anual e oficina no mesmo pedido, cada
 * um com termos, vigência e financiamento próprios. Webhook repetido ou fora de ordem cai na mesma
 * operação; pago sem entrega fica visível e o ciclo retoma; 100% crédito entrega sem cobrança.
 */
export function createFamilyOrderService(deps: FamilyOrderDeps) {
  async function detailOrThrow(orderId: string) {
    const detail = await deps.store.detail(orderId)
    if (!detail) throw new FamilyOrderNotFoundError('Pedido não encontrado.')
    return detail
  }

  async function startOperations(orderId: string, access: SubscriptionCycleAccess | null) {
    const now = deps.clock()
    const funded = await deps.store.fundComplete(orderId, now)
    const detail = await detailOrThrow(orderId)
    const snapshot = PurchasedOfferSnapshotV2Schema.safeParse(detail.order.snapshot)
    if (!snapshot.success) {
      await deps.store.markReview(orderId, 'Snapshot V2 inválido; não relê o catálogo.', now)
      return
    }
    const byId = new Map(snapshot.data.components.map((component) => [component.id, component]))
    for (const item of funded) {
      const component = byId.get(item.componentId)
      if (!component) continue
      const verified = access?.kind === 'VERIFIED_PERIOD' ? access.period : null
      await deps.store.ensureOperation(
        {
          id: stableUuid(orderId, 'fulfillment', item.componentId, '1'),
          orderId,
          componentId: item.componentId,
          generation: 1,
          fundedAt: item.fundedAt,
          period: componentPeriod(component, item.fundedAt.toISOString(), verified),
        },
        now,
      )
    }
  }

  async function deliver(operation: OperationRow) {
    const now = deps.clock()
    const detail = await detailOrThrow(operation.orderId)
    const parsed = PurchasedOfferSnapshotV2Schema.safeParse(detail.order.snapshot)
    const fail = (reason: string): ComponentFulfillmentReceipt => ({
      status: 'needs_review',
      operationId: operation.id,
      reason,
    })
    if (!parsed.success) {
      await deps.store.finishOperation(
        operation,
        { receipt: fail('Snapshot V2 inválido; entrega parada sem reler o catálogo.') },
        now,
      )
      return
    }
    const snapshot = parsed.data
    const component = snapshot.components.find((item) => item.id === operation.componentId)
    if (!component) {
      await deps.store.finishOperation(
        operation,
        { receipt: fail('Componente ausente do snapshot.') },
        now,
      )
      return
    }
    const recurring = component.duration.kind === 'billing_cycle'
    if (recurring && !operation.period) {
      await deps.store.finishOperation(
        operation,
        { receipt: fail('Período da assinatura não verificado pelo Payments.') },
        now,
      )
      return
    }
    const delivery = component.delivery
    const parent: PurchasedOfferComponent | null =
      delivery.kind === 'family_profile_extension' && delivery.parent.kind === 'purchase_component'
        ? (snapshot.components.find(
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
        snapshotSha256: detail.order.snapshotSha256,
        component,
        parentComponent: parent,
        beneficiary: { kind: 'family', familyId: detail.order.familyId },
        fundedAt: operation.fundedAt.toISOString(),
        period: operation.period ?? { startsAt: operation.fundedAt.toISOString(), endsAt: null },
      })
      await deps.store.finishOperation(operation, { receipt }, now)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      deps.log('family_order.fulfillment_retry', {
        orderId: operation.orderId,
        componentId: operation.componentId,
        generation: operation.generation,
        attempts: operation.attempts + 1,
      })
      await deps.store.finishOperation(
        operation,
        { retryAt: new Date(now.getTime() + retryDelay(operation.attempts + 1)), error: message },
        now,
      )
    }
  }

  async function runCycle(limit = 50): Promise<number> {
    const operations = await deps.store.claimOperations(deps.clock(), limit, LEASE_MS)
    for (const operation of operations) await deliver(operation)
    return operations.length
  }

  async function deliverOrder(orderId: string) {
    const detail = await detailOrThrow(orderId)
    for (const operation of detail.operations)
      if (operation.state === 'pending' && !operation.leaseUntil) await deliver(operation)
  }

  async function applyCreditIfDue(detail: OrderDetail) {
    const order = detail.order
    if (order.creditState !== 'reserved' || !order.creditApplicationId) return
    const unpaidOneTime = detail.charges.some(
      (charge) => charge.kind === 'one_time' && charge.state !== 'paid',
    )
    if (unpaidOneTime) return
    const receipt = await deps.credits.apply(order.creditApplicationId)
    if (receipt.application.state !== 'applied')
      throw new FamilyOrderConflictError('A reserva de crédito não pôde ser aplicada.')
    await deps.store.setCredit(
      order.id,
      'applied',
      new Date(receipt.application.updatedAt),
      deps.clock(),
    )
  }

  return {
    runCycle,

    async create(rawInput: CreateFamilyOrderInput): Promise<FamilyOrderView> {
      const input = CreateFamilyOrderInputSchema.parse(rawInput)
      const requestHash = createHash('sha256').update(JSON.stringify(input)).digest('hex')
      const known = await deps.store.findByIdempotency(input.accountId, input.idempotencyKey)
      if (known) {
        if (known.requestHash !== requestHash)
          throw new FamilyOrderConflictError('Esta chave já foi usada com outro pedido.')
        return view(await detailOrThrow(known.id))
      }
      const { familyId } = await deps.family.buyerFamily(input.accountId)
      const orderId = stableUuid(input.accountId, input.idempotencyKey)
      const coverage = await deps.family.coverage(familyId)
      const quote = await deps.catalog.claim(input.quoteId, {
        checkoutContextId: input.checkoutContextId,
        orderId,
        coverage,
      })
      const libraryIds: Record<string, string | null> = {}
      for (const component of quote.components) {
        const library = component.benefits.library
        if (!library) continue
        const libraryId = await deps.libraries.publishedLibraryId(library)
        // Sem id publicado não há o que entregar: recusa com a dependência, sem inventar recurso.
        if (!libraryId)
          throw new OrderDependencyUnavailableError(
            'P1-10',
            `A biblioteca "${component.description}" ainda não foi publicada (P1-10).`,
          )
        libraryIds[library] = libraryId
      }
      const workshops = []
      for (const workshopRef of input.workshopRefs)
        workshops.push(await deps.workshops.priced({ accountId: input.accountId, workshopRef }))
      const now = deps.clock()
      const built = buildFamilyOrder({
        orderId,
        accountId: input.accountId,
        quote,
        acceptances: input.acceptances,
        libraryIds,
        workshops,
        creditCents: input.creditCents,
        acceptedAt: input.acceptances.reduce(
          (latest, item) => (item.acceptedAt > latest ? item.acceptedAt : latest),
          input.acceptances[0]?.acceptedAt ?? now.toISOString(),
        ),
      })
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
        ...groups.recurring.map((group) => ({
          id: stableUuid(orderId, 'charge', 'subscription', group.agreementRef),
          orderId,
          kind: 'subscription' as const,
          agreementRef: group.agreementRef,
          componentIds: [...group.componentIds],
          amountCents: group.amountCents,
          idempotencyKey: `family-order:${orderId}:subscription:${group.agreementRef}`,
        })),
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
                idempotencyKey: `family-order:${orderId}:one-time`,
              },
            ]
          : []),
      ]
      let creditApplicationId: string | null = null
      if (snapshot.appliedCreditCents > 0) {
        const reserved = await deps.credits.reserve({
          operationId: stableUuid(orderId, 'credit'),
          accountId: input.accountId,
          orderId,
          amountCents: snapshot.appliedCreditCents,
        })
        creditApplicationId = reserved.application.id
      }
      const chargeFor = (componentId: string) =>
        charges.find((charge) => charge.componentIds.includes(componentId))
      const fundings = snapshot.components.flatMap((component) => {
        const line = lines.get(component.id)
        const rows = []
        if (line && line.creditAppliedCents > 0 && creditApplicationId)
          rows.push({
            id: stableUuid(orderId, 'funding', component.id, 'credit'),
            orderId,
            componentId: component.id,
            sourceKind: 'credit' as const,
            chargeId: null,
            creditApplicationId,
            amountCents: line.creditAppliedCents,
          })
        const charge = chargeFor(component.id)
        if (line && line.newMoneyCents > 0 && charge)
          rows.push({
            id: stableUuid(orderId, 'funding', component.id, charge.id),
            orderId,
            componentId: component.id,
            sourceKind: 'payment' as const,
            chargeId: charge.id,
            creditApplicationId: null,
            amountCents: line.newMoneyCents,
          })
        return rows
      })
      const order = await deps.store.create(
        {
          order: {
            id: orderId,
            accountId: input.accountId,
            familyId,
            idempotencyKey: input.idempotencyKey,
            requestHash,
            snapshot,
            snapshotSha256: built.sha256,
            quoteId: input.quoteId,
            creditApplicationId,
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
      )
      // 100% crédito nos avulsos: aplica já, sem cobrança externa nem payment.paid fictício.
      if (charges.length === 0 || !charges.some((charge) => charge.kind === 'one_time')) {
        await applyCreditIfDue(await detailOrThrow(order.id))
        await startOperations(order.id, null)
        await deliverOrder(order.id)
      }
      for (const charge of charges) {
        if (!input.payer) break
        const result =
          charge.kind === 'subscription' && input.recurringCard
            ? await deps.payments.createSubscription({
                idempotencyKey: charge.idempotencyKey,
                amountCents: charge.amountCents,
                intervalMonths: 1,
                description: 'Sistema Zero — plano da família',
                payer: input.payer,
                card: input.recurringCard,
                metadata: { familyOrderId: orderId, chargeId: charge.id },
              })
            : input.oneTimeMethod
              ? await deps.payments.createOneTime({
                  idempotencyKey: charge.idempotencyKey,
                  amountCents: charge.amountCents,
                  description: 'Sistema Zero — compra da família',
                  payer: input.payer,
                  method: input.oneTimeMethod,
                  metadata: { familyOrderId: orderId, chargeId: charge.id },
                })
              : ({ state: 'unknown' } as const)
        if (result.state === 'recorded')
          await deps.store.recordCharge(
            charge.id,
            { paymentId: result.paymentId, subscriptionId: result.subscriptionId },
            deps.clock(),
          )
        else if (result.state === 'rejected')
          await deps.store.recordCharge(charge.id, 'failed', deps.clock())
      }
      return view(await detailOrThrow(order.id))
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
      const now = deps.clock()
      const firstFunding =
        charge.kind === 'one_time' ||
        charge.state !== 'paid' ||
        charge.paymentId === event.paymentId
      if (firstFunding) {
        await deps.store.confirmCharge(charge.id, event.paymentId, event.paidAt, now)
        await applyCreditIfDue(await detailOrThrow(charge.orderId))
        await startOperations(charge.orderId, event.access)
      } else {
        // Renovação verificada: geração seguinte só dos componentes recorrentes deste acordo.
        const detail = await detailOrThrow(charge.orderId)
        const snapshot = PurchasedOfferSnapshotV2Schema.parse(detail.order.snapshot)
        const verified = event.access?.kind === 'VERIFIED_PERIOD' ? event.access.period : null
        for (const componentId of charge.componentIds) {
          const component = snapshot.components.find((item) => item.id === componentId)
          if (!component) continue
          const operations = await deps.store.operationsOf(charge.orderId, componentId)
          if (verified && operations.some((op) => op.period?.startsAt === verified.startsAt))
            continue
          const generation = (operations.at(-1)?.generation ?? 0) + 1
          await deps.store.ensureOperation(
            {
              id: stableUuid(charge.orderId, 'fulfillment', componentId, String(generation)),
              orderId: charge.orderId,
              componentId,
              generation,
              fundedAt: event.paidAt,
              period: verified ? { startsAt: verified.startsAt, endsAt: verified.endsAt } : null,
            },
            now,
          )
        }
      }
      await deliverOrder(charge.orderId)
      return 'handled'
    },

    /** Escolha posterior dos perfis: nenhuma cobrança; autoridade da família é da P1-02. */
    async selectProfiles(raw: z.input<typeof SelectOrderProfilesInputSchema>) {
      const input = SelectOrderProfilesInputSchema.parse(raw)
      const detail = await detailOrThrow(input.orderId)
      if (detail.order.accountId !== input.accountId)
        throw new FamilyOrderNotFoundError('Pedido não encontrado.')
      if (!(await deps.family.canSelectProfiles(input.accountId, detail.order.familyId)))
        throw new FamilyOrderConflictError('Só quem administra a família escolhe os perfis.')
      const component = detail.components.find((item) => item.componentId === input.componentId)
      if (component?.deliveryState !== 'completed')
        throw new FamilyOrderConflictError('Este componente ainda não foi entregue.')
      return deps.members.selectProfiles({
        operationId: input.operationId,
        orderId: input.orderId,
        componentId: input.componentId,
        beneficiary: { kind: 'family', familyId: detail.order.familyId },
        profileIds: input.profileIds,
      })
    },

    async status(accountId: string, orderId: string): Promise<FamilyOrderView> {
      const detail = await detailOrThrow(orderId)
      if (detail.order.accountId !== accountId)
        throw new FamilyOrderNotFoundError('Pedido não encontrado.')
      return view(detail)
    },

    async attention(): Promise<FamilyOrderView[]> {
      const rows = await deps.store.attention(
        new Date(deps.clock().getTime() - PAID_WITHOUT_DELIVERY_ALERT_MS),
      )
      if (rows.length) deps.log('order.paid_without_delivery', { count: rows.length })
      const views: FamilyOrderView[] = []
      for (const row of rows) views.push(view(await detailOrThrow(row.id)))
      return views
    },
  }
}
export type FamilyOrderService = ReturnType<typeof createFamilyOrderService>
export { OrderDependencyUnavailableError }
