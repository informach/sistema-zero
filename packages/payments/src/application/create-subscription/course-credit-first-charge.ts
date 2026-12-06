import {
  CourseCreditConflictError,
  courseCreditAuthorizesCharge,
} from '../../domain/payment/course-credit-claim'
import { partialRefundCommittedCents } from '../../domain/payment/partial-refund'
import type { CourseCreditLookup } from '../../domain/ports/course-credit-lookup.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { CreateSubscriptionCommand } from './create-subscription.command'

/**
 * Plano mensal da família com crédito do curso avulso (proposta Família): a primeira cobrança da
 * base sai reduzida pelo crédito e as seguintes cobram o preço cheio. O Payments só aceita a
 * redução num pedido da família quando a reserva do crédito, no próprio pagamento do curso, já
 * foi iniciada para este pedido, esta cobrança e este valor exato. A checagem devolvida é repetida
 * antes de preparar e antes de ativar na Efí. O consumidor é o financeiro autenticado no
 * Payments (pode ser o Gateway re-assinante), não o nome lógico do cliente na borda.
 */
export class CourseCreditFirstChargeGuard {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly lookup: CourseCreditLookup | undefined,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async authorize(command: CreateSubscriptionCommand): Promise<(() => Promise<void>) | null> {
    const orderId = command.metadata?.familyOrderId
    const chargeId = command.metadata?.chargeId
    const reduced = command.firstChargeAmountInCents
    const claimId = command.courseCreditId
    if (claimId === undefined) {
      if (reduced !== undefined && orderId !== undefined && !command.planChangeCredit)
        throw new ValidationError(
          'A primeira cobrança reduzida de um pedido da família exige o crédito do curso',
        )
      return null
    }
    const lookup = this.lookup
    if (
      !lookup ||
      reduced === undefined ||
      command.planChangeCredit ||
      typeof orderId !== 'string' ||
      typeof chargeId !== 'string'
    )
      throw new ValidationError('O crédito do curso não corresponde a esta assinatura')
    const charge = {
      consumerId: command.consumerId,
      orderId,
      idempotencyKey: command.idempotencyKey,
      chargeId,
      creditInCents: BigInt(command.amountInCents) - BigInt(reduced),
    }
    const check = async () => {
      const paymentId = await lookup.paymentIdByClaim(command.consumerId, claimId)
      const source = paymentId ? await this.payments.findById(paymentId) : null
      const claim = source?.courseCredit
      const refund = source?.refundOperation
      if (
        !source ||
        source.consumerId !== command.consumerId ||
        source.status !== 'PAID' ||
        (refund && refund.state !== 'REJECTED') ||
        partialRefundCommittedCents(source.partialRefunds) > 0n ||
        claim?.id !== claimId ||
        !courseCreditAuthorizesCharge(claim, charge, this.clock())
      )
        throw new CourseCreditConflictError(
          'O crédito do curso não autoriza esta primeira cobrança. Nenhuma cobrança foi feita.',
        )
    }
    await check()
    return check
  }
}
