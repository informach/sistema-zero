import type { LiveCanceledPurchase } from '@sistemazero/core/live'
import { PartialRefundRefusedError, type PartialRefunds } from './ports'
import type { WorkshopCancellationState, WorkshopWithdrawalLine } from './workshop-withdrawal-types'

/**
 * Devolução das compras da turma cancelada por não formar (proposta técnica 08, seção 11): a turma
 * vendida com mínimo que chega ao prazo de decisão sem as crianças pagas é cancelada pelo Members,
 * e cada compra paga dela (vaga avulsa ou turma exclusiva) volta inteira ao pagador. Uma operação
 * por componente: os pagamentos confirmados dele, cada um com a chave da turma, do componente e do
 * pagamento (repetir consulta, nunca devolve duas vezes). Só termina com a confirmação do provedor;
 * recusa do Payments ou pagamento sem id vai para a equipe. Crédito aplicado não volta como dinheiro
 * (como na desistência), e a transferência para outra turma, só com escolha expressa, fica com a
 * equipe.
 */

export type WorkshopCancellationRecord = {
  operationId: string
  orderId: string
  componentId: string
  cohortId: string
  canceledAt: string
  state: WorkshopCancellationState
  lines: WorkshopWithdrawalLine[]
  note: string | null
  attempts: number
}

export interface WorkshopCancellationStore {
  /** Grava a operação da compra; a mesma compra devolve a que já existe. */
  begin(
    input: Omit<WorkshopCancellationRecord, 'state' | 'note' | 'attempts'>,
    now: Date,
  ): Promise<WorkshopCancellationRecord>
  /** Toma a operação por um prazo (`null` quando outra execução a tem ou ela já terminou). */
  claim(operationId: string, now: Date, leaseMs: number): Promise<WorkshopCancellationRecord | null>
  /** Grava o estado e solta a operação; `retryAt` marca a próxima tentativa da fila. */
  save(record: WorkshopCancellationRecord, now: Date, retryAt: Date | null): Promise<void>
  /** Os pagamentos confirmados que financiam o componente (sem crédito). */
  payments(
    orderId: string,
    componentId: string,
  ): Promise<readonly Readonly<{ paymentId: string | null; amountCents: number }>[]>
  /** As operações paradas no meio, vencidas para a próxima tentativa. */
  due(now: Date, limit: number): Promise<string[]>
}

/** A lista do Members: as compras pagas das turmas canceladas nos últimos dias. */
export interface WorkshopCancellationSource {
  canceledPurchases(): Promise<readonly LiveCanceledPurchase[]>
}

const LEASE_MS = 60_000
const RETRY_MS = 5 * 60_000
const REFUND_REASON = 'Turma da oficina cancelada por não juntar o mínimo de crianças.'
export const WORKSHOP_CANCELLATION_UNIDENTIFIED =
  'Um pagamento desta compra precisa da conferência da equipe antes da devolução.'

export type WorkshopCancellations = ReturnType<typeof createWorkshopCancellations>

export function createWorkshopCancellations(
  deps: Readonly<{
    store: WorkshopCancellationStore
    source: WorkshopCancellationSource
    refunds: PartialRefunds
    clock: () => Date
    newId?: () => string
    log?: (message: string, meta?: Record<string, unknown>) => void
  }>,
) {
  const newId = deps.newId ?? (() => crypto.randomUUID())
  const log = deps.log ?? (() => {})

  async function step(record: WorkshopCancellationRecord): Promise<WorkshopCancellationRecord> {
    if (record.state !== 'refunding') return record
    for (const line of record.lines) {
      if (line.state === 'succeeded' || line.state === 'rejected') continue
      if (!line.paymentId) {
        record.state = 'review'
        record.note = WORKSHOP_CANCELLATION_UNIDENTIFIED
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
  async function drive(operationId: string): Promise<boolean> {
    const record = await deps.store.claim(operationId, deps.clock(), LEASE_MS)
    if (!record) return false
    try {
      const next = await step(record)
      // A equipe financeira estorna pelo Admin (Família › devoluções de oficina).
      if (next.state === 'review')
        log('family_order.workshop_cancellation_review', {
          operationId: next.operationId,
          orderId: next.orderId,
          note: next.note,
        })
      next.attempts++
      await deps.store.save(
        next,
        deps.clock(),
        next.state === 'refunding' ? new Date(deps.clock().getTime() + RETRY_MS) : null,
      )
      return true
    } catch (error) {
      record.attempts++
      await deps.store.save(record, deps.clock(), new Date(deps.clock().getTime() + RETRY_MS))
      throw error
    }
  }

  return {
    /**
     * A volta do ciclo: grava uma operação para cada compra paga de turma cancelada que o Members
     * listar (a mesma compra devolve a que já existe) e avança as operações vencidas.
     */
    async cycle(limit = 20): Promise<number> {
      const now = deps.clock()
      let purchases: Awaited<ReturnType<WorkshopCancellationSource['canceledPurchases']>> = []
      try {
        purchases = await deps.source.canceledPurchases()
      } catch (error) {
        // Members fora: as operações já gravadas seguem andando nesta volta.
        log('family_order.workshop_cancellation_source_unavailable', {
          message: error instanceof Error ? error.message : String(error),
        })
      }
      for (const purchase of purchases) {
        const paid = await deps.store.payments(purchase.orderId, purchase.componentId)
        if (!paid.length) continue
        await deps.store.begin(
          {
            operationId: newId(),
            orderId: purchase.orderId,
            componentId: purchase.componentId,
            cohortId: purchase.cohortId,
            canceledAt: purchase.canceledAt,
            lines: paid.map((payment, index) => ({
              paymentId: payment.paymentId,
              amountCents: payment.amountCents,
              key: `workshop-cancellation:${purchase.cohortId}:${purchase.componentId}:${payment.paymentId ?? `sem-id-${index}`}`,
              refundId: null,
              state: 'waiting',
            })),
          },
          now,
        )
      }
      let moved = 0
      for (const operationId of await deps.store.due(deps.clock(), limit)) {
        try {
          if (await drive(operationId)) moved++
        } catch {
          // Payments fora: a operação fica para a próxima volta, com as mesmas chaves.
        }
      }
      return moved
    },
  }
}
