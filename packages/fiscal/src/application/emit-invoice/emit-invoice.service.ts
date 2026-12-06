import { randomBytes } from 'node:crypto'
import type { Logger } from '@sistemazero/core/logging'
import { dCompetBRT } from '../../domain/dps/dps-builder'
import { SkipReason } from '../../domain/invoice/invoice.status'
import { redactDocuments, redactSensitiveText } from '../../domain/invoice/redact-documents'
import { centsToReais, formatBrl, netPaidCents } from '../../domain/money'
import type { PaymentsClient } from '../../domain/ports/clients.port'
import type { DanfseProvider } from '../../domain/ports/danfse-provider.port'
import type {
  Invoice,
  InvoiceEmissionData,
  InvoiceRepository,
} from '../../domain/ports/invoice-repository.port'
import type { MessagingClient } from '../../domain/ports/messaging-client.port'
import type { SefinNacionalGateway } from '../../domain/ports/sefin-gateway.port'

export interface EmitInvoiceConfig {
  serie: string
  maxAttempts: number
  /** Constrói o Id determinístico da DPS (perfil do emitente). */
  buildDpsId: (serie: string, numero: bigint) => string
  /** Base deste serviço alcançável pelo messaging (capability-URL do anexo). */
  selfUrl: string
}

export interface InvoiceDeliveryResult {
  complete: boolean
  error?: string
}

/**
 * Emite UMA nota já reivindicada pelo worker. Sequência de segurança:
 *  1. RE-VERIFICA o pagamento no payments NO MOMENTO da emissão (fail-closed:
 *     payments fora do ar = não emite; não-PAID/estornado = SKIPPED).
 *  2. Aloca número/série uma única vez (retry REUSA — re-POST genuíno vira
 *     "duplicate" e é recuperado por consulta, nunca nota dobrada).
 *  3. Competência = data da EMISSÃO em BRT (decisão do usuário, 12/06).
 *  4. Sucesso → EMITTED → DANFSe (best-effort; falha de PDF NÃO falha a nota).
 *  5. Rejeição determinística → FAILED direto (sem retry cego); erro de
 *     rede/5xx → backoff exponencial até esgotar tentativas.
 */
export class EmitInvoiceService {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly payments: PaymentsClient,
    private readonly sefin: SefinNacionalGateway,
    private readonly danfse: DanfseProvider,
    private readonly messaging: MessagingClient,
    private readonly config: EmitInvoiceConfig,
    private readonly logger: Logger,
  ) {}

  async execute(claimed: Invoice, claimToken: string): Promise<void> {
    // O valor pode descer pela devolução parcial conferida abaixo; o resto da nota é o claim.
    let invoice = claimed
    // 1. Re-verificação fail-closed.
    let snapshot: Awaited<ReturnType<PaymentsClient['getPayment']>>
    try {
      snapshot = await this.payments.getPayment(invoice.paymentId)
    } catch (error) {
      await this.backoffOrFail(
        invoice,
        claimToken,
        `re-verificação no payments falhou: ${msg(error)}`,
      )
      return
    }
    let net: bigint | null = null
    try {
      if (snapshot) net = netPaidCents(snapshot)
    } catch (error) {
      await this.backoffOrFail(
        invoice,
        claimToken,
        `Payments money facts unavailable: ${msg(error)}`,
      )
      return
    }
    const allocatedBefore =
      invoice.dpsId !== null || invoice.dpsNumber !== null || invoice.dpsXml !== null
    let review =
      snapshot &&
      net !== null &&
      snapshot.partialRefundedInCents > 0n &&
      net < invoice.amountInCents
        ? {
            paymentId: invoice.paymentId,
            invoiceCents: invoice.amountInCents.toString(),
            refundedCents: snapshot.partialRefundedInCents.toString(),
            netCents: net.toString(),
          }
        : undefined
    // A legacy allocation may already be a real NFS-e, despite the missing local ACK/XML.
    // Never mint different XML under that ID, nor call a missing GET proof "not sent".
    if (
      allocatedBefore &&
      (!invoice.dpsXml ||
        !invoice.competenceDate ||
        snapshot?.status !== 'PAID' ||
        snapshot.refundedAt ||
        net === null ||
        net <= 0n)
    ) {
      if (!invoice.dpsId) {
        await this.holdUnknownDps(invoice, claimToken)
        return
      }
      let recovered: { accessKey: string } | null
      try {
        recovered = await this.sefin.findNfseByDpsId(invoice.dpsId)
      } catch (error) {
        await this.backoffOrFail(invoice, claimToken, `DPS recovery unavailable: ${msg(error)}`)
        return
      }
      if (!recovered) {
        await this.holdUnknownDps(invoice, claimToken)
        return
      }
      if (snapshot?.status !== 'PAID' || snapshot.refundedAt || net === null || net <= 0n)
        await this.invoices.skip(
          invoice.id,
          SkipReason.PAYMENT_NOT_PAID_AT_EMISSION,
          'authorized DPS recovered after refund',
          claimToken,
        )
      await this.finishEmission(invoice, claimToken, {
        accessKey: recovered.accessKey,
        nfseXml: '',
        dpsXml: invoice.dpsXml ?? '',
        competenceDate: invoice.competenceDate,
        recovered: true,
        partialReconciliation: review,
      })
      return
    }
    if (snapshot?.status !== 'PAID' || snapshot.refundedAt) {
      const skipped = await this.invoices.skip(
        invoice.id,
        SkipReason.PAYMENT_NOT_PAID_AT_EMISSION,
        `status=${snapshot?.status ?? 'NOT_FOUND'}`,
        claimToken,
      )
      if (!skipped) return
      await this.invoices.appendEvent(invoice.id, 'SKIPPED', 'system', {
        reason: SkipReason.PAYMENT_NOT_PAID_AT_EMISSION,
        status: snapshot?.status ?? 'NOT_FOUND',
      })
      this.logger.info('fiscal.skipped_at_emission', {
        invoiceId: invoice.id,
        status: snapshot?.status,
      })
      return
    }
    // Devolução parcial liquidada depois do agendamento: a nota sai pelo valor líquido (a
    // entrega do evento pode ainda não ter chegado). Tudo devolvido em partes = não fatura.
    if (net === null) throw new Error('Payment money facts unavailable')
    if (net <= 0n) {
      const skipped = await this.invoices.skip(
        invoice.id,
        SkipReason.PAYMENT_NOT_PAID_AT_EMISSION,
        'devolvido em partes',
        claimToken,
      )
      if (skipped)
        await this.invoices.appendEvent(invoice.id, 'SKIPPED', 'system', {
          reason: SkipReason.PAYMENT_NOT_PAID_AT_EMISSION,
          status: 'PARTIALLY_REFUNDED_IN_FULL',
        })
      return
    }
    if (!allocatedBefore && snapshot.partialRefundedInCents > 0n && net < invoice.amountInCents) {
      const fromCents = invoice.amountInCents
      if (!(await this.invoices.reduceScheduledAmount(invoice.id, net, claimToken))) return
      await this.invoices.appendEvent(invoice.id, 'AMOUNT_REDUCED', 'system:partial-refund', {
        paymentId: invoice.paymentId,
        fromCents: fromCents.toString(),
        toCents: net.toString(),
      })
      invoice = { ...invoice, amountInCents: net }
      review = undefined
    }

    // 2. Numeração (alocada uma vez; reuso no retry).
    const allocation = await this.invoices.allocateDpsNumber(
      invoice.id,
      this.config.serie,
      (n) => this.config.buildDpsId(this.config.serie, n),
      claimToken,
    )
    if (!allocation) return
    const { dpsNumber, dpsId } = allocation
    // O Drizzle atualiza o banco e devolve a alocação, mas não muta o snapshot
    // reivindicado. Materializamos a nova revisão para todos os consumidores
    // síncronos (em especial o fallback estruturado do DANFSe).
    const allocatedInvoice: Invoice = {
      ...invoice,
      dpsSeries: invoice.dpsSeries ?? this.config.serie,
      dpsNumber,
      dpsId,
    }

    // 3. Competência = HOJE em BRT, na MESMA base/margem do dhEmi (dps-builder):
    // sem isso, na virada da meia-noite dCompet podia ficar 1 dia à frente do
    // dhEmi (que subtrai 60s de folga de clock skew) → rejeição da Sefin.
    const competenceDate = invoice.competenceDate ?? dCompetBRT()

    await this.invoices.appendEvent(invoice.id, 'EMIT_ATTEMPT', 'system', {
      attempt: invoice.attempts,
      dpsNumber: String(dpsNumber),
    })

    // Substituição: a DPS nova referencia a chave da ORIGINAL no grupo `subst`
    // (o sistema nacional cancela a original por substituição automaticamente).
    let substituicao: { chaveOriginal: string; cMotivo: '99'; xMotivo: string } | undefined
    if (invoice.substitutesId) {
      const original = await this.invoices.findById(invoice.substitutesId)
      if (!original?.accessKey) {
        const failed = await this.invoices.markFailed(
          invoice.id,
          `nota original ${invoice.substitutesId} sem chave de acesso (não dá para substituir)`,
          claimToken,
        )
        if (failed) {
          await this.invoices.appendEvent(invoice.id, 'EMIT_FAILED', 'system', {
            reason: 'SUBSTITUTED_ORIGINAL_WITHOUT_KEY',
          })
        }
        return
      }
      substituicao = {
        chaveOriginal: original.accessKey,
        cMotivo: '99',
        xMotivo: 'Substituição para correção de dados da nota',
      }
    }

    let preparedXml = invoice.dpsXml
    let result: Awaited<ReturnType<SefinNacionalGateway['emitDps']>>
    try {
      result = await this.sefin.emitDps(
        {
          dpsId,
          dpsNumber,
          serie: allocatedInvoice.dpsSeries!,
          competenceDate,
          tomador: { cpf: invoice.customer.document, nome: invoice.customer.name },
          valor: centsToReais(invoice.amountInCents),
          descricao: invoice.serviceDescription,
          substituicao,
        },
        {
          preparedXml: invoice.dpsXml ?? undefined,
          beforeSend: async (xml) => {
            const frozen = await this.invoices.freezeDpsPayload(
              invoice.id,
              xml,
              competenceDate,
              claimToken,
            )
            if (frozen) preparedXml = xml
            return frozen
          },
        },
      )
      if (!preparedXml) throw new Error('Gateway did not persist the original signed DPS')
    } catch (error) {
      await this.backoffOrFail(invoice, claimToken, `Sefin indisponível: ${msg(error)}`)
      return
    }

    if (result.kind === 'rejected') {
      // A Sefin pode ecoar o CPF do tomador na descrição (ex. E0207) — redige
      // sequências longas de dígitos antes de persistir/logar (vai p/ o Sentry).
      const errors = redactDocuments(result.errors)
      const detail = errors.map((e) => `${e.code}: ${e.message}`).join(' | ')
      const failed = await this.invoices.markFailed(invoice.id, detail, claimToken)
      if (failed) {
        await this.invoices.appendEvent(invoice.id, 'EMIT_FAILED', 'system', { errors })
        this.logger.error('fiscal.emit_rejected', { invoiceId: invoice.id, errors })
      }
      return
    }

    if (result.kind === 'duplicate') {
      // Resposta perdida num envio anterior: o gateway JÁ resolveu a chave na
      // consulta do Id da DPS (sem 2ª consulta aqui).
      await this.finishEmission(allocatedInvoice, claimToken, {
        accessKey: result.accessKey,
        nfseXml: '',
        dpsXml: preparedXml,
        competenceDate,
        recovered: true,
        partialReconciliation: review,
      })
      return
    }

    await this.finishEmission(allocatedInvoice, claimToken, {
      accessKey: result.accessKey,
      nfseXml: result.nfseXml,
      dpsXml: preparedXml,
      competenceDate,
      recovered: false,
      partialReconciliation: review,
    })
  }

  async retryDelivery(invoiceId: string, claimToken: string): Promise<InvoiceDeliveryResult> {
    const invoice = await this.invoices.findById(invoiceId)
    if (!invoice) return { complete: true }
    if (invoice.status !== 'EMITTED' || invoice.claimToken !== claimToken) return { complete: true }
    if (!invoice.dpsXml || !invoice.competenceDate)
      return { complete: false, error: 'DPS_PAYLOAD_RECONCILIATION_REQUIRED' }
    if (!invoice.accessKey || !invoice.pdfToken) {
      return { complete: false, error: 'nota emitida sem chave de acesso ou pdfToken' }
    }

    // Aqui o invoice é FRESCO (findById acima) — os campos "frescos" saem dele.
    const result = await this.deliverInvoiceArtifacts(
      invoice,
      {
        accessKey: invoice.accessKey,
        pdfToken: invoice.pdfToken,
        nfseXml: invoice.nfseXml,
        competenceDate: invoice.competenceDate,
        emittedAt: invoice.emittedAt,
      },
      claimToken,
    )
    if (result.complete) await this.invoices.markDeliveryComplete(invoice.id, claimToken)
    return result
  }

  private async finishEmission(
    invoice: Invoice,
    claimToken: string,
    data: {
      accessKey: string
      nfseXml: string
      dpsXml: string
      competenceDate: string | null
      recovered: boolean
      partialReconciliation?: InvoiceEmissionData['partialReconciliation']
    },
  ): Promise<void> {
    const pdfToken = randomBytes(32).toString('hex')
    const emitData = {
      dpsXml: data.dpsXml,
      nfseXml: data.nfseXml,
      accessKey: data.accessKey,
      competenceDate: data.competenceDate,
      pdfToken,
      partialReconciliation: data.partialReconciliation,
    }
    // Substituição: gravar a emissão da substituta E marcar a original SUBSTITUTED
    // numa ÚNICA transação (atomicidade — um crash entre as duas escritas deixava
    // a original presa EMITTED p/ sempre).
    let recorded: boolean
    let originalSubstituted = false
    let substituteCancelPending = false
    if (invoice.substitutesId) {
      const res = await this.invoices.markEmittedAsSubstitute(
        invoice.id,
        emitData,
        invoice.substitutesId,
        claimToken,
      )
      recorded = res.recorded
      originalSubstituted = res.originalSubstituted
      substituteCancelPending = res.substituteCancelPending
    } else {
      recorded = await this.invoices.markEmitted(invoice.id, emitData, claimToken)
    }
    if (!recorded) {
      // A NFS-e foi autorizada na Sefin, mas o status mudou no meio (corrida):
      // jamais perder a chave de uma nota REAL.
      await this.reconcileRacedEmission(invoice, data, pdfToken)
      return
    }
    await this.invoices.appendEvent(invoice.id, 'EMITTED', 'system', {
      accessKey: data.accessKey,
      recovered: data.recovered,
    })
    this.logger.info('fiscal.invoice_emitted', { invoiceId: invoice.id, accessKey: data.accessKey })
    if (data.partialReconciliation)
      this.logger.error('fiscal.partial_refund_after_emission', {
        invoiceId: invoice.id,
        ...data.partialReconciliation,
      })

    // Substituição: a original vira SUBSTITUTED na MESMA transação acima.
    if (invoice.substitutesId) {
      if (originalSubstituted) {
        await this.invoices.appendEvent(invoice.substitutesId, 'SUBSTITUTED', 'system', {
          substituteId: invoice.id,
        })
      } else if (substituteCancelPending) {
        // O estorno venceu a corrida com a substituição. A transação do
        // repositório gravou a NFS-e real e já moveu a substituta para
        // CANCEL_PENDING; não entrega PDF/e-mail de uma venda reembolsada.
        await this.invoices.appendEvent(invoice.id, 'EMITTED_THEN_CANCEL_PENDING', 'system', {
          accessKey: data.accessKey,
          racedFrom: 'SUBSTITUTE_REFUND',
        })
        this.logger.error('fiscal.substitute_emitted_after_refund', {
          invoiceId: invoice.id,
          originalId: invoice.substitutesId,
          accessKey: data.accessKey,
        })
        return
      } else {
        // A original já tinha saído de EMITTED (ex.: um estorno a moveu p/
        // CANCEL_PENDING entre o agendamento da substituta e esta gravação). NÃO
        // sobrescrevemos o cancelamento — a substituta virou nota REAL e, se a
        // venda foi estornada, precisa de cancelamento próprio (ação manual /
        // o handler de estorno trata as ATIVAS do pagamento). Sinal alertável:
        this.logger.error('fiscal.substitute_original_not_emitted', {
          invoiceId: invoice.id,
          originalId: invoice.substitutesId,
          accessKey: data.accessKey,
        })
        await this.invoices.appendEvent(invoice.id, 'SUBSTITUTE_ORIGINAL_NOT_EMITTED', 'system', {
          originalId: invoice.substitutesId,
        })
      }
    }

    // ⚠️ `invoice` aqui é o objeto REIVINDICADO (pré-markEmitted): nfseXml/
    // emittedAt/competenceDate são null NELE — os valores recém-autorizados vão
    // explícitos (sem isso a 1ª geração do DANFSe cairia no fallback, achado do
    // review do plano).
    if (!data.dpsXml || !data.competenceDate) {
      await this.invoices.releaseDeliveryRetry(
        invoice.id,
        new Date(Date.now() + 15 * 60_000),
        'DPS_PAYLOAD_RECONCILIATION_REQUIRED',
        claimToken,
      )
      return
    }
    const delivery = await this.deliverInvoiceArtifacts(
      invoice,
      {
        accessKey: data.accessKey,
        pdfToken,
        nfseXml: data.nfseXml,
        competenceDate: data.competenceDate,
        emittedAt: new Date(),
      },
      claimToken,
    )
    if (!delivery.complete && delivery.error) {
      await this.invoices.releaseDeliveryRetry(
        invoice.id,
        new Date(Date.now() + 15 * 60_000),
        delivery.error,
        claimToken,
      )
    } else if (delivery.complete) {
      await this.invoices.markDeliveryComplete(invoice.id, claimToken)
    }
  }

  /**
   * Pós-emissão recuperável: DANFSe e e-mail precisam ser reexecutáveis sem
   * reemitir a DPS. O worker chama este método para notas EMITTED com pdf/email
   * pendentes. O DANFSe é GERADO LOCALMENTE (NT 008/2026 — a API do governo foi
   * desligada): determinístico, sem rede; o try/catch fica como proteção contra
   * bug ambiental (o renderer é TOTAL sobre os dados e não lança por conteúdo).
   */
  private async deliverInvoiceArtifacts(
    invoice: Invoice,
    fresh: {
      accessKey: string
      pdfToken: string
      nfseXml: string | null
      competenceDate: string | null
      emittedAt: Date | null
    },
    claimToken: string,
  ): Promise<InvoiceDeliveryResult> {
    const accessKey = fresh.accessKey
    let pdfStored = invoice.pdfStoredAt !== null
    try {
      if (!pdfStored) {
        const pdf = await this.danfse.render({
          invoice,
          accessKey,
          nfseXml: fresh.nfseXml,
          competenceDate: fresh.competenceDate,
          emittedAt: fresh.emittedAt,
        })
        const stored = await this.invoices.storePdf(invoice.id, pdf, claimToken)
        if (!stored) return { complete: false, error: 'claim de entrega perdido' }
        await this.invoices.appendEvent(invoice.id, 'PDF_STORED', 'system', { bytes: pdf.length })
        pdfStored = true
      }
    } catch (error) {
      this.logger.error('fiscal.danfse_render_failed', { invoiceId: invoice.id, error: msg(error) })
      return { complete: false, error: `geração do DANFSe falhou: ${msg(error)}` }
    }

    // E-mail ao comprador (best-effort, dedupado no messaging por nfse-<id>):
    // só com o PDF armazenado — o anexo é a capability-URL deste serviço.
    if (pdfStored && invoice.customer.email && !invoice.emailSentAt) {
      try {
        const dispatched = await this.messaging.sendInvoiceEmail({
          idempotencyKey: `nfse-${invoice.id}`,
          recipient: { name: invoice.customer.name || 'Cliente', email: invoice.customer.email },
          variables: {
            nome: invoice.customer.name,
            produto: invoice.serviceDescription,
            valor: formatBrl(invoice.amountInCents),
            chave: accessKey,
          },
          attachments: [
            {
              filename: 'nota-fiscal.pdf',
              url: `${this.config.selfUrl}/fiscal/files/${fresh.pdfToken}.pdf`,
              contentType: 'application/pdf',
            },
          ],
        })
        // Só marca "enviado" se o e-mail foi REALMENTE despachado — o cliente no-op
        // (sem gateway) retorna false e NÃO deixa emailSentAt fantasma no admin.
        if (dispatched) {
          const marked = await this.invoices.markEmailSent(invoice.id, claimToken)
          if (!marked) return { complete: false, error: 'claim de entrega perdido' }
          await this.invoices.appendEvent(invoice.id, 'EMAIL_QUEUED', 'system', {})
        }
      } catch (error) {
        this.logger.error('fiscal.invoice_email_failed', {
          invoiceId: invoice.id,
          error: msg(error),
        })
        return { complete: false, error: `e-mail da nota falhou: ${msg(error)}` }
      }
    }

    return { complete: true }
  }

  /**
   * `markEmitted` não casou (0 linhas): entre a emissão CONFIRMADA na Sefin e a
   * gravação, uma corrida mudou o status. A NFS-e REAL existe — nunca perder a
   * chave nem deixar nota de venda estornada sem cancelar:
   *  - já EMITTED (outra réplica gravou) → idempotente, nada a fazer;
   *  - SKIPPED (estorno correu junto) → grava a emissão e encaminha p/ cancelamento;
   *  - qualquer outro estado → ERROR alertável com a chave (ação manual).
   */
  private async reconcileRacedEmission(
    invoice: Invoice,
    data: { dpsXml: string; nfseXml: string; accessKey: string; competenceDate: string | null },
    pdfToken: string,
  ): Promise<void> {
    const current = await this.invoices.findById(invoice.id)
    if (current?.status === 'EMITTED') {
      this.logger.info('fiscal.emit_already_recorded', {
        invoiceId: invoice.id,
        accessKey: data.accessKey,
      })
      return
    }
    if (current?.status === 'SKIPPED') {
      await this.invoices.forceCancelAfterRacedEmission(
        invoice.id,
        { ...data, pdfToken },
        'Pagamento reembolsado durante a emissão',
      )
      await this.invoices.appendEvent(invoice.id, 'EMITTED_THEN_CANCEL_PENDING', 'system', {
        accessKey: data.accessKey,
        racedFrom: 'SKIPPED',
      })
      this.logger.error('fiscal.emitted_after_skip', {
        invoiceId: invoice.id,
        accessKey: data.accessKey,
      })
      return
    }
    this.logger.error('fiscal.emit_recording_lost_race', {
      invoiceId: invoice.id,
      accessKey: data.accessKey,
      status: current?.status ?? 'NOT_FOUND',
    })
  }

  /** Backoff exponencial (1min × 2^attempts, teto 6h) ou FAILED se esgotou. */
  private async holdUnknownDps(invoice: Invoice, claimToken: string) {
    const held = await this.invoices.markFailed(
      invoice.id,
      'DPS_PAYLOAD_RECONCILIATION_REQUIRED: prior allocation has no durable XML/authorization proof; never rebuild or resend',
      claimToken,
    )
    if (held)
      await this.invoices.appendEvent(invoice.id, 'DPS_PAYLOAD_RECONCILIATION_REQUIRED', 'system', {
        dpsId: invoice.dpsId,
        reason: 'Legacy or incomplete allocation requires protected manual reconciliation',
      })
  }

  private async backoffOrFail(invoice: Invoice, claimToken: string, reason: string): Promise<void> {
    if (invoice.attempts >= this.config.maxAttempts) {
      const failed = await this.invoices.markFailed(
        invoice.id,
        `tentativas esgotadas: ${reason}`,
        claimToken,
      )
      if (failed) {
        await this.invoices.appendEvent(invoice.id, 'EMIT_FAILED', 'system', {
          reason,
          final: true,
        })
        this.logger.error('fiscal.emit_exhausted', { invoiceId: invoice.id, reason })
      }
      return
    }
    const delayMs = Math.min(60_000 * 2 ** invoice.attempts, 6 * 3600_000)
    const released = await this.invoices.releaseForRetry(
      invoice.id,
      new Date(Date.now() + delayMs),
      reason,
      claimToken,
    )
    if (released) {
      this.logger.warn('fiscal.emit_retry_scheduled', {
        invoiceId: invoice.id,
        attempt: invoice.attempts,
        delayMs,
        reason,
      })
    }
  }
}

function msg(error: unknown): string {
  return redactSensitiveText(error instanceof Error ? error.message : String(error))
}
