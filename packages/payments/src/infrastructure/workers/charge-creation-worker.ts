import { buildBoletoChargeInput } from '../../application/process-payment/boleto-charge-input'
import type { PaymentGateway } from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { Logger } from '../logging/logger'

export interface ChargeCreationWorkerOptions {
  intervalMs: number
  batchSize: number
  pixKey: string
  /** Quantas cobranças criar em paralelo por ciclo (vazão por instância). Padrão 1. */
  concurrency?: number
  defaultExpiresInSeconds?: number
}

/**
 * Worker do modo assíncrono: cria as cobranças na Efí (Pix ou boleto) para os
 * pagamentos aceitos via `POST /payments` (status PENDING, ainda sem cobrança).
 * O `claim` (SKIP LOCKED) limita o lote por ciclo → **suaviza o burst** contra o
 * rate limit da Efí. O claim grava uma execução permanente antes da rede.
 * Falha ou crash nunca recoloca esse envio na fila: o resultado fica incerto
 * até obter prova do provedor, sem declarar FAILED nem emitir outro boleto.
 */
export class ChargeCreationWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private running = false
  private inFlight: Promise<void> | null = null

  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly logger: Logger,
    private readonly options: ChargeCreationWorkerOptions,
  ) {}

  start(): void {
    if (this.timer) return
    this.timer = setInterval(() => {
      this.inFlight = this.tick().finally(() => {
        this.inFlight = null
      })
    }, this.options.intervalMs)
    this.logger.info('charge.worker.started', {
      intervalMs: this.options.intervalMs,
      batchSize: this.options.batchSize,
    })
  }

  /** Para o agendamento e drena o ciclo em andamento (shutdown gracioso). */
  async stop(): Promise<void> {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    if (this.inFlight) await this.inFlight
  }

  async tick(): Promise<void> {
    if (this.running) return
    this.running = true
    try {
      const claimed = await this.payments.claimPendingCharges(this.options.batchSize)
      // Processa o lote com concorrência limitada (createCharge não lança).
      const concurrency = Math.max(1, this.options.concurrency ?? 1)
      for (let i = 0; i < claimed.length; i += concurrency) {
        const slice = claimed.slice(i, i + concurrency)
        await Promise.all(
          slice.map(({ payment, attempts }) => this.createCharge(payment, attempts)),
        )
      }
    } catch (error) {
      this.logger.error('charge.worker.tick_failed', {
        error: error instanceof Error ? error.message : String(error),
      })
    } finally {
      this.running = false
    }
  }

  private async createCharge(
    payment: Awaited<ReturnType<PaymentRepository['claimPendingCharges']>>[number]['payment'],
    attempts: number,
  ): Promise<void> {
    try {
      if (
        payment.providerCreation?.state !== 'EXECUTING' ||
        payment.providerCreation.mode !== 'ASYNC'
      )
        throw new Error('Lote sem autorização durável de envio')
      if (payment.method.type === 'PIX') {
        const reference = this.gateway.pixCreationReference(payment.id)
        const executionId = payment.providerCreation.executionId
        payment.retainPixCreationReference(reference, payment.providerCreation.executionId!)
        await this.payments.save(payment)
        payment = (await this.payments.findById(payment.id))!
        if (
          payment?.status !== 'PENDING' ||
          payment.providerPaymentId ||
          payment.txid !== reference ||
          payment.providerCreation?.state !== 'EXECUTING' ||
          payment.providerCreation.executionId !== executionId
        )
          throw new Error('Envio Pix perdeu sua execução durável')
        const charge = await this.gateway.createPixCharge({
          paymentId: payment.id,
          amount: payment.amount,
          pixKey: this.options.pixKey,
          description: payment.description ?? undefined,
          expiresInSeconds: this.options.defaultExpiresInSeconds,
          // Devedor opcional da cob — paridade com o caminho síncrono.
          ...(payment.customer
            ? {
                customer: {
                  name: payment.customer.name,
                  document: payment.customer.document.value,
                },
              }
            : {}),
          idempotencyKey: payment.idempotencyKey,
        })
        const current = await this.currentResponse(payment.id, charge.providerPaymentId)
        if (current.status !== 'PENDING') return
        payment = current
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
      } else if (payment.method.type === 'BOLETO') {
        const charge = await this.gateway.createBoletoCharge(buildBoletoChargeInput(payment))
        const current = await this.currentResponse(payment.id, charge.providerPaymentId)
        if (current.status !== 'PENDING') return
        payment = current
        payment.registerProviderCharge({
          providerPaymentId: charge.providerPaymentId,
          boleto: {
            barcode: charge.barcode,
            digitableLine: charge.digitableLine,
            pdfUrl: charge.pdfUrl,
          },
          expiresAt: charge.expiresAt,
        })
      } else {
        throw new Error(`Método sem criação assíncrona suportada: ${payment.method.type}`)
      }
      await this.payments.save(payment)
      this.logger.info('charge.created_async', {
        paymentId: payment.id,
        method: payment.method.type,
        providerPaymentId: payment.providerPaymentId,
      })
    } catch (error) {
      this.logger.error('charge.creation_failed', {
        paymentId: payment.id,
        attempts,
        errorName: error instanceof Error ? error.name : 'UnknownError',
      })
      try {
        const current = await this.payments.findById(payment.id)
        if (
          current?.providerCreation?.state === 'EXECUTING' &&
          current.providerCreation.executionId === payment.providerCreation?.executionId
        ) {
          current.markProviderCreationUnknown()
          await this.payments.save(current)
        }
      } catch {
        // An EXECUTING record already fences another send even if UNKNOWN cannot be saved.
        this.logger.warn('charge.uncertainty_not_saved', { paymentId: payment.id })
      }
    }
  }

  private async currentResponse(id: string, providerPaymentId: string) {
    const current = await this.payments.findById(id)
    if (
      !current ||
      (current.providerPaymentId && current.providerPaymentId !== providerPaymentId) ||
      (current.status !== 'PENDING' && current.providerPaymentId !== providerPaymentId)
    )
      throw new Error('Resposta diverge da identidade financeira atual')
    return current
  }
}
