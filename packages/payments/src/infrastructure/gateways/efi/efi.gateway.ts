/** biome-ignore-all lint/suspicious/noExplicitAny: any */
import { z } from 'zod'
import type {
  CreateBoletoChargeInput,
  CreateBoletoChargeOutput,
  CreateCardChargeInput,
  CreateCardChargeOutput,
  CreateCardSubscriptionInput,
  CreateCardSubscriptionOutput,
  CreatePixChargeInput,
  CreatePixChargeOutput,
  CreatePlanInput,
  CreatePlanOutput,
  PaymentGateway,
  ProviderCharge,
  ProviderNotification,
  ProviderSubscription,
  ProviderSubscriptionCharge,
  RefundObservation,
  RefundPixInput,
  RefundResult,
  RetrySubscriptionChargeInput,
} from '../../../domain/ports/payment-gateway.port'
import type {
  CreatedChargeObservation,
  CreatedSubscriptionObservation,
} from '../../../domain/ports/provider-creation-observation'
import { ProviderCreationEvidenceError } from '../../../domain/ports/provider-creation-observation'
import { SubscriptionActivationRejectedError } from '../../../domain/subscription/activation-rejected.error'
import type { Money } from '../../../domain/value-objects/money'
import type { EfiClient } from './efi.client'
import { EfiGatewayError, toEfiGatewayError } from './efi.errors'
import { mapCobStatus, reaisStringToCents } from './efi.mapper'
import type { EfiCobrancasClient } from './efi-cobrancas.client'
import {
  type ParsedBoletoCharge,
  parseCardDetailCharge,
  parseCreatePlanResponse,
  parseCreateSubscriptionResponse,
  parseDetailCharge,
  parseOneStepCardResponse,
  parseOneStepResponse,
  parseSubscriptionCharges,
  parseSubscriptionDetail,
} from './efi-cobrancas.mapper'
import {
  parseCreatedCharge,
  parseCreatedPix,
  parseCreatedSubscription,
} from './efi-creation-observation'
import { parseProviderNotification } from './efi-notification.mapper'
import { assessPixFullRefund } from './pix-full-refund-evidence'
import { readCardRefundObservation } from './refund-observation'
import {
  parseSubscriptionBillingSource,
  parseSubscriptionConfiguration,
} from './subscription-billing-source'

/** Defaults aplicados às cobranças de boleto quando não vierem na requisição. */
export interface BoletoDefaults {
  /** Dias até o vencimento, quando o caso de uso não resolver uma data. */
  expiresDays: number
  /** Multa padrão (% em centavos). */
  fine?: number
  /** Juros padrão ao mês (% em centavos). */
  interest?: number
  /** URL de notificação registrada por cobrança (`metadata.notification_url`). */
  notificationUrl?: string
}

/**
 * Deriva um `txid` determinístico (32 hex) a partir do `paymentId` (UUID),
 * respeitando a regra da Efí `[a-zA-Z0-9]{26,35}`. Determinístico = idempotente:
 * o mesmo pagamento sempre aponta para a MESMA cobrança na Efí, então
 * retries/reprocessamentos não criam cobranças duplicadas.
 */
function toEfiTxid(paymentId: string): string {
  const txid = paymentId.replace(/[^a-zA-Z0-9]/g, '')
  if (txid.length < 26 || txid.length > 35) {
    throw new EfiGatewayError(`paymentId não gera um txid válido para a Efí: ${paymentId}`)
  }
  return txid
}

/** A local integral operation owns one complete receipt. Multiple receipts need separate planning. */
function ownedPixRefundReceipt(raw: unknown, txid: string) {
  const source = parseCreatedPix(raw, txid)
  if (source.status !== 'PAID')
    throw new EfiGatewayError('Cobrança Pix sem recebimento verificável')
  const parsed = z
    .object({
      pix: z
        .array(
          z.object({
            endToEndId: z.string().regex(/^[a-zA-Z0-9]{32}$/),
            txid: z.string().optional(),
            devolucoes: z
              .array(
                z.object({ status: z.enum(['DEVOLVIDO', 'EM_PROCESSAMENTO', 'NAO_REALIZADO']) }),
              )
              .optional(),
          }),
        )
        .length(1),
    })
    .parse(raw)
  const receipt = parsed.pix[0]
  if (!receipt || (receipt.txid !== undefined && receipt.txid !== txid))
    throw new EfiGatewayError('Recebimento Pix não corresponde à cobrança')
  return { ...receipt, amountInCents: source.amountInCents }
}

/**
 * Adapter da Efí Pay para o port `PaymentGateway`. Traduz o nosso vocabulário
 * para a API Pix da Efí (cobrança imediata `PUT /v2/cob/{txid}` + QR Code) e
 * para a API Cobranças (boleto, `POST /charge/one-step`). É a única parte do
 * sistema que conhece o formato da Efí.
 *
 * O `cobrancasClient` é **opcional**: um deploy só-Pix (sem credenciais de
 * Cobranças) continua bootando; os métodos de boleto falham com erro claro.
 */
export class EfiPaymentGateway implements PaymentGateway {
  readonly provider = 'EFI'

  constructor(
    private readonly client: EfiClient,
    private readonly cobrancas?: EfiCobrancasClient,
    private readonly boletoDefaults: BoletoDefaults = { expiresDays: 3 },
  ) {}

  pixCreationReference(paymentId: string): string {
    return toEfiTxid(paymentId)
  }

  async observeCreatedCharge(input: {
    method: 'PIX' | 'BOLETO' | 'CREDIT_CARD'
    id: string
  }): Promise<CreatedChargeObservation> {
    try {
      if (
        !['PIX', 'BOLETO', 'CREDIT_CARD'].includes(input.method) ||
        !(input.method === 'PIX' ? /^[a-zA-Z0-9]{26,35}$/ : /^[1-9]\d{0,63}$/).test(input.id)
      )
        throw new ProviderCreationEvidenceError()
      let observed: CreatedChargeObservation
      if (input.method === 'PIX') {
        const raw = await this.client.detailCharge(input.id)
        observed = parseCreatedPix(raw, input.id)
        if (observed.reviewReason === 'REFUND_OBSERVED') {
          const refund = assessPixFullRefund(raw, input.id, new Date())
          if (refund.kind === 'CONFIRMED') observed.fullRefundEvidence = refund.evidence
        }
      } else observed = await this.observeInvoiceCharge(input.id)
      if (observed.method !== null && observed.method !== input.method)
        throw new ProviderCreationEvidenceError()
      return observed
    } catch (error) {
      if (error instanceof ProviderCreationEvidenceError) throw error
      throw toEfiGatewayError(error)
    }
  }

  async observeCreatedSubscription(id: string): Promise<CreatedSubscriptionObservation> {
    try {
      if (!/^[1-9]\d{0,63}$/.test(id)) throw new ProviderCreationEvidenceError()
      return parseCreatedSubscription(await this.requireCobrancas().detailSubscription(id), id)
    } catch (error) {
      if (error instanceof ProviderCreationEvidenceError) throw error
      throw toEfiGatewayError(error)
    }
  }

  async observeInvoiceCharge(id: string): Promise<CreatedChargeObservation> {
    try {
      if (!/^[1-9]\d{0,63}$/.test(id)) throw new ProviderCreationEvidenceError()
      return parseCreatedCharge(await this.requireCobrancas().detailCharge(id), id)
    } catch (error) {
      if (error instanceof ProviderCreationEvidenceError) throw error
      throw toEfiGatewayError(error)
    }
  }

  async createPixCharge(input: CreatePixChargeInput): Promise<CreatePixChargeOutput> {
    const expiracao = input.expiresInSeconds ?? 3600
    const txid = toEfiTxid(input.paymentId)

    const body: Record<string, unknown> = {
      calendario: { expiracao },
      valor: { original: input.amount.toReais().toFixed(2) },
      chave: input.pixKey,
    }
    const message = input.payerMessage ?? input.description
    if (message) body.solicitacaoPagador = message.slice(0, 140)
    // Devedor opcional (nome + CPF/CNPJ) — a Efí valida o documento. CPF e CNPJ
    // são mutuamente exclusivos no schema da cob; distinguimos pelo tamanho.
    if (input.customer) {
      const digits = input.customer.document.replace(/\D/g, '')
      body.devedor = {
        [digits.length === 14 ? 'cnpj' : 'cpf']: digits,
        nome: input.customer.name,
      }
    }

    try {
      // PUT /v2/cob/{txid} — txid determinístico.
      const cob = await this.client.createCharge(txid, body)
      return await this.toChargeOutput(txid, cob, expiracao)
    } catch (error) {
      // A Efí REJEITA reusar um txid (409 `txid_duplicado`) em vez de devolver a
      // cobrança existente. Como o txid é determinístico, isso é exatamente o
      // nosso "idempotente": a cobrança já existe (retry após resposta perdida,
      // ou reprocesso do mesmo pagamento) → busca e reusa, sem duplicar nem falhar.
      if (error instanceof EfiGatewayError && error.providerCode === 'txid_duplicado') {
        const cob = await this.client.detailCharge(txid)
        return await this.toChargeOutput(txid, cob, expiracao)
      }
      throw toEfiGatewayError(error)
    }
  }

  /** Monta o output (busca o QR pela location) a partir de uma cobrança (cob) da Efí. */
  private async toChargeOutput(
    txid: string,
    cob: any,
    fallbackExpiracao: number,
  ): Promise<CreatePixChargeOutput> {
    const locationId = cob?.loc?.id
    const qr = locationId != null ? await this.client.generateQrCode(locationId) : undefined

    const copiaECola = String(qr?.qrcode ?? cob?.pixCopiaECola ?? '')
    if (!copiaECola) {
      // Uma cobrança sem copia-e-cola é inutilizável; falhe alto em vez de
      // persistir um "sucesso" sem código pagável.
      throw new EfiGatewayError(`Efí não retornou copia-e-cola para a cobrança ${txid}`)
    }

    const createdAt = cob?.calendario?.criacao ? new Date(cob.calendario.criacao) : new Date()
    const expiracao = Number(cob?.calendario?.expiracao ?? fallbackExpiracao)

    return {
      providerPaymentId: String(cob?.txid ?? txid),
      txid: String(cob?.txid ?? txid),
      copiaECola,
      imagemQrcodeBase64: qr?.imagemQrcode ? String(qr.imagemQrcode) : undefined,
      locationId: locationId != null ? String(locationId) : undefined,
      expiresAt: new Date(createdAt.getTime() + expiracao * 1000),
    }
  }

  async getPixCharge(txid: string): Promise<ProviderCharge> {
    try {
      const cob = await this.client.detailCharge(txid)
      const firstPix = Array.isArray(cob?.pix) ? cob.pix[0] : undefined

      return {
        providerPaymentId: String(cob?.txid ?? txid),
        txid: String(cob?.txid ?? txid),
        status: mapCobStatus(cob?.status),
        // Valor efetivamente PAGO (`pix[].valor` — o exemplo oficial da Efí
        // mostra pago ≠ cobrado, ex.: cob de 100.00 paga com 110.00), com
        // fallback no COBRADO (`valor.original`) enquanto não há pagamento.
        // A verificação de valor do webhook/reconciliação compara este campo
        // com o esperado — usar o cobrado aqui a tornaria tautológica.
        amountInCents:
          firstPix?.valor != null
            ? reaisStringToCents(firstPix.valor)
            : reaisStringToCents(cob?.valor?.original),
        paidAt: firstPix?.horario ? new Date(firstPix.horario) : undefined,
      }
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  // ── Boleto (API Cobranças) ────────────────────────────────────────────────

  async createBoletoCharge(input: CreateBoletoChargeInput): Promise<CreateBoletoChargeOutput> {
    const client = this.requireCobrancas()
    try {
      // ⚠️ `POST /charge/one-step` NÃO é idempotente na Efí (gera um charge_id novo
      // a cada chamada) e a API Cobranças não expõe um lookup por custom_id que
      // funcione (verificado no sandbox). Por isso o POST nunca é re-tentado
      // (idempotent:false no client) e a idempotência vem das camadas acima:
      // o idempotency store por (consumerId, Idempotency-Key) replica a resposta
      // em retries, e o claim (SKIP LOCKED) limita quem cria no modo assíncrono.
      // Janela residual (rara): se a Efí criar o boleto mas o processo cair ANTES
      // de persistir, uma nova tentativa pode emitir um 2º boleto. Estampamos
      // `metadata.custom_id = paymentId` em toda cobrança para rastreio/auditoria.
      const created = await client.createOneStepCharge(this.buildOneStepBody(input))
      return this.toBoletoOutput(parseOneStepResponse(created), input)
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async getBoletoCharge(providerId: string): Promise<ProviderCharge> {
    const client = this.requireCobrancas()
    try {
      const raw = await client.detailCharge(providerId)
      return parseDetailCharge(raw, providerId)
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async getNotification(token: string): Promise<ProviderNotification> {
    const client = this.requireCobrancas()
    try {
      if (!/^[a-zA-Z0-9_-]{1,256}$/.test(token)) throw new ProviderCreationEvidenceError()
      const raw = await client.getNotification(token)
      // `entries` carrega a assinatura-pai (ciclos recorrentes); `chargeIds` mantém
      // a semântica antiga (compat. boleto/cartão avulso).
      return parseProviderNotification(raw)
    } catch (error) {
      if (error instanceof ProviderCreationEvidenceError) throw error
      throw toEfiGatewayError(error)
    }
  }

  // ── Cartão de crédito (API Cobranças, one-step) ───────────────────────────

  async createCardCharge(input: CreateCardChargeInput): Promise<CreateCardChargeOutput> {
    const client = this.requireCobrancas()
    try {
      // ⚠️ Como o boleto, `POST /charge/one-step` NÃO é idempotente (gera um
      // charge_id novo a cada chamada) → o client não re-tenta o POST. A
      // idempotência vem das camadas acima (idempotency store + fencing). Além
      // disso o cartão é SEMPRE síncrono (o `payment_token` é de vida curta), então
      // não há worker assíncrono nem janela de re-claim como no boleto.
      const created = await client.createOneStepCharge(this.buildCardOneStepBody(input))
      const parsed = parseOneStepCardResponse(created)
      return {
        providerPaymentId: parsed.chargeId,
        status: parsed.status,
        installments: parsed.installments ?? input.installments,
        totalInCents: parsed.totalInCents,
      }
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async getCardCharge(providerId: string): Promise<ProviderCharge> {
    const client = this.requireCobrancas()
    try {
      const raw = await client.detailCharge(providerId)
      return parseCardDetailCharge(raw, providerId)
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  // ── Estornos ──────────────────────────────────────────────────────────────

  async refundPixCharge(input: RefundPixInput): Promise<RefundResult> {
    try {
      if (
        !/^[a-zA-Z0-9]{26,35}$/.test(input.txid) ||
        (input.refundId !== undefined && !/^[a-zA-Z0-9]{1,35}$/.test(input.refundId))
      )
        throw new EfiGatewayError('Identidade da devolução Pix inválida')
      const receipt = ownedPixRefundReceipt(await this.client.detailCharge(input.txid), input.txid)
      if (
        receipt.amountInCents !== input.amount.amountInCents ||
        receipt.devolucoes?.some((item) => item.status !== 'NAO_REALIZADO')
      )
        throw new EfiGatewayError('A devolução integral Pix exige conferência dos recebimentos')
      // Id de devolução determinístico (= txid) → PUT idempotente: reprocessar o
      // mesmo estorno não cria uma 2ª devolução.
      const resp = await this.client.refundPix(receipt.endToEndId, input.refundId ?? input.txid, {
        valor: `${input.amount.amountInCents / 100n}.${(input.amount.amountInCents % 100n).toString().padStart(2, '0')}`,
      })
      return {
        providerRefundId: String(resp?.id ?? resp?.rtrId ?? input.txid),
        status: String(resp?.status ?? 'EM_PROCESSAMENTO'),
      }
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async getPixRefund(txid: string, refundId: string): Promise<RefundObservation> {
    try {
      if (!/^[a-zA-Z0-9]{26,35}$/.test(txid) || !/^[a-zA-Z0-9]{1,35}$/.test(refundId))
        throw new EfiGatewayError('Identidade da devolução Pix inválida')
      const pix = ownedPixRefundReceipt(await this.client.detailCharge(txid), txid)
      const observation = z
        .object({
          id: z.string().regex(/^[a-zA-Z0-9]{1,35}$/),
          status: z.enum(['DEVOLVIDO', 'EM_PROCESSAMENTO', 'NAO_REALIZADO']),
          valor: z.string().regex(/^[0-9]{1,10}\.[0-9]{2}$/),
        })
        .parse(await this.client.getPixRefund(pix.endToEndId, refundId))
      if (observation.id !== refundId)
        throw new EfiGatewayError('Identidade da devolução Pix não confere')
      const [whole = '0', cents = '0'] = observation.valor.split('.')
      const amountInCents = BigInt(whole) * 100n + BigInt(cents)
      if (amountInCents <= 0n || amountInCents > pix.amountInCents)
        throw new EfiGatewayError('Valor da devolução Pix não corresponde ao recebimento')
      return {
        providerRefundId: observation.id,
        status: observation.status,
        amountInCents,
      }
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async getCardRefund(providerPaymentId: string): Promise<RefundObservation> {
    try {
      return readCardRefundObservation(
        await this.requireCobrancas().detailCharge(providerPaymentId),
      )
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async refundCardCharge(providerPaymentId: string, amount: Money): Promise<RefundResult> {
    const client = this.requireCobrancas()
    try {
      // `amount` em centavos (estorno total = valor original). A resposta da Efí
      // não traz id próprio de estorno → referenciamos o charge.
      const resp = await client.refundCardCharge(providerPaymentId, {
        amount: Number(amount.amountInCents),
      })
      return {
        providerRefundId: String(resp?.data?.charge_id ?? providerPaymentId),
        status: String(resp?.message ?? resp?.data?.status ?? 'PROCESSING'),
      }
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  // ── Assinaturas (recorrência via cartão, API Cobranças) ───────────────────

  async createPlan(input: CreatePlanInput): Promise<CreatePlanOutput> {
    const client = this.requireCobrancas()
    try {
      const created = await client.createPlan({
        name: input.name,
        interval: input.intervalMonths,
        // `null` = ilimitado (a Efí aceita repeats nulo).
        repeats: input.repeats,
      })
      return parseCreatePlanResponse(created)
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async createCardSubscription(
    input: CreateCardSubscriptionInput,
  ): Promise<CreateCardSubscriptionOutput> {
    const client = this.requireCobrancas()
    try {
      // ⚠️ POST não idempotente (subscription_id gerado pela Efí) → o client não
      // re-tenta. A idempotência vem da camada acima (idempotency store + fencing):
      // um retry NÃO deve criar uma 2ª assinatura (cobraria de novo a cada ciclo).
      const created = await client.createOneStepSubscription(
        input.planId,
        this.buildSubscriptionOneStepBody(input),
      )
      const parsed = parseCreateSubscriptionResponse(created)
      return {
        providerSubscriptionId: parsed.subscriptionId,
        status: parsed.status,
        firstChargeId: parsed.firstChargeId,
        firstChargeStatus: parsed.firstChargeStatus,
      }
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async getSubscription(providerSubscriptionId: string): Promise<ProviderSubscription> {
    const client = this.requireCobrancas()
    try {
      const raw = await client.detailSubscription(providerSubscriptionId)
      return {
        ...parseSubscriptionDetail(raw, providerSubscriptionId),
        billingSource: parseSubscriptionBillingSource(raw),
        configurationSource: parseSubscriptionConfiguration(raw),
      }
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async prepareCardSubscription(
    input: Pick<CreateCardSubscriptionInput, 'subscriptionId' | 'planId' | 'amount' | 'itemName'>,
  ): Promise<{ providerSubscriptionId: string; firstChargeId: string }> {
    const raw = await this.requireCobrancas().prepareSubscription(input.planId, {
      items: [
        {
          name: input.itemName ?? 'Assinatura',
          value: Number(input.amount.amountInCents),
          amount: 1,
        },
      ],
      metadata: {
        custom_id: input.subscriptionId,
        ...(this.boletoDefaults.notificationUrl
          ? { notification_url: this.boletoDefaults.notificationUrl }
          : {}),
      },
    })
    const parsed = parseCreateSubscriptionResponse(raw)
    if (!parsed.firstChargeId)
      throw new EfiGatewayError('Efí não retornou a primeira cobrança preparada')
    return { providerSubscriptionId: parsed.subscriptionId, firstChargeId: parsed.firstChargeId }
  }

  async activateCardSubscription(
    id: string,
    input: CreateCardSubscriptionInput,
  ): Promise<CreateCardSubscriptionOutput> {
    let raw: unknown
    try {
      raw = await this.requireCobrancas().activateSubscription(
        id,
        this.buildSubscriptionOneStepBody(input).payment,
      )
    } catch (error) {
      if (error instanceof EfiGatewayError && (error.status === 400 || error.status === 422))
        throw new SubscriptionActivationRejectedError()
      throw error
    }
    const parsed = parseCreateSubscriptionResponse(raw)
    return {
      providerSubscriptionId: parsed.subscriptionId,
      status: parsed.status,
      firstChargeId: parsed.firstChargeId,
      firstChargeStatus: parsed.firstChargeStatus,
    }
  }

  async updateSubscriptionAmount(id: string, amount: Money, itemName: string): Promise<void> {
    await this.requireCobrancas().updateSubscriptionItems(id, [
      { name: itemName, value: Number(amount.amountInCents), amount: 1 },
    ])
  }

  async listSubscriptionCharges(
    providerSubscriptionId: string,
  ): Promise<ProviderSubscriptionCharge[]> {
    const client = this.requireCobrancas()
    try {
      // O MESMO `GET /subscription/:id` do `getSubscription` — a Efí devolve o
      // histórico de ciclos junto do status, então a varredura custa 1 chamada.
      const raw = await client.detailSubscription(providerSubscriptionId)
      return parseSubscriptionCharges(raw)
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async cancelSubscription(providerSubscriptionId: string): Promise<void> {
    const client = this.requireCobrancas()
    try {
      await client.cancelSubscription(providerSubscriptionId)
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async updateSubscriptionCard(
    providerSubscriptionId: string,
    paymentToken: string,
  ): Promise<void> {
    try {
      await this.requireCobrancas().updateSubscriptionCard(providerSubscriptionId, paymentToken)
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  async retrySubscriptionCharge(input: RetrySubscriptionChargeInput): Promise<void> {
    const customer: Record<string, unknown> = {
      name: input.customer.name,
      cpf: input.customer.cpf,
      email: input.customer.email,
      phone_number: input.customer.phone,
    }
    if (input.customer.birth) customer.birth = input.customer.birth
    const card: Record<string, unknown> = {
      customer,
      payment_token: input.paymentToken,
      update_card: true,
    }
    if (input.billingAddress) {
      const { street, number, neighborhood, zipcode, city, state, complement } =
        input.billingAddress
      card.billing_address = {
        street,
        number,
        neighborhood,
        zipcode,
        city,
        state,
        ...(complement ? { complement } : {}),
      }
    }
    try {
      await this.requireCobrancas().retrySubscriptionCharge(input.providerPaymentId, {
        payment: { credit_card: card },
      })
    } catch (error) {
      throw toEfiGatewayError(error)
    }
  }

  /**
   * Corpo do `POST /plan/:id/subscription/one-step` (cartão). Igual ao one-step de
   * cartão avulso (`buildCardOneStepBody`), mas SEM `installments` — cada ciclo é
   * uma cobrança única. `metadata.custom_id` = nosso subscriptionId (rastreio).
   */
  private buildSubscriptionOneStepBody(
    input: CreateCardSubscriptionInput,
  ): Record<string, unknown> {
    const addr = input.billingAddress
    const billingAddress: Record<string, unknown> = {
      street: addr.street,
      number: addr.number,
      neighborhood: addr.neighborhood,
      zipcode: addr.zipcode.replace(/\D/g, ''),
      city: addr.city,
      state: addr.state,
      ...(addr.complement ? { complement: addr.complement } : {}),
    }

    const customer: Record<string, unknown> = {
      name: input.customer.name,
      email: input.customer.email,
      cpf: input.customer.cpf.replace(/\D/g, ''),
      phone_number: input.customer.phone.replace(/\D/g, ''),
    }
    // `birth` é OPCIONAL na Efí — só envia quando coletado.
    if (input.customer.birth) customer.birth = input.customer.birth
    const creditCard: Record<string, unknown> = {
      payment_token: input.paymentToken,
      billing_address: billingAddress,
      customer,
    }

    const metadata: Record<string, unknown> = { custom_id: input.subscriptionId }
    if (this.boletoDefaults.notificationUrl) {
      metadata.notification_url = this.boletoDefaults.notificationUrl
    }

    return {
      items: [
        {
          name: input.itemName?.slice(0, 255) || 'Assinatura',
          value: Number(input.amount.amountInCents),
          amount: 1,
        },
      ],
      payment: { credit_card: creditCard },
      metadata,
    }
  }

  /** Monta o corpo do `POST /charge/one-step` para cartão (`payment.credit_card`). */
  private buildCardOneStepBody(input: CreateCardChargeInput): Record<string, unknown> {
    const customer: Record<string, unknown> = {
      name: input.customer.name,
      email: input.customer.email,
      cpf: input.customer.cpf.replace(/\D/g, ''),
      phone_number: input.customer.phone.replace(/\D/g, ''),
    }
    // `birth` é OPCIONAL na Efí — só envia quando o checkout coletou.
    if (input.customer.birth) customer.birth = input.customer.birth
    const creditCard: Record<string, unknown> = {
      installments: input.installments,
      payment_token: input.paymentToken,
      customer,
    }

    // `billing_address` é OPCIONAL na Efí — só envia quando o checkout coletou.
    const addr = input.billingAddress
    if (addr) {
      creditCard.billing_address = {
        street: addr.street,
        number: addr.number,
        neighborhood: addr.neighborhood,
        zipcode: addr.zipcode.replace(/\D/g, ''),
        city: addr.city,
        state: addr.state,
        ...(addr.complement ? { complement: addr.complement } : {}),
      }
    }

    const metadata: Record<string, unknown> = { custom_id: input.paymentId }
    if (this.boletoDefaults.notificationUrl) {
      metadata.notification_url = this.boletoDefaults.notificationUrl
    }

    return {
      items: [
        {
          name: input.description?.slice(0, 255) || 'Pagamento',
          value: Number(input.amount.amountInCents),
          amount: 1,
        },
      ],
      payment: { credit_card: creditCard },
      metadata,
    }
  }

  private requireCobrancas(): EfiCobrancasClient {
    if (!this.cobrancas) {
      throw new EfiGatewayError(
        'Cobranças (boleto/cartão) não configurado: EfiCobrancasClient ausente (defina as credenciais Cobranças)',
      )
    }
    return this.cobrancas
  }

  /** Monta o corpo do `POST /charge/one-step` (CPF vs juridical_person por documento). */
  private buildOneStepBody(input: CreateBoletoChargeInput): Record<string, unknown> {
    const doc = input.customer.cpfOrCnpj.replace(/\D/g, '')
    const addr = input.customer.address
    const customer: Record<string, unknown> = {
      email: input.customer.email,
      phone_number: input.customer.phone.replace(/\D/g, ''),
      address: {
        street: addr.street,
        number: addr.number,
        neighborhood: addr.neighborhood,
        zipcode: addr.zipcode.replace(/\D/g, ''),
        city: addr.city,
        state: addr.state,
        ...(addr.complement ? { complement: addr.complement } : {}),
      },
    }
    if (doc.length === 14) {
      customer.juridical_person = {
        corporate_name: input.customer.corporateName ?? input.customer.name,
        cnpj: doc,
      }
    } else {
      customer.name = input.customer.name
      customer.cpf = doc
      if (input.customer.birth) customer.birth = input.customer.birth
    }

    const configurations: Record<string, unknown> = {}
    const fine = input.fine ?? this.boletoDefaults.fine
    const interest = input.interest ?? this.boletoDefaults.interest
    if (fine !== undefined) configurations.fine = fine
    if (interest !== undefined) configurations.interest = interest
    if (input.daysToWriteOff !== undefined) configurations.days_to_write_off = input.daysToWriteOff

    const bankingBillet: Record<string, unknown> = {
      customer,
      expire_at: input.expireAt,
    }
    if (Object.keys(configurations).length > 0) bankingBillet.configurations = configurations
    if (input.message) bankingBillet.message = input.message.slice(0, 400)
    if (input.discount !== undefined) {
      bankingBillet.discount = { type: 'currency', value: input.discount }
    }

    const metadata: Record<string, unknown> = { custom_id: input.paymentId }
    if (this.boletoDefaults.notificationUrl) {
      metadata.notification_url = this.boletoDefaults.notificationUrl
    }

    return {
      items: [{ name: 'Pagamento', value: Number(input.amount.amountInCents), amount: 1 }],
      payment: { banking_billet: bankingBillet },
      metadata,
    }
  }

  private toBoletoOutput(
    parsed: ParsedBoletoCharge,
    input: CreateBoletoChargeInput,
  ): CreateBoletoChargeOutput {
    const barcode = parsed.barcode ?? parsed.digitableLine
    const pdfUrl = parsed.pdfUrl ?? parsed.link
    if (!barcode || !pdfUrl) {
      throw new EfiGatewayError(
        `Boleto ${parsed.chargeId} sem código de barras ou link pagável utilizáveis`,
      )
    }
    return {
      providerPaymentId: parsed.chargeId,
      barcode,
      digitableLine: parsed.digitableLine ?? barcode,
      pdfUrl,
      expiresAt: parsed.expiresAt ?? new Date(`${input.expireAt}T00:00:00Z`),
    }
  }
}
