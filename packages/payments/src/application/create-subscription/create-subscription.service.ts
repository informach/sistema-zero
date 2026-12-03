import {
  IdempotencyConflictError,
  IdempotencyInFlightError,
} from '../../domain/payment/payment.errors'
import {
  CreditSourceBusyError,
  type PlanChangeCreditClaim,
} from '../../domain/payment/plan-change-credit'
import { readPurchaseContractReference } from '../../domain/payment/purchase-contract-reference'
import { assertRefundMetadataNotSupplied } from '../../domain/payment/refund-operation'
import type { IdempotencyStore } from '../../domain/ports/idempotency-store.port'
import type { PaymentGateway } from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { SubscriptionPlanRegistry } from '../../domain/ports/subscription-plan-registry.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import { SubscriptionDataIncompleteError } from '../../domain/subscription/subscription.errors'
import { Customer } from '../../domain/value-objects/customer'
import { IdempotencyKey } from '../../domain/value-objects/idempotency-key'
import { Money } from '../../domain/value-objects/money'
import type { Logger } from '../../infrastructure/logging/logger'
import { type SubscriptionView, toSubscriptionView } from '../mappers/subscription-view'
import { markPaymentNotCreated } from '../payment-creation-outcome'
import { ConfirmSubscriptionPeriodService } from '../subscription-recovery/confirm-subscription-period.service'
import { confirmInitialCharge } from './confirm-initial-charge'
import type { CreateSubscriptionCommand } from './create-subscription.command'
import type { FirstChargeSetupService } from './first-charge-setup.service'
import { PlanChangeCreditService } from './plan-change-credit.service'

export interface CreateSubscriptionConfig {
  idempotencyTtlSeconds: number
  idempotencyInFlightTtlSeconds: number
}

/**
 * Caso de uso: cria uma assinatura de cartão de forma idempotente. A Efí gerencia
 * a recorrência (cobra o cartão guardado a cada ciclo). Fluxo: reusa/cria o plano →
 * persiste a permissão antes de criar a assinatura na Efí (síncrono, token de vida
 * curta). Se a resposta expõe a 1ª cobrança, cria o pagamento-ciclo.
 * Os ciclos seguintes são criados pelo handler de notificação.
 */
interface CreationEffects {
  committed: boolean
  moneyStarted: boolean
  credit: PlanChangeCreditClaim | null
  executionId?: string
}

export class CreateSubscriptionService {
  private readonly credits: PlanChangeCreditService
  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly payments: PaymentRepository,
    private readonly planRegistry: SubscriptionPlanRegistry,
    private readonly gateway: PaymentGateway,
    private readonly idempotency: IdempotencyStore,
    private readonly config: CreateSubscriptionConfig,
    private readonly logger: Logger,
    private readonly firstChargeSetup?: FirstChargeSetupService,
    private readonly periodConfirmation: ConfirmSubscriptionPeriodService = new ConfirmSubscriptionPeriodService(
      payments,
      subscriptions,
      gateway,
    ),
  ) {
    this.credits = new PlanChangeCreditService(payments, subscriptions, gateway)
  }

  async execute(command: CreateSubscriptionCommand): Promise<SubscriptionView> {
    command = structuredClone(command)
    assertRefundMetadataNotSupplied(command.metadata)
    readPurchaseContractReference(command.metadata)
    const reservation = await this.idempotency.reserve({
      consumerId: command.consumerId,
      key: command.idempotencyKey,
      requestHash: command.requestHash,
      inFlightTtlSeconds: this.config.idempotencyInFlightTtlSeconds,
    })

    if (reservation.kind === 'existing') {
      const existing = reservation.record
      if (existing.requestHash !== command.requestHash) throw new IdempotencyConflictError()
      if (existing.state === 'IN_FLIGHT') throw new IdempotencyInFlightError()
      this.logger.info('subscription.idempotent_replay', {
        consumerId: command.consumerId,
        idempotencyKey: command.idempotencyKey,
      })
      return existing.responseBody as SubscriptionView
    }

    const { reservationId } = reservation
    const historical = await this.subscriptions.findByIdempotencyKey(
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
    if (historical && historical.providerCreation?.requestHash !== command.requestHash)
      throw new IdempotencyInFlightError()
    // Efeito colateral irreversível: criar plano/assinatura na Efí é NÃO idempotente.
    // Em falha após o efeito, tentamos recuperar o objeto gravado e concluir a
    // idempotência; sem recuperação, a execução iniciada fica cercada mesmo após
    // TTL. Outra criação exige reconciliação, não o tempo decorrido.
    const sideEffects: CreationEffects = { committed: false, moneyStarted: false, credit: null }
    try {
      const view = await this.process(command, sideEffects)
      await this.idempotency.complete({
        consumerId: command.consumerId,
        key: command.idempotencyKey,
        reservationId,
        responseStatus: 201,
        responseBody: view,
        ttlSeconds: this.config.idempotencyTtlSeconds,
      })
      return view
    } catch (error) {
      if (error instanceof IdempotencyConflictError) {
        await this.idempotency.release(command.consumerId, command.idempotencyKey, reservationId)
        throw error
      }
      if (sideEffects.credit && !sideEffects.moneyStarted) {
        await this.credits.releaseUnstarted(sideEffects.credit)
        await this.credits.closeUnstartedTarget(sideEffects.credit)
        await this.idempotency.release(command.consumerId, command.idempotencyKey, reservationId)
        markPaymentNotCreated(error)
        throw error
      }
      if (sideEffects.credit) await this.credits.observe(sideEffects.credit, false, null)
      if (sideEffects.committed) {
        let recovered = await this.subscriptions.findByIdempotencyKey(
          command.consumerId,
          command.idempotencyKey,
        )

        if (recovered) {
          const creation = recovered.providerCreation
          if (creation && creation.requestHash !== command.requestHash)
            throw new IdempotencyConflictError()
          if (creation?.state === 'PREPARED') {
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
              await this.subscriptions.save(recovered)
            } catch {
              this.logger.warn('subscription.creation_uncertainty_not_saved', {
                subscriptionId: recovered.id,
              })
            }
            recovered = await this.requiredSubscription(recovered.id)
          }
          const view =
            recovered.firstChargePricing && this.firstChargeSetup
              ? await this.firstChargeSetup.view(recovered)
              : await this.currentCreationView(recovered)
          await this.idempotency.complete({
            consumerId: command.consumerId,
            key: command.idempotencyKey,
            reservationId,
            responseStatus: 201,
            responseBody: view,
            ttlSeconds: this.config.idempotencyTtlSeconds,
          })

          this.logger.info('subscription.recovered_from_side_effect', {
            consumerId: command.consumerId,
            idempotencyKey: command.idempotencyKey,
            subscriptionId: recovered.id,
          })

          return view
        }

        this.logger.error('subscription.failed_after_side_effect_no_recovery', {
          consumerId: command.consumerId,
          idempotencyKey: command.idempotencyKey,
          errorName: error instanceof Error ? error.name : 'UnknownError',
        })
      } else {
        await this.idempotency.release(command.consumerId, command.idempotencyKey, reservationId)
        markPaymentNotCreated(error)
      }
      throw error
    }
  }

  private async process(
    command: CreateSubscriptionCommand,
    sideEffects: CreationEffects,
  ): Promise<SubscriptionView> {
    const previous = await this.subscriptions.findByIdempotencyKey(
      command.consumerId,
      command.idempotencyKey,
    )
    if (
      previous &&
      (previous.providerCreation ||
        (command.firstChargeAmountInCents === undefined && !command.planChangeCredit))
    ) {
      sideEffects.committed = true
      const creation = previous.providerCreation
      if (!creation || creation.requestHash !== command.requestHash)
        throw new IdempotencyConflictError()
      if (creation.state !== 'PREPARED' || previous.status !== 'PENDING')
        return this.currentCreationView(previous)
    }
    const amount = Money.fromCents(command.amountInCents)
    if (command.firstChargeAmountInCents !== undefined) {
      if (!this.firstChargeSetup)
        throw new ValidationError('Primeira cobrança promocional indisponível')
      if (
        !Number.isSafeInteger(command.firstChargeAmountInCents) ||
        command.firstChargeAmountInCents < 300 ||
        command.firstChargeAmountInCents >= command.amountInCents
      )
        throw new ValidationError('Valor da primeira cobrança inválido')
      const existing = await this.subscriptions.findByIdempotencyKey(
        command.consumerId,
        command.idempotencyKey,
      )
      if (existing && !command.planChangeCredit) return this.firstChargeSetup.view(existing)
    }
    const idempotencyKey = IdempotencyKey.create(command.idempotencyKey)

    // Assinatura de cartão exige pagador completo + nascimento + endereço de cobrança.
    if (!command.customer) throw new SubscriptionDataIncompleteError('customer')
    const customer = Customer.create(command.customer)
    if (!customer.phone) throw new SubscriptionDataIncompleteError('customer.phone')
    if (!customer.address) throw new SubscriptionDataIncompleteError('customer.address')
    const birth = command.customer.birth
    if (!birth) throw new SubscriptionDataIncompleteError('customer.birth')
    if (!command.card) throw new ValidationError('Dados do cartão são obrigatórios')

    const credit = await this.credits.reserve(command)
    sideEffects.credit = credit
    if (credit && credit.state !== 'RESERVED') {
      sideEffects.committed = true
      sideEffects.moneyStarted = true
      const existing = await this.subscriptions.findById(credit.targetSubscriptionId)
      if (!existing || !this.firstChargeSetup) throw new CreditSourceBusyError()
      return this.firstChargeSetup.view(existing)
    }

    const provider = this.gateway.provider
    const repeats = command.repeats ?? null

    // Plano: reusa o mapeado p/ (intervalo, repetições) ou cria um novo na Efí.
    let planId = previous?.providerCreation
      ? previous.providerPlanId
      : await this.planRegistry.find(provider, command.intervalMonths, repeats)
    if (!planId) {
      sideEffects.committed = true // criar um plano na Efí é efeito colateral (não idempotente)
      const created = await this.gateway.createPlan({
        name: planName(command.intervalMonths, repeats),
        intervalMonths: command.intervalMonths,
        repeats,
      })
      planId = await this.planRegistry.register({
        provider,
        intervalMonths: command.intervalMonths,
        repeats,
        providerPlanId: created.planId,
        name: planName(command.intervalMonths, repeats),
      })
    }

    let subscription = previous?.providerCreation
      ? previous
      : SubscriptionAggregate.create({
          id: credit?.targetSubscriptionId,
          consumerId: command.consumerId,
          amount,
          card: { brand: command.card.brand, last4: command.card.last4 },
          providerPlanId: planId,
          intervalMonths: command.intervalMonths,
          repeats,
          idempotencyKey,
          customer,
          description: command.description,
          metadata: credit
            ? { ...command.metadata, planChangeCreditSource: credit.sourcePaymentId }
            : command.metadata,
          firstChargeAmountInCents: command.firstChargeAmountInCents,
        })

    if (credit) {
      const existing = await this.subscriptions.findById(credit.targetSubscriptionId)
      if (existing) subscription = existing
      else {
        await this.subscriptions.save(subscription)
        const saved = await this.subscriptions.findById(credit.targetSubscriptionId)
        if (!saved) throw new CreditSourceBusyError()
        subscription = saved
      }
      const started = await this.credits.start(credit)
      if (!started) {
        // O vencedor pode ser outro executor do mesmo checkout congelado; seu efeito é incerto.
        // Conservar nossa geração e execução impede que o perdedor observe ou libere o vencedor.
        if (await this.credits.hasCommandExecution(credit)) {
          sideEffects.committed = true
          sideEffects.moneyStarted = true
        }
        throw new CreditSourceBusyError()
      }
      sideEffects.credit = started
      sideEffects.moneyStarted = true
    }
    sideEffects.committed = true
    if (command.firstChargeAmountInCents !== undefined && this.firstChargeSetup) {
      const execution = sideEffects.credit
      const view = await this.firstChargeSetup.create(
        subscription,
        {
          subscriptionId: subscription.id,
          planId,
          amount: Money.fromCents(command.firstChargeAmountInCents),
          itemName: command.description,
          paymentToken: command.card.token,
          customer: {
            name: customer.name,
            cpf: customer.document.value,
            email: customer.email,
            phone: customer.phone,
            birth,
          },
          billingAddress: customer.address,
          description: command.description,
        },
        execution ? () => this.credits.assertExecuting(execution) : undefined,
      )
      if (sideEffects.credit)
        await this.credits.observe(
          sideEffects.credit,
          view.firstPayment?.status === 'PAID',
          view.firstPayment?.id ?? null,
        )
      return view
    }
    // Promotional first-charge/credit flows above retain their own durable activation protocol.
    if (!credit) {
      if (subscription.isNew) {
        subscription.prepareProviderCreation('SYNC', command.requestHash)
        await this.subscriptions.save(subscription)
        subscription = await this.requiredSubscription(subscription.id)
      }
      sideEffects.executionId = crypto.randomUUID()
      subscription.startProviderCreation(sideEffects.executionId, new Date())
      await this.subscriptions.save(subscription)
      subscription = await this.requiredSubscription(subscription.id)
    }
    sideEffects.moneyStarted = true
    const created = await this.gateway.createCardSubscription({
      subscriptionId: subscription.id,
      planId,
      amount,
      itemName: command.description,
      paymentToken: command.card.token,
      customer: {
        name: customer.name,
        cpf: customer.document.value,
        email: customer.email,
        phone: customer.phone,
        birth,
      },
      billingAddress: customer.address,
      description: command.description,
    })

    subscription = await this.requiredSubscription(subscription.id)
    if (subscription.status !== 'PENDING') {
      if (subscription.providerSubscriptionId !== created.providerSubscriptionId) {
        this.logger.error('subscription.creation_response_identity_mismatch', {
          subscriptionId: subscription.id,
        })
        throw new ValidationError('Resposta tardia diverge da assinatura atual')
      }
      if (created.firstChargeId) {
        subscription.registerInitialProviderPayment(created.firstChargeId)
        await this.subscriptions.save(subscription)
        subscription = await this.requiredSubscription(subscription.id)
      }
      return this.currentCreationView(subscription)
    }
    subscription.registerProviderSubscription(created.providerSubscriptionId)
    if (created.firstChargeId) subscription.registerInitialProviderPayment(created.firstChargeId)
    if (created.firstChargeId)
      subscription.registerBillingOrigin({
        chargeId: created.firstChargeId,
        source: 'CREATE_RESPONSE',
        reference: subscription.id,
        recordedAt: new Date().toISOString(),
      })
    if (created.status === 'ACTIVE') subscription.activate()

    // Retain the parent and first charge identity before consulting the actual settlement.
    await this.subscriptions.save(subscription)
    const cyclePayment = created.firstChargeId
      ? await confirmInitialCharge({
          subscription,
          chargeId: created.firstChargeId,
          payments: this.payments,
          subscriptions: this.subscriptions,
          provider: this.gateway,
          logger: this.logger,
        })
      : null
    subscription = await this.requiredSubscription(subscription.id)
    if (cyclePayment?.status === 'PAID') {
      try {
        await this.periodConfirmation.executeObserved(cyclePayment.id)
      } catch {
        // Money and the original identity are already durable. Retry only GETs.
        this.logger.warn('subscription.created.period_pending', {
          subscriptionId: subscription.id,
          paymentId: cyclePayment.id,
        })
      }
    }

    this.logger.info('subscription.created', {
      subscriptionId: subscription.id,
      consumerId: subscription.consumerId,
      providerSubscriptionId: subscription.providerSubscriptionId,
      status: subscription.status,
    })

    // O funil usa o `firstPayment` p/ linkar o pagamento do 1º ciclo ao lead
    // na própria resposta do checkout (sem esperar o webhook `payment.paid`).
    return toSubscriptionView(
      subscription,
      cyclePayment
        ? {
            id: cyclePayment.id,
            status: cyclePayment.status,
            paidAt: cyclePayment.paidAt?.toISOString() ?? null,
          }
        : null,
    )
  }

  private async currentCreationView(
    subscription: SubscriptionAggregate,
  ): Promise<SubscriptionView> {
    const chargeId = subscription.initialProviderPaymentId
    if (!chargeId) return toSubscriptionView(subscription)
    const payment = await confirmInitialCharge({
      subscription,
      chargeId,
      payments: this.payments,
      subscriptions: this.subscriptions,
      provider: this.gateway,
      logger: this.logger,
    })
    return toSubscriptionView(await this.requiredSubscription(subscription.id), {
      id: payment.id,
      status: payment.status,
      paidAt: payment.paidAt?.toISOString() ?? null,
    })
  }

  private async requiredSubscription(id: string): Promise<SubscriptionAggregate> {
    const subscription = await this.subscriptions.findById(id)
    if (!subscription) throw new Error('Identidade financeira persistida não está disponível')
    return subscription
  }
}

/** Nome do plano na Efí, derivado de (intervalo, repetições). Não inclui valor. */
function planName(intervalMonths: number, repeats: number | null): string {
  const cadence = intervalMonths === 1 ? 'mensal' : `a cada ${intervalMonths} meses`
  const span = repeats === null ? 'ilimitada' : `${repeats}x`
  return `Assinatura ${cadence} (${span})`
}
