import { type BoletoRequest, PaymentAggregate } from '../../domain/payment/payment.aggregate'
import {
  BoletoDataIncompleteError,
  CardDataIncompleteError,
  IdempotencyConflictError,
  IdempotencyInFlightError,
  UnsupportedPaymentMethodError,
} from '../../domain/payment/payment.errors'
import { readPurchaseContractReference } from '../../domain/payment/purchase-contract-reference'
import { assertRefundMetadataNotSupplied } from '../../domain/payment/refund-operation'
import type { IdempotencyStore } from '../../domain/ports/idempotency-store.port'
import type { PaymentGateway } from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import { Customer } from '../../domain/value-objects/customer'
import { IdempotencyKey } from '../../domain/value-objects/idempotency-key'
import { Money } from '../../domain/value-objects/money'
import { PaymentMethod } from '../../domain/value-objects/payment-method'
import type { Logger } from '../../infrastructure/logging/logger'
import { type PaymentView, toPaymentView } from '../mappers/payment-view'
import { markPaymentNotCreated } from '../payment-creation-outcome'
import { readPaymentSettlement } from '../settlement/read-payment-settlement'
import { buildBoletoChargeInput } from './boleto-charge-input'
import type { ProcessPaymentCommand } from './process-payment.command'

interface CreationEffects {
  committed: boolean
  executionId?: string
}

export interface ProcessPaymentConfig {
  /** Chave Pix da conta recebedora (para criar a cobrança). */
  pixKey: string
  /** TTL longo (segundos) da resposta idempotente já concluída. */
  idempotencyTtlSeconds: number
  /**
   * Lease da reserva explicitamente não iniciada. Execução já reivindicada ou
   * resultado financeiro desconhecido exige conciliação; TTL não autoriza cobrar de novo.
   */
  idempotencyInFlightTtlSeconds: number
  /**
   * Quando true, NÃO cria a cobrança na Efí dentro da request: aceita e
   * persiste (PENDING) e o `ChargeCreationWorker` cria depois (modo pico).
   */
  asyncChargeCreation: boolean
  /** Dias até o vencimento do boleto quando a requisição não informar. */
  boletoDefaultExpiresDays: number
}

/**
 * Caso de uso central: processa uma solicitação de pagamento de forma
 * idempotente. Orquestra domínio + provedor + persistência transacional.
 *
 * Pix e boleto são processados ponta-a-ponta (síncrono ou assíncrono); cartão é
 * processado SEMPRE de forma síncrona (o `payment_token` é de vida curta).
 */
export class ProcessPaymentService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly idempotency: IdempotencyStore,
    private readonly config: ProcessPaymentConfig,
    private readonly logger: Logger,
  ) {}

  async execute(command: ProcessPaymentCommand): Promise<PaymentView> {
    command = structuredClone(command)
    assertRefundMetadataNotSupplied(command.metadata)
    readPurchaseContractReference(command.metadata)
    // 1) Idempotência: reserva atômica da chave, escopada por consumidor.
    const reservation = await this.idempotency.reserve({
      consumerId: command.consumerId,
      key: command.idempotencyKey,
      requestHash: command.requestHash,
      inFlightTtlSeconds: this.config.idempotencyInFlightTtlSeconds,
    })

    if (reservation.kind === 'existing') {
      const existing = reservation.record
      if (existing.requestHash !== command.requestHash) throw new IdempotencyConflictError()
      if (existing.state === 'IN_FLIGHT') {
        // A durable execution fence never expires into permission to charge again.
        // Its matching financial receipt may still be observed without acquiring,
        // completing or releasing another request's reservation.
        const source = await this.payments.findByIdempotencyKey(
          command.consumerId,
          command.idempotencyKey,
        )
        if (
          source?.providerCreation?.requestHash === command.requestHash &&
          source.providerCreation.state !== 'PREPARED'
        )
          return toPaymentView(source)
        throw new IdempotencyInFlightError()
      }
      // Concluída antes: devolve a resposta original (sem reprocessar).
      this.logger.info('payment.idempotent_replay', {
        consumerId: command.consumerId,
        idempotencyKey: command.idempotencyKey,
      })
      return existing.responseBody as PaymentView
    }

    const { reservationId } = reservation
    const historical = await this.payments.findByIdempotencyKey(
      command.consumerId,
      command.idempotencyKey,
    )
    if (
      !(await this.idempotency.claimExecution({
        consumerId: command.consumerId,
        key: command.idempotencyKey,
        requestHash: command.requestHash,
        reservationId,
      }))
    )
      throw new IdempotencyInFlightError()
    // Only the immutable financial source receipt permits recovery of the SAME request.
    // An old aggregate without that receipt is not permission to create again.
    if (historical && historical.providerCreation?.requestHash !== command.requestHash)
      throw new IdempotencyInFlightError()
    // Rastreia se já houve efeito colateral irreversível (cobrança no provedor ou
    // persistência do agregado). Em caso afirmativo, tentamos recuperar o objeto
    // gravado e concluir a idempotência; sem recuperação, mantemos a reserva
    // IN_FLIGHT durável: TTL não autoriza cobrar de novo depois de execução incerta.
    const sideEffects: CreationEffects = { committed: false }

    try {
      const view = await this.process(command, sideEffects)
      await this.idempotency.complete({
        consumerId: command.consumerId,
        key: command.idempotencyKey,
        reservationId,
        // 201 quando a cobrança já saiu (tem QR/boleto/cartão); 202 quando só aceita (modo async).
        responseStatus: view.pix || view.boleto || view.card ? 201 : 202,
        responseBody: view,
        ttlSeconds: this.config.idempotencyTtlSeconds,
      })
      return view
    } catch (error) {
      if (error instanceof IdempotencyConflictError) {
        await this.idempotency.release(command.consumerId, command.idempotencyKey, reservationId)
        throw error
      }
      if (sideEffects.committed) {
        let recovered = await this.payments.findByIdempotencyKey(
          command.consumerId,
          command.idempotencyKey,
        )

        if (recovered && recovered.providerCreation?.requestHash === command.requestHash) {
          const creation = recovered.providerCreation
          if (creation?.state === 'PREPARED' && creation.mode === 'SYNC') {
            // A durable draft may resume the SAME request. It is not a completed creation.
            await this.idempotency.release(
              command.consumerId,
              command.idempotencyKey,
              reservationId,
            )
            throw error
          }
          if (creation?.state === 'EXECUTING' && creation.executionId === sideEffects.executionId) {
            try {
              recovered.markProviderCreationUnknown()
              await this.payments.save(recovered)
            } catch {
              // EXECUTING is already a permanent fence; a failed diagnostic write cannot reopen it.
              this.logger.warn('payment.creation_uncertainty_not_saved', {
                paymentId: recovered.id,
              })
            }
            recovered = await this.readPayment(recovered.id)
          }
          const view = toPaymentView(recovered)
          await this.idempotency.complete({
            consumerId: command.consumerId,
            key: command.idempotencyKey,
            reservationId,
            responseStatus: view.pix || view.boleto || view.card ? 201 : 202,
            responseBody: view,
            ttlSeconds: this.config.idempotencyTtlSeconds,
          })

          this.logger.info('payment.recovered_from_side_effect', {
            consumerId: command.consumerId,
            idempotencyKey: command.idempotencyKey,
            paymentId: recovered.id,
          })

          return view
        }

        this.logger.error('payment.failed_after_side_effect_no_recovery', {
          consumerId: command.consumerId,
          idempotencyKey: command.idempotencyKey,
          errorName: error instanceof Error ? error.name : 'UnknownError',
        })
      } else {
        // Falha ANTES de qualquer efeito colateral (validação, método não suportado,
        // conflito): seguro liberar para permitir nova tentativa.
        await this.idempotency.release(command.consumerId, command.idempotencyKey, reservationId)
        markPaymentNotCreated(error)
      }
      throw error
    }
  }

  private async process(
    command: ProcessPaymentCommand,
    sideEffects: CreationEffects,
  ): Promise<PaymentView> {
    const existing = await this.payments.findByIdempotencyKey(
      command.consumerId,
      command.idempotencyKey,
    )
    if (existing) {
      sideEffects.committed = true
      const creation = existing.providerCreation
      if (!creation || creation.requestHash !== command.requestHash)
        throw new IdempotencyConflictError()
      if (
        creation.state !== 'PREPARED' ||
        creation.mode === 'ASYNC' ||
        existing.status !== 'PENDING'
      )
        return toPaymentView(existing)
    }
    const amount = Money.fromCents(command.amountInCents)
    const idempotencyKey = IdempotencyKey.create(command.idempotencyKey)
    const method = this.buildMethod(command)
    const customer = command.customer ? Customer.create(command.customer) : undefined

    switch (method.type) {
      case 'PIX':
        return this.processPix(
          command,
          amount,
          method,
          idempotencyKey,
          customer,
          sideEffects,
          existing,
        )
      case 'BOLETO':
        return this.processBoleto(
          command,
          amount,
          method,
          idempotencyKey,
          customer,
          sideEffects,
          existing,
        )
      case 'CREDIT_CARD':
        return this.processCreditCard(
          command,
          amount,
          method,
          idempotencyKey,
          customer,
          sideEffects,
          existing,
        )
      default:
        throw new UnsupportedPaymentMethodError(method.type)
    }
  }

  private async processPix(
    command: ProcessPaymentCommand,
    amount: Money,
    method: PaymentMethod,
    idempotencyKey: IdempotencyKey,
    customer: Customer | undefined,
    sideEffects: CreationEffects,
    existing: PaymentAggregate | null,
  ): Promise<PaymentView> {
    let payment =
      existing ??
      PaymentAggregate.create({
        consumerId: command.consumerId,
        amount,
        method,
        idempotencyKey,
        customer,
        description: command.description,
        metadata: command.metadata,
      })

    // Modo pico (opt-in): aceita e persiste sem chamar a Efí na request. O
    // ChargeCreationWorker cria a cobrança depois; o cliente consulta GET /payments/:id.
    if (!existing && this.config.asyncChargeCreation) {
      return this.acceptAsync(payment, command, sideEffects)
    }

    // A partir daqui há efeito colateral no provedor. Marca ANTES da chamada: ela
    // PODE criar a cobrança mesmo lançando (resposta perdida), e um retry geraria
    // um novo paymentId → novo txid → cobrança duplicada.
    payment = await this.startSynchronous(payment, command, sideEffects)
    const charge = await this.gateway.createPixCharge({
      paymentId: payment.id,
      amount,
      pixKey: this.config.pixKey,
      description: command.description,
      payerMessage: command.payerMessage,
      expiresInSeconds: command.expiresInSeconds,
      // Devedor opcional da cob (nome + CPF/CNPJ normalizado pelo VO Document).
      ...(customer ? { customer: { name: customer.name, document: customer.document.value } } : {}),
      idempotencyKey: command.idempotencyKey,
    })

    payment = await this.readPayment(payment.id)
    if (payment.status !== 'PENDING')
      return this.completedConcurrentResponse(payment, charge.providerPaymentId)
    payment.registerProviderCharge({
      providerPaymentId: charge.providerPaymentId,
      txid: charge.txid,
      pixQrCode: {
        copiaECola: charge.copiaECola,
        imagemQrcodeBase64: charge.imagemQrcodeBase64,
        locationId: charge.locationId,
      },
      expiresAt: charge.expiresAt,
    })

    // Persiste agregado + evento de domínio (outbox) na mesma transação.
    await this.payments.save(payment)

    this.logger.info('payment.created', {
      paymentId: payment.id,
      consumerId: payment.consumerId,
      method: payment.method.type,
      txid: payment.txid,
    })

    return toPaymentView(payment)
  }

  private async processBoleto(
    command: ProcessPaymentCommand,
    amount: Money,
    method: PaymentMethod,
    idempotencyKey: IdempotencyKey,
    customer: Customer | undefined,
    sideEffects: CreationEffects,
    existing: PaymentAggregate | null,
  ): Promise<PaymentView> {
    // Boleto exige pagador completo (a Efí rejeita sem documento/endereço).
    // Validamos AGORA — antes de aceitar (202) ou criar (201) — para que o modo
    // assíncrono nunca aceite um boleto que o worker jamais conseguirá emitir.
    if (!customer) throw new BoletoDataIncompleteError('customer')
    if (!customer.phone) throw new BoletoDataIncompleteError('customer.phone')
    if (!customer.address) throw new BoletoDataIncompleteError('customer.address')

    const boletoRequest: BoletoRequest = {
      dueDate: resolveBoletoDueDate(command.boleto, this.config.boletoDefaultExpiresDays),
      fine: command.boleto?.fine,
      interest: command.boleto?.interest,
      discount: command.boleto?.discount,
      message: command.boleto?.message,
      daysToWriteOff: command.boleto?.daysToWriteOff,
    }

    let payment =
      existing ??
      PaymentAggregate.create({
        consumerId: command.consumerId,
        amount,
        method,
        idempotencyKey,
        customer,
        description: command.description,
        metadata: command.metadata,
        boletoRequest,
      })

    if (!existing && this.config.asyncChargeCreation) {
      return this.acceptAsync(payment, command, sideEffects)
    }

    // Boleto NÃO é idempotente no provedor (POST gera novo charge_id). Marca ANTES
    // do POST: se a resposta se perder, não liberamos a reserva — um retry criaria
    // um 2º boleto. Ver nota em execute().
    payment = await this.startSynchronous(payment, command, sideEffects)
    const charge = await this.gateway.createBoletoCharge(buildBoletoChargeInput(payment))

    payment = await this.readPayment(payment.id)
    if (payment.status !== 'PENDING')
      return this.completedConcurrentResponse(payment, charge.providerPaymentId)
    payment.registerProviderCharge({
      providerPaymentId: charge.providerPaymentId,
      boleto: {
        barcode: charge.barcode,
        digitableLine: charge.digitableLine,
        pdfUrl: charge.pdfUrl,
      },
      expiresAt: charge.expiresAt,
    })

    await this.payments.save(payment)

    this.logger.info('payment.created', {
      paymentId: payment.id,
      consumerId: payment.consumerId,
      method: payment.method.type,
      providerPaymentId: payment.providerPaymentId,
    })

    return toPaymentView(payment)
  }

  private async processCreditCard(
    command: ProcessPaymentCommand,
    amount: Money,
    method: PaymentMethod,
    idempotencyKey: IdempotencyKey,
    customer: Customer | undefined,
    sideEffects: CreationEffects,
    existing: PaymentAggregate | null,
  ): Promise<PaymentView> {
    // Cartão exige pagador (nome/doc/telefone). Nascimento e endereço de cobrança
    // são OPCIONAIS — a Efí aceita cartão sem `birth` nem `billing_address` (reduz
    // fricção em produto de baixo valor); quando ausentes, o adapter não os envia.
    if (!customer) throw new CardDataIncompleteError('customer')
    if (!customer.phone) throw new CardDataIncompleteError('customer.phone')
    const birth = command.customer?.birth
    // `buildMethod` já garante o cartão para CREDIT_CARD; extraímos do VO (fonte da verdade).
    const card = method.match({
      pix: () => undefined,
      boleto: () => undefined,
      creditCard: (c) => c,
    })
    if (!card) throw new CardDataIncompleteError('card')
    // `CardData.token` é opcional (ciclos de assinatura não o têm), mas cobrança
    // avulsa SEMPRE exige o token — `PaymentMethod.creditCard` já garante; guarda
    // aqui também estreita o tipo para a chamada do gateway.
    if (!card.token) throw new CardDataIncompleteError('card.token')

    let payment =
      existing ??
      PaymentAggregate.create({
        consumerId: command.consumerId,
        amount,
        method,
        idempotencyKey,
        customer,
        description: command.description,
        metadata: command.metadata,
      })

    // Cartão é SEMPRE síncrono: o `payment_token` é de vida curta e o POST não é
    // idempotente — deferir ao ChargeCreationWorker arriscaria token expirado /
    // cobrança duplicada. Por isso IGNORAMOS `config.asyncChargeCreation` aqui.
    payment = await this.startSynchronous(payment, command, sideEffects)
    const charge = await this.gateway.createCardCharge({
      paymentId: payment.id,
      amount,
      installments: card.installments,
      paymentToken: card.token,
      customer: {
        name: customer.name,
        cpf: customer.document.value,
        email: customer.email,
        phone: customer.phone,
        ...(birth ? { birth } : {}),
      },
      billingAddress: customer.address,
      description: command.description,
      idempotencyKey: command.idempotencyKey,
    })

    payment = await this.readPayment(payment.id)
    if (payment.status !== 'PENDING')
      return this.completedConcurrentResponse(payment, charge.providerPaymentId)
    payment.registerProviderCharge({ providerPaymentId: charge.providerPaymentId })

    if (charge.totalInCents !== payment.amount.amountInCents) {
      payment.flagAmountMismatch({
        expectedInCents: payment.amount.amountInCents,
        paidInCents: charge.totalInCents,
      })
      await this.payments.save(payment)
      this.logger.error('payment.creation_amount_mismatch', {
        paymentId: payment.id,
        expectedInCents: payment.amount.amountInCents.toString(),
        observedInCents: charge.totalInCents.toString(),
      })
      return toPaymentView(payment)
    }

    // Keep the returned identity before consulting settlement. A paid response
    // alone cannot manufacture its payment date or overwrite a newer source state.
    let settlement: Awaited<ReturnType<typeof readPaymentSettlement>> | undefined
    if (charge.status === 'PAID') {
      await this.payments.save(payment)
      try {
        payment = await this.readPayment(payment.id)
        settlement = await readPaymentSettlement(this.payments, this.gateway, payment)
      } catch {
        this.logger.warn('payment.creation_settlement_pending', { paymentId: payment.id })
        return toPaymentView(await this.readPayment(payment.id))
      }
      payment = settlement.payment
      if (settlement.kind === 'REFUNDED')
        return this.completedConcurrentResponse(payment, charge.providerPaymentId)
      if (payment.status !== 'PENDING')
        return this.completedConcurrentResponse(payment, charge.providerPaymentId)
      const observed = settlement.charge
      settlement.assertFresh()
      if (observed.status === 'PAID') {
        payment.markPaid(observed.paidAt)
      } else if (observed.status === 'FAILED')
        payment.markFailed(observed.failureReason ?? 'Cartão recusado pelo provedor')
      else if (observed.status === 'EXPIRED') payment.markExpired()
      else return toPaymentView(payment)
    } else if (charge.status === 'FAILED') {
      payment.markFailed('Cartão recusado pelo provedor')
    }

    if (settlement?.kind === 'OBSERVED') await settlement.save()
    else await this.payments.save(payment)

    this.logger.info('payment.created', {
      paymentId: payment.id,
      consumerId: payment.consumerId,
      method: payment.method.type,
      providerPaymentId: payment.providerPaymentId,
      status: payment.status,
    })

    return toPaymentView(payment)
  }

  /** Caminho assíncrono comum (Pix/boleto): persiste PENDING e responde 202. */
  private async acceptAsync(
    payment: PaymentAggregate,
    command: ProcessPaymentCommand,
    sideEffects: CreationEffects,
  ): Promise<PaymentView> {
    // Persistir o agregado é efeito colateral: se o INSERT comitar mas o complete()
    // falhar depois, liberar deixaria a unique (consumerId,key) barrar o retry.
    payment.prepareProviderCreation('ASYNC', command.requestHash)
    if (payment.method.type === 'PIX')
      payment.reservePixCreationReference(this.gateway.pixCreationReference(payment.id))
    sideEffects.committed = true
    await this.payments.save(payment)
    this.logger.info('payment.accepted_async', {
      paymentId: payment.id,
      consumerId: payment.consumerId,
      method: payment.method.type,
    })
    return toPaymentView(payment)
  }

  private async startSynchronous(
    payment: PaymentAggregate,
    command: ProcessPaymentCommand,
    effects: CreationEffects,
  ): Promise<PaymentAggregate> {
    if (payment.isNew) {
      payment.prepareProviderCreation('SYNC', command.requestHash)
      if (payment.method.type === 'PIX')
        payment.reservePixCreationReference(this.gateway.pixCreationReference(payment.id))
      effects.committed = true
      await this.payments.save(payment)
      payment = await this.readPayment(payment.id)
    }
    effects.executionId = crypto.randomUUID()
    payment.startProviderCreation(effects.executionId, new Date())
    await this.payments.save(payment)
    return this.readPayment(payment.id)
  }

  private async readPayment(id: string): Promise<PaymentAggregate> {
    const payment = await this.payments.findById(id)
    if (!payment) throw new Error('Identidade financeira persistida não está disponível')
    return payment
  }

  private completedConcurrentResponse(
    payment: PaymentAggregate,
    providerPaymentId: string,
  ): PaymentView {
    if (payment.providerPaymentId !== providerPaymentId) {
      this.logger.error('payment.creation_response_identity_mismatch', { paymentId: payment.id })
      throw new ValidationError('Resposta tardia diverge da identidade financeira atual')
    }
    return toPaymentView(payment)
  }

  private buildMethod(command: ProcessPaymentCommand): PaymentMethod {
    switch (command.method) {
      case 'PIX':
        return PaymentMethod.pix()
      case 'BOLETO':
        return PaymentMethod.boleto()
      case 'CREDIT_CARD':
        if (!command.card) throw new ValidationError('Dados do cartão são obrigatórios')
        return PaymentMethod.creditCard(command.card)
    }
  }
}

/**
 * Resolve o vencimento do boleto (YYYY-MM-DD, UTC) no momento da requisição —
 * assim o modo assíncrono usa a data pretendida, não a data em que o worker rodar.
 */
function resolveBoletoDueDate(
  boleto: ProcessPaymentCommand['boleto'],
  defaultDays: number,
): string {
  if (boleto?.dueDate) return boleto.dueDate
  const days = boleto?.expiresInDays ?? defaultDays
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
