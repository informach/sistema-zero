import { z } from 'zod'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import {
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  OrderDependencyUnavailableError,
  PartialRefundRefusedError,
  type PartialRefunds,
  type WorkshopGroupWithdrawals,
} from './ports'
import type { WorkshopWithdrawalLine, WorkshopWithdrawalState } from './workshop-withdrawal-types'

/**
 * Desistência da turma exclusiva no prazo (CDC, art. 49; decisão da direção de 06/12/2026): a conta
 * que comprou a turma inteira desiste em até 7 dias depois do pagamento, antes do primeiro encontro,
 * e recebe o valor inteiro. A regra do prazo é do Members (Core `liveGroupWithdrawalIssue`), que
 * libera a turma antes de qualquer devolução. Depois, uma devolução no Payments por pagamento
 * confirmado do componente, com a chave da operação e do pagamento (repetir consulta, nunca devolve
 * duas vezes). A devolução só termina com a confirmação do provedor; a fila retoma o resto.
 */

/** A compra da turma exclusiva da conta, lida do pedido gravado. */
export type WorkshopGroupPurchase = Readonly<{
  orderId: string
  componentId: string
  familyId: string
  groupBookingId: string
  funded: boolean
}>

export type WorkshopWithdrawalRecord = {
  operationId: string
  accountId: string
  familyId: string
  orderId: string
  componentId: string
  cohortId: string
  groupBookingId: string
  state: WorkshopWithdrawalState
  withdrawnAt: string | null
  lines: WorkshopWithdrawalLine[]
  note: string | null
  attempts: number
}

/** O que a família vê da desistência. */
export type WorkshopWithdrawalView = Readonly<{
  cohortId: string
  state: WorkshopWithdrawalState
  withdrawnAt: string | null
  totalCents: number
  refundedCents: number
  note: string | null
}>

export interface WorkshopWithdrawalStore {
  /** A compra paga da turma pela conta (a mais nova), ou `null`. */
  groupPurchase(accountId: string, cohortId: string): Promise<WorkshopGroupPurchase | null>
  /** Grava a operação; a mesma compra devolve a que já existe. */
  begin(
    input: Omit<WorkshopWithdrawalRecord, 'state' | 'withdrawnAt' | 'lines' | 'note' | 'attempts'>,
    now: Date,
  ): Promise<WorkshopWithdrawalRecord>
  /** Toma a operação por um prazo (`null` quando outra execução a tem ou ela já terminou). */
  claim(operationId: string, now: Date, leaseMs: number): Promise<WorkshopWithdrawalRecord | null>
  /** Grava o estado e solta a operação; `retryAt` marca a próxima tentativa da fila. */
  save(record: WorkshopWithdrawalRecord, now: Date, retryAt: Date | null): Promise<void>
  /** Apaga a operação recusada pelo Members (nada aconteceu: nem turma liberada, nem dinheiro). */
  discard(operationId: string): Promise<void>
  /** Os pagamentos confirmados que financiam o componente (sem crédito). */
  payments(
    orderId: string,
    componentId: string,
  ): Promise<readonly Readonly<{ paymentId: string | null; amountCents: number }>[]>
  /** As operações paradas no meio, vencidas para a próxima tentativa. */
  due(now: Date, limit: number): Promise<string[]>
}

const RequestSchema = z.strictObject({ cohortId: z.uuid() })
const LEASE_MS = 60_000
const RETRY_MS = 5 * 60_000
const REFUND_REASON = 'Desistência da turma exclusiva em até 7 dias (CDC, art. 49).'

export const WORKSHOP_WITHDRAWAL_MESSAGES = {
  notFound: 'Não encontramos a compra desta turma na sua conta.',
  notFunded: 'O pagamento desta turma ainda não foi confirmado.',
  busy: 'A desistência desta turma já está em andamento. Abra de novo em instantes.',
  unidentified: 'Um pagamento desta compra precisa da conferência da equipe antes da devolução.',
} as const

function viewOf(record: WorkshopWithdrawalRecord): WorkshopWithdrawalView {
  return {
    cohortId: record.cohortId,
    state: record.state,
    withdrawnAt: record.withdrawnAt,
    totalCents: record.lines.reduce((sum, line) => sum + line.amountCents, 0),
    refundedCents: record.lines
      .filter((line) => line.state === 'succeeded')
      .reduce((sum, line) => sum + line.amountCents, 0),
    note: record.note,
  }
}

export type WorkshopWithdrawals = ReturnType<typeof createWorkshopWithdrawals>

export function createWorkshopWithdrawals(
  deps: Readonly<{
    store: WorkshopWithdrawalStore
    members: WorkshopGroupWithdrawals
    refunds: PartialRefunds
    clock: () => Date
    enabled: boolean
  }>,
) {
  /** Um passo da operação tomada: liberar a turma e, depois, cada devolução. */
  async function step(record: WorkshopWithdrawalRecord): Promise<WorkshopWithdrawalRecord | null> {
    if (record.state === 'requested') {
      const result = await deps.members.withdraw(record.cohortId, {
        groupBookingId: record.groupBookingId,
        orderId: record.orderId,
        componentId: record.componentId,
      })
      // Recusa do Members: nada aconteceu (a turma segue da família, nenhum dinheiro saiu).
      if (result.kind === 'refused') {
        await deps.store.discard(record.operationId)
        throw new FamilyOrderConflictError(result.reason)
      }
      const paid = await deps.store.payments(record.orderId, record.componentId)
      record.withdrawnAt = result.withdrawnAt
      record.lines = paid.map((payment, index) => ({
        paymentId: payment.paymentId,
        amountCents: payment.amountCents,
        key: `workshop-withdrawal:${record.operationId}:${payment.paymentId ?? `sem-id-${index}`}`,
        refundId: null,
        state: 'waiting',
      }))
      record.state = 'refunding'
    }
    if (record.state !== 'refunding') return record
    for (const line of record.lines) {
      if (line.state === 'succeeded' || line.state === 'rejected') continue
      if (!line.paymentId) {
        record.state = 'review'
        record.note = WORKSHOP_WITHDRAWAL_MESSAGES.unidentified
        return record
      }
      try {
        const receipt = await deps.refunds.request({
          paymentId: line.paymentId,
          key: line.key,
          amountCents: line.amountCents,
          reason: REFUND_REASON,
        })
        line.refundId = receipt.refund.id
        line.state = receipt.refund.state
      } catch (error) {
        if (!(error instanceof PartialRefundRefusedError)) throw error
        line.state = 'rejected'
        record.note = error.message
      }
    }
    if (record.lines.some((line) => line.state === 'rejected')) record.state = 'review'
    else if (record.lines.every((line) => line.state === 'succeeded')) record.state = 'refunded'
    return record
  }

  /** Toma, avança e grava. Falha passageira deixa a operação para a fila (mesmas chaves). */
  async function drive(operationId: string): Promise<WorkshopWithdrawalRecord | null> {
    const now = deps.clock()
    const record = await deps.store.claim(operationId, now, LEASE_MS)
    if (!record) return null
    try {
      const next = await step(record)
      if (!next) return null
      const pending = next.state === 'requested' || next.state === 'refunding'
      next.attempts++
      await deps.store.save(
        next,
        deps.clock(),
        pending ? new Date(deps.clock().getTime() + RETRY_MS) : null,
      )
      return next
    } catch (error) {
      if (error instanceof FamilyOrderConflictError) throw error
      record.attempts++
      await deps.store.save(record, deps.clock(), new Date(deps.clock().getTime() + RETRY_MS))
      if (error instanceof OrderDependencyUnavailableError) return record
      throw error
    }
  }

  return {
    /** A conta desiste da turma exclusiva que comprou (ação `workshop-group-withdraw`). */
    async withdrawForAccount(
      accountId: string,
      raw: unknown,
      authority: CurrentFamilyAccountAuthority,
    ): Promise<WorkshopWithdrawalView> {
      authority.assertAccount(accountId)
      authority.assertFor('workshop-group-withdraw', raw)
      const { cohortId } = RequestSchema.parse(raw)
      if (!deps.enabled) throw new FamilyOrderConflictError(WORKSHOP_WITHDRAWAL_MESSAGES.notFound)
      const purchase = await deps.store.groupPurchase(accountId, cohortId.toLowerCase())
      if (!purchase) throw new FamilyOrderNotFoundError(WORKSHOP_WITHDRAWAL_MESSAGES.notFound)
      if (!purchase.funded)
        throw new FamilyOrderConflictError(WORKSHOP_WITHDRAWAL_MESSAGES.notFunded)
      const begun = await deps.store.begin(
        {
          operationId: crypto.randomUUID(),
          accountId,
          familyId: purchase.familyId,
          orderId: purchase.orderId,
          componentId: purchase.componentId,
          cohortId: cohortId.toLowerCase(),
          groupBookingId: purchase.groupBookingId,
        },
        deps.clock(),
      )
      authority.assertCurrent()
      if (begun.state !== 'requested' && begun.state !== 'refunding') return viewOf(begun)
      const driven = await drive(begun.operationId)
      if (!driven) throw new FamilyOrderConflictError(WORKSHOP_WITHDRAWAL_MESSAGES.busy)
      return viewOf(driven)
    },

    /** A fila: retoma as desistências paradas no meio (Members ou Payments fora, provedor pendente). */
    async cycle(limit = 20): Promise<number> {
      let moved = 0
      for (const operationId of await deps.store.due(deps.clock(), limit)) {
        try {
          if (await drive(operationId)) moved++
        } catch {
          // A recusa do Members já apagou a operação; o resto fica para a próxima volta.
        }
      }
      return moved
    },
  }
}
