import {
  FamilyAccountRiderLeaveRequestSchema,
  type FamilyAccountRidersView,
  FamilyRecurringRiderLeaveRequestSchema,
  FamilyRecurringRidersRequestSchema,
  type FamilyRecurringRiderView,
  FamilyRiderReviewEndRequestSchema,
  type FamilyRiderReviewList,
  type FamilyRiderReviewOutcome,
  type FamilyRiderReviewPageRequest,
  FamilyRiderReviewPageRequestSchema,
  FamilyRiderReviewRetryRequestSchema,
  type RecurringAmountLookupView,
  type RecurringAmountReceipt,
} from '@sistemazero/core/commerce/family-order'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import type { CurrentFamilyOperationsAuthority } from './family-operations-authority'
import {
  type FamilyAuthority,
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  OrderDependencyUnavailableError,
  type RecurringAmountResult,
  type RecurringAmounts,
} from './ports'
import { CurrentRiderFamilyAuthority } from './recurring-rider-authority'
import {
  type RiderReviewReceiptSource,
  readRiderReviewReceipt,
} from './rider-review-receipt.gateway'

/**
 * Criança extra numa base MENSAL acompanhando a mensalidade (proposta Família: "No mensal, o
 * próximo período cobra R$ 297 e os extras ativos pelo preço previamente aceito"; "Remover um
 * extra interrompe a renovação daquele componente e mantém o período pago"). A extra coterminal é
 * cobrada uma vez pelos dias até o fim do mês; depois de entregue, esta fila pede ao Payments o
 * valor novo das próximas cobranças da assinatura da base (base + extras que continuam). A extra
 * só renova nos ciclos da base pagos com ela na mensalidade (entre a entrada e a saída
 * confirmadas pelo Payments); o plano de entrega (`planRider`) faz essa conta.
 *
 * Uma mudança por assinatura de cada vez: o valor é absoluto e soma as outras extras. A chave da
 * mudança é gravada antes da chamada e reaproveitada até o desfecho; nenhuma chamada HTTP acontece
 * dentro de transação ou trava.
 */
export const FAMILY_PLAN_ITEM_NAME = 'Sistema Zero — plano da família'

/** Nome do item na Efí (aparece na fatura do cartão): a base e quantas extras vão junto. */
export function recurringItemName(extras: number): string {
  if (extras <= 0) return FAMILY_PLAN_ITEM_NAME
  return `${FAMILY_PLAN_ITEM_NAME} + ${extras} ${extras === 1 ? 'criança extra' : 'crianças extras'}`
}

export function recurringRiderKey(
  orderId: string,
  componentId: string,
  direction: 'join' | 'leave',
  seq: number,
): string {
  return `rider:${orderId}:${componentId}:${direction}:${seq}`
}

/** Espera entre consultas da mesma mudança: 1 min dobrando até 30 min. */
export function riderRetryDelay(attempts: number): number {
  return Math.min(60_000 * 2 ** Math.max(0, attempts - 1), 30 * 60_000)
}
/** A Efí manteve o valor e a próxima cobrança chegou perto: pedir de novo depois dela. */
export const RIDER_ABANDONED_RETRY_MS = 6 * 60 * 60_000
/** O Payments recusou mudar agora (cobrança perto ou em aberto, outra operação na assinatura). */
export const RIDER_UNAVAILABLE_RETRY_MS = 60 * 60_000
/** Outra extra da mesma assinatura ainda está mudando o valor. */
export const RIDER_BUSY_RETRY_MS = 5 * 60_000

export type PendingRiderChange = Readonly<{
  key: string
  direction: 'join' | 'leave'
  amountCents: number
  previousCents: number
  itemName: string
}>

/** A mudança a pedir agora (já gravada) e a assinatura da base no Payments. */
export type PreparedRiderChange = Readonly<{
  orderId: string
  componentId: string
  subscriptionId: string
  change: PendingRiderChange
}>

export type RiderRef = Readonly<{ orderId: string; componentId: string }>

export type RiderOutcome =
  | Readonly<{ kind: 'confirmed'; resolvedAt: Date }>
  | Readonly<{ kind: 'retry'; error: string }>
  | Readonly<{ kind: 'abandoned' }>
  | Readonly<{ kind: 'unavailable' }>
  | Readonly<{ kind: 'review'; note: string }>

export interface RecurringRiderStore {
  /** Reivindica extras com mudança a fazer (várias réplicas: `SKIP LOCKED` + lease). */
  claim(
    input: Readonly<{ now: Date; limit: number; leaseMs: number }>,
  ): Promise<readonly Readonly<{ orderId: string; componentId: string }>[]>
  /**
   * Sob a trava da família: a mudança já gravada, ou a próxima (gravada aqui, antes da chamada).
   * `null` quando não há o que pedir agora (renovação perdida, outra extra mudando, assinatura
   * encerrada): o próprio store já gravou o desfecho e o próximo horário.
   */
  prepare(orderId: string, componentId: string, now: Date): Promise<PreparedRiderChange | null>
  /** Grava o desfecho; mudança que já não é a gravada (chave antiga) é ignorada. */
  resolve(
    orderId: string,
    componentId: string,
    key: string,
    outcome: RiderOutcome,
    now: Date,
  ): Promise<void>
  list(
    familyId: string,
    authority: CurrentRiderFamilyAuthority,
  ): Promise<readonly FamilyRecurringRiderView[]>
  /** Equipe: as extras em conferência, as mais antigas primeiro (até 100). */
  reviews(
    page: FamilyRiderReviewPageRequest,
    authority: CurrentFamilyOperationsAuthority,
  ): Promise<FamilyRiderReviewList>
  /**
   * Equipe, sob a trava da família: devolve a extra em conferência ao relógio com a MESMA mudança
   * (mesma chave e mesmo valor) já gravada como pendente. `null` = extra inexistente. Recusa
   * (conflito) a extra que já não está em conferência, a chave que não é a da tela, a base sem
   * assinatura e outra extra da assinatura com mudança no meio.
   */
  reopenReview(
    ref: RiderRef,
    key: string,
    now: Date,
    authority: CurrentFamilyOperationsAuthority,
  ): Promise<PreparedRiderChange | null>
  /**
   * Equipe, sob a trava da família: encerra a extra em conferência que nunca entrou na
   * mensalidade (`join`). `null` = extra inexistente.
   */
  endReview(
    ref: RiderRef,
    input: Readonly<{ key: string; note: string }>,
    now: Date,
    authority: CurrentFamilyOperationsAuthority,
    expected: PreparedRiderChange,
    lookup: RecurringAmountLookupView,
  ): Promise<FamilyRiderReviewOutcome | null>
  reviewIntent(
    input: Readonly<{ orderId: string; componentId: string; key: string; note: string }>,
    authority: CurrentFamilyOperationsAuthority,
  ): Promise<(PreparedRiderChange & { acceptedOutcome?: FamilyRiderReviewOutcome }) | null>
  /** Como a extra está agora (para a resposta da ação da equipe). */
  outcome(
    ref: RiderRef,
    authority: CurrentFamilyOperationsAuthority,
    command: unknown,
  ): Promise<FamilyRiderReviewOutcome | null>
  /** `null` quando a extra não é desta família. */
  requestLeave(
    input: Readonly<{ familyId: string; orderId: string; componentId: string; now: Date }>,
    authority: CurrentRiderFamilyAuthority,
  ): Promise<FamilyRecurringRiderView | null>
}

/** O desfecho da chamada ao Payments, conferido contra o que foi pedido. */
export function riderOutcome(
  change: PendingRiderChange,
  subscriptionId: string,
  result: RecurringAmountResult,
): RiderOutcome {
  if (result.kind === 'conflict')
    return { kind: 'review', note: `O Payments recusou a mudança ${change.key}: ${result.message}` }
  if (result.kind === 'not_found')
    return {
      kind: 'review',
      note: `A assinatura da base não foi achada no Payments (mudança ${change.key}).`,
    }
  if (result.kind === 'unavailable') return { kind: 'unavailable' }
  const receipt: RecurringAmountReceipt = result.receipt
  if (
    receipt.key !== change.key ||
    receipt.subscriptionId !== subscriptionId ||
    receipt.amountCents !== change.amountCents
  )
    return { kind: 'review', note: `Recibo divergente da mudança ${change.key}.` }
  if (receipt.state === 'requested')
    return { kind: 'retry', error: 'A Efí ainda não mostra o valor novo.' }
  if (receipt.state === 'abandoned') return { kind: 'abandoned' }
  if (receipt.state === 'review')
    return {
      kind: 'review',
      note: `O Payments pôs a mudança ${change.key} em revisão (cobrança no meio ou valor desconhecido na Efí).`,
    }
  if (receipt.previousCents !== change.previousCents || !receipt.resolvedAt)
    return {
      kind: 'review',
      note: `A mensalidade anterior no Payments (${receipt.previousCents}) difere da esperada (${change.previousCents}) na mudança ${change.key}.`,
    }
  return { kind: 'confirmed', resolvedAt: new Date(receipt.resolvedAt) }
}

const CLAIM_LIMIT = 20
const LEASE_MS = 2 * 60_000

export function createRecurringRiders(
  deps: Readonly<{
    store: RecurringRiderStore
    payments: RecurringAmounts
    reviewReceipts: RiderReviewReceiptSource
    family: Pick<FamilyAuthority, 'buyerFamily'>
    clock: () => Date
    log: (message: string, meta?: Record<string, unknown>) => void
  }>,
) {
  const { store, payments, clock, log } = deps

  async function process(orderId: string, componentId: string): Promise<void> {
    const prepared = await store.prepare(orderId, componentId, clock())
    if (!prepared) return
    const { change, subscriptionId } = prepared
    let outcome: RiderOutcome
    try {
      outcome = riderOutcome(
        change,
        subscriptionId,
        await payments.change(subscriptionId, {
          key: change.key,
          amountCents: change.amountCents,
          itemName: change.itemName,
        }),
      )
    } catch (error) {
      outcome = {
        kind: 'retry',
        error: error instanceof Error ? error.message.slice(0, 300) : 'erro',
      }
    }
    await store.resolve(orderId, componentId, change.key, outcome, clock())
    if (outcome.kind === 'review')
      log('family_order.recurring_rider_review_failed', { orderId, componentId, key: change.key })
    else if (outcome.kind === 'confirmed')
      log('family_order.recurring_rider_changed', {
        orderId,
        componentId,
        direction: change.direction,
      })
  }

  const authorize = (
    accountId: string,
    familyId?: string,
    account?: CurrentFamilyAccountAuthority,
  ) => CurrentRiderFamilyAuthority.capture(deps.family, accountId, clock, familyId, account)

  async function leaveIn(
    authority: CurrentRiderFamilyAuthority,
    ref: Readonly<{ orderId: string; componentId: string }>,
  ): Promise<FamilyRecurringRiderView> {
    const view = await store.requestLeave(
      { familyId: authority.familyId, ...ref, now: clock() },
      authority,
    )
    authority.assertFor(authority.familyId)
    if (!view) throw new FamilyOrderNotFoundError('Criança extra não encontrada.')
    log('family_order.recurring_rider_leave_requested', { ...ref, state: view.state })
    return view
  }

  return {
    /** Fila do relógio do pedido familiar. Uma extra com problema não segura as outras. */
    async cycle(): Promise<number> {
      const claimed = await store.claim({ now: clock(), limit: CLAIM_LIMIT, leaseMs: LEASE_MS })
      for (const rider of claimed)
        try {
          await process(rider.orderId, rider.componentId)
        } catch (error) {
          log('family_order.recurring_rider_cycle_failed', {
            orderId: rider.orderId,
            componentId: rider.componentId,
            dependency: error instanceof OrderDependencyUnavailableError ? error.dependency : null,
          })
        }
      return claimed.length
    },

    async list(raw: unknown): Promise<{ riders: readonly FamilyRecurringRiderView[] }> {
      const input = FamilyRecurringRidersRequestSchema.parse(raw)
      const authority = await authorize(input.accountId, input.familyId)
      const riders = await store.list(input.familyId, authority)
      authority.assertFor(input.familyId)
      return { riders }
    },

    /** Retirar a extra da mensalidade: não renova mais; o período pago continua. */
    async leave(raw: unknown): Promise<FamilyRecurringRiderView> {
      const input = FamilyRecurringRiderLeaveRequestSchema.parse(raw)
      const authority = await authorize(input.accountId, input.familyId)
      return leaveIn(authority, { orderId: input.orderId, componentId: input.componentId })
    },

    /**
     * Porta da conta: a conta vem da borda, a família do Auth; nunca do corpo. Conta que não cuida
     * da cobrança de uma família ativa (o segundo adulto, a conta sem família) vê a lista vazia.
     */
    async listForAccount(
      accountId: string,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyAccountRidersView> {
      account.assertAccount(accountId)
      account.assertFor('recurring-riders')
      let authority: CurrentRiderFamilyAuthority
      try {
        authority = await authorize(accountId, undefined, account)
      } catch (error) {
        account.assertCurrent()
        if (error instanceof FamilyOrderConflictError) return { managesBilling: false, riders: [] }
        throw error
      }
      const riders = await store.list(authority.familyId, authority)
      authority.assertFor(authority.familyId)
      return { managesBilling: true, riders: [...riders] }
    },

    async leaveForAccount(
      accountId: string,
      raw: unknown,
      account: CurrentFamilyAccountAuthority,
    ): Promise<FamilyRecurringRiderView> {
      account.assertAccount(accountId)
      account.assertFor('recurring-rider-leave', raw)
      const ref = FamilyAccountRiderLeaveRequestSchema.parse(raw)
      return leaveIn(await authorize(accountId, undefined, account), ref)
    },

    /** Equipe: as extras em conferência (a mensalidade não se confirmou sozinha). */
    async reviews(
      raw: unknown,
      authority: CurrentFamilyOperationsAuthority,
    ): Promise<FamilyRiderReviewList> {
      const page = FamilyRiderReviewPageRequestSchema.parse(raw)
      authority.assertFor('rider-reviews', page)
      const result = await store.reviews(page, authority)
      authority.assertCurrent()
      return result
    },

    /**
     * Equipe: conferir de novo a MESMA mudança, agora. O Payments devolve o desfecho que já tem
     * para a chave (inclusive o fechado pela equipe na fila da mensalidade em revisão) e a extra
     * segue o fluxo normal; nada de valor novo. Responde como a extra ficou.
     */
    async retryReview(
      raw: unknown,
      authority: CurrentFamilyOperationsAuthority,
    ): Promise<FamilyRiderReviewOutcome> {
      const input = FamilyRiderReviewRetryRequestSchema.parse(raw)
      authority.assertFor('rider-review-retry', input)
      const ref = { orderId: input.orderId, componentId: input.componentId }
      const prepared = await store.reopenReview(ref, input.key, clock(), authority)
      if (!prepared) throw new FamilyOrderNotFoundError('Criança extra não encontrada.')
      log('family_order.recurring_rider_review_reopened', {
        ...ref,
        key: input.key,
        actorId: authority.actorId,
      })
      // O comando aceito fica durável para o worker existente; a request não aguarda rede financeira.
      const outcome = await store.outcome(ref, authority, input)
      if (!outcome) throw new FamilyOrderNotFoundError('Criança extra não encontrada.')
      return outcome
    },

    /**
     * Equipe: encerrar a extra em conferência que nunca entrou na mensalidade (não renova; o
     * período pago continua). A que já está na mensalidade sai pela conferência.
     */
    async endReview(
      raw: unknown,
      authority: CurrentFamilyOperationsAuthority,
    ): Promise<FamilyRiderReviewOutcome> {
      const input = FamilyRiderReviewEndRequestSchema.parse(raw)
      authority.assertFor('rider-review-end', input)
      const ref = { orderId: input.orderId, componentId: input.componentId }
      const expected = await store.reviewIntent(input, authority)
      if (!expected) throw new FamilyOrderNotFoundError('Criança extra não encontrada.')
      if (expected.acceptedOutcome) {
        authority.assertCurrent()
        return expected.acceptedOutcome
      }
      const lookup = await readRiderReviewReceipt(
        deps.reviewReceipts,
        expected.subscriptionId,
        {
          key: expected.change.key,
          amountCents: expected.change.amountCents,
          itemName: expected.change.itemName,
        },
        authority,
      )
      authority.assertCurrent()
      const outcome = await store.endReview(
        ref,
        { key: input.key, note: input.note },
        clock(),
        authority,
        expected,
        lookup,
      )
      if (!outcome) throw new FamilyOrderNotFoundError('Criança extra não encontrada.')
      log('family_order.recurring_rider_review_ended', {
        ...ref,
        key: input.key,
        actorId: authority.actorId,
      })
      return outcome
    },
  }
}

export type RecurringRiders = ReturnType<typeof createRecurringRiders>
