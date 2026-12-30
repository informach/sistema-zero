import type { WhatsAppInstance } from '../../domain/lane/whatsapp-instance.aggregate'
import type { Message, MessageAttachment } from '../../domain/message/message.aggregate'
import type { AttachmentFetcher } from '../../domain/ports/attachment-fetcher.port'
import type { Clock } from '../../domain/ports/clock.port'
import type { EmailAttachment, EmailGateway } from '../../domain/ports/email-gateway.port'
import type { MessageRepository } from '../../domain/ports/message-repository.port'
import { ProviderSendError } from '../../domain/ports/provider-error'
import type { Rng } from '../../domain/ports/rng.port'
import type { SenderRepository } from '../../domain/ports/sender-repository.port'
import type { SuppressionRepository } from '../../domain/ports/suppression-repository.port'
import type { WhatsAppInstanceRepository } from '../../domain/ports/whatsapp-instance-repository.port'
import {
  type BackoffConfig,
  computeNextLaneState,
  computeRetryAt,
  type PacingConfig,
} from '../../domain/services/pacing'
import type { Logger } from '../logging/logger'

export interface SendWorkerConfig {
  intervalMs: number
  /** Taxa sustentada de e-mails por segundo (token bucket). */
  emailRatePerSec: number
  /** Capacidade do bucket de e-mail (rajada máxima ≈ taxa/seg × intervalo). */
  emailBatchSize: number
  /** Máximo de envios de WhatsApp por tick. */
  whatsappBatchSize: number
  /**
   * Quanto uma mensagem de WhatsApp pode esperar na fila, contado da hora em que ficou devida.
   * Passou disso, ela vira FAILED (`STALE_QUEUE`) sem chamar a Evolution: com o número fora do ar
   * por dias (13/10 a 10/12/2026), a reconexão mandaria de uma vez boas-vindas velhas, com link de
   * senha vencido ou já usado. O e-mail da mesma mensagem já saiu na hora.
   */
  whatsappMaxQueueAgeMs: number
  /** Reserva (lease) da lane entre o claim e a confirmação do envio (ms). */
  laneLeaseMs: number
  /** Lease do claim de MENSAGEM (reaper de SENDING preso — ver repositório). */
  claimLeaseMs: number
  pacing: PacingConfig
  retry: BackoffConfig
  /** Janela do "digitando" (delay) antes de enviar no WhatsApp. */
  typingMinMs: number
  typingMaxMs: number
}

export interface SendWorkerDeps {
  messages: MessageRepository
  instances: WhatsAppInstanceRepository
  senders: SenderRepository
  suppressions: SuppressionRepository
  emailGateway: EmailGateway
  /** Busca o conteúdo dos anexos por URL no momento do envio (e-mail). */
  attachmentFetcher: AttachmentFetcher
  whatsappGateway: WhatsAppGatewayLike
  clock: Clock
  rng: Rng
  logger: Logger
  config: SendWorkerConfig
}

// Evita import cíclico de tipos; apenas a forma usada.
interface WhatsAppGatewayLike {
  sendText(input: {
    instanceName: string
    phoneNumber: string
    text: string
    typingDelayMs?: number
  }): Promise<{ providerMessageId: string | null }>
}

/**
 * Worker de envio: drena e-mails (throttle por lote/tick) e dirige as lanes de
 * WhatsApp (rotação + ritmo anti-ban via `pacing`). Acordado por `LISTEN/NOTIFY`;
 * o poll é a rede de segurança. Seguro com várias réplicas (claims `SKIP LOCKED`
 * + reserva de lane por lease). Relógio e RNG injetados → testável e determinístico.
 */
export class SendWorker {
  private timer: ReturnType<typeof setInterval> | null = null
  private running = false
  private wakePending = false
  private inFlight: Promise<void> | null = null

  constructor(private readonly deps: SendWorkerDeps) {}

  start(): void {
    if (this.timer) return
    this.timer = setInterval(() => this.wake(), this.deps.config.intervalMs)
    this.deps.logger.info('send.worker.started', { intervalMs: this.deps.config.intervalMs })
  }

  wake(): void {
    if (this.running) {
      this.wakePending = true
      return
    }
    this.inFlight = this.runUntilIdle()
  }

  private async runUntilIdle(): Promise<void> {
    do {
      this.wakePending = false
      await this.tick()
    } while (this.wakePending)
  }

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
      await this.processEmail()
      await this.processWhatsApp()
    } catch (error) {
      this.deps.logger.error('send.worker.tick_failed', {
        error: error instanceof Error ? error.message : String(error),
      })
    } finally {
      this.running = false
    }
  }

  // ── E-mail (token bucket: taxa sustentada + rajada limitada) ─────────────────
  // O bucket é necessário porque o LISTEN/NOTIFY dispara ticks back-to-back: um
  // limite "por tick" deixaria a taxa efetiva muito acima de EMAIL_RATE_PER_SEC
  // sob rajada de enfileiramento. Estado por réplica (N réplicas = N× a taxa).
  private emailTokens = 0
  private emailRefillAtMs: number | null = null

  private refillEmailTokens(now: Date): void {
    const nowMs = now.getTime()
    if (this.emailRefillAtMs === null) {
      this.emailTokens = this.deps.config.emailBatchSize
    } else {
      const elapsedMs = Math.max(0, nowMs - this.emailRefillAtMs)
      this.emailTokens = Math.min(
        this.deps.config.emailBatchSize,
        this.emailTokens + (elapsedMs / 1000) * this.deps.config.emailRatePerSec,
      )
    }
    this.emailRefillAtMs = nowMs
  }

  private async processEmail(): Promise<void> {
    const now = this.deps.clock.now()
    this.refillEmailTokens(now)
    const limit = Math.min(this.deps.config.emailBatchSize, Math.floor(this.emailTokens))
    if (limit < 1) return
    const batch = await this.deps.messages.claimDueEmail(limit, now, this.deps.config.claimLeaseMs)
    this.emailTokens -= batch.length
    for (const message of batch) {
      await this.sendEmail(message)
    }
  }

  private async sendEmail(message: Message): Promise<void> {
    try {
      await this.doSendEmail(message)
    } catch (error) {
      // Falha INESPERADA (ex.: conflito de versão com um webhook concorrente):
      // loga e segue o LOTE — a mensagem fica SENDING e o lease do claim a
      // devolve à fila (reaper). Uma mensagem nunca derruba as demais.
      this.deps.logger.error('send.email.message_failed', {
        messageId: message.id,
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  private async doSendEmail(message: Message): Promise<void> {
    const now = this.deps.clock.now()
    // Claim zumbi re-reivindicado além do teto (o claim incrementa attempts no
    // re-claim): falha em vez de re-enviar para sempre.
    if (message.state.attempts >= message.state.maxAttempts) {
      message.markFailed({ reason: 'Tentativas esgotadas (lease de claim vencido)', now })
      await this.deps.messages.update(message)
      return
    }
    const email = message.recipient.email
    if (email && (await this.deps.suppressions.isSuppressed('email', email))) {
      message.suppress({ reason: 'suppressed', now })
      await this.deps.messages.update(message)
      return
    }

    const sender = message.state.senderId
      ? await this.deps.senders.findById(message.state.senderId)
      : await this.deps.senders.findDefault()
    if (!sender?.enabled) {
      message.markFailed({ reason: 'Remetente de e-mail indisponível', code: 'NO_SENDER', now })
      await this.deps.messages.update(message)
      return
    }

    try {
      // Anexos por URL: materializa os bytes AGORA (falha de fetch cai no mesmo
      // caminho de retry/backoff de um erro do SendGrid — applySendError abaixo).
      const attachments =
        message.state.attachments.length > 0
          ? await this.fetchAttachments(message.state.attachments)
          : undefined
      const { providerMessageId } = await this.deps.emailGateway.sendEmail({
        to: email ?? '',
        toName: message.recipient.name,
        subject: message.state.renderedSubject ?? '',
        html: message.state.renderedBody,
        from: sender.state.fromEmail,
        fromName: sender.state.fromName,
        replyTo: sender.state.replyTo,
        ...(attachments ? { attachments } : {}),
      })
      message.markSent({ providerMessageId, sentAt: this.deps.clock.now() })
    } catch (error) {
      this.applySendError(message, error)
    }
    await this.deps.messages.update(message)
  }

  /** Busca cada anexo por URL e injeta o base64 (contentType: metadado > origem). */
  private async fetchAttachments(metas: readonly MessageAttachment[]): Promise<EmailAttachment[]> {
    return Promise.all(
      metas.map(async (meta) => {
        const fetched = await this.deps.attachmentFetcher.fetch(meta.url)
        return {
          filename: meta.filename,
          contentType: meta.contentType ?? fetched.contentType ?? 'application/octet-stream',
          contentBase64: fetched.contentBase64,
        }
      }),
    )
  }

  // ── WhatsApp (rotação entre lanes + ritmo anti-ban) ──────────────────────────
  private async processWhatsApp(): Promise<void> {
    let sent = 0
    while (sent < this.deps.config.whatsappBatchSize) {
      const now = this.deps.clock.now()
      // Evita reservar e liberar o número (dois UPDATEs) a cada tick sem trabalho.
      // Outra réplica ainda pode vencer o claim após a consulta.
      if (!(await this.deps.messages.hasDueWhatsApp(now))) break
      const lane = await this.deps.instances.reserveAvailableLane(
        now,
        this.deps.config.laneLeaseMs,
        this.deps.config.pacing,
      )
      if (!lane) break // nenhuma lane disponível (delay/descanso/cap/sem número)

      const message = await this.deps.messages.claimNextWhatsApp(
        this.deps.clock.now(),
        this.deps.config.claimLeaseMs,
      )
      if (!message) {
        // Sem trabalho: libera a reserva da lane e encerra.
        await this.deps.instances.delayLane(lane.id, this.deps.clock.now())
        break
      }
      await this.sendWhatsApp(lane, message)
      sent += 1
    }
  }

  private async sendWhatsApp(lane: WhatsAppInstance, message: Message): Promise<void> {
    try {
      await this.doSendWhatsApp(lane, message)
    } catch (error) {
      // Falha INESPERADA (ex.: conflito de versão): loga e segue — a mensagem fica
      // SENDING e o lease do claim a devolve à fila (reaper). Atrasa a lane para
      // não martelar o número em loop.
      this.deps.logger.error('send.whatsapp.message_failed', {
        messageId: message.id,
        laneId: lane.id,
        error: error instanceof Error ? error.message : String(error),
      })
      await this.deps.instances
        .delayLane(lane.id, new Date(this.deps.clock.now().getTime() + this.laneErrorDelay()))
        .catch(() => {})
    }
  }

  private laneErrorDelay(): number {
    return this.deps.rng.intBetween(
      this.deps.config.pacing.minDelayMs,
      this.deps.config.pacing.maxDelayMs,
    )
  }

  private async doSendWhatsApp(lane: WhatsAppInstance, message: Message): Promise<void> {
    const now = this.deps.clock.now()
    // Claim zumbi re-reivindicado além do teto: falha em vez de re-enviar p/ sempre.
    if (message.state.attempts >= message.state.maxAttempts) {
      message.markFailed({ reason: 'Tentativas esgotadas (lease de claim vencido)', now })
      await this.deps.messages.update(message)
      await this.deps.instances.delayLane(lane.id, this.deps.clock.now())
      return
    }
    // Fila parada (número desconectado): mensagem velha demais não sai atrasada.
    if (
      now.getTime() - message.state.scheduledAt.getTime() >
      this.deps.config.whatsappMaxQueueAgeMs
    ) {
      message.markFailed({
        reason: 'Ficou na fila além do prazo (WhatsApp fora do ar) e não foi enviada',
        code: 'STALE_QUEUE',
        now,
      })
      await this.deps.messages.update(message)
      await this.deps.instances.delayLane(lane.id, this.deps.clock.now())
      return
    }
    const phone = message.recipient.phone
    if (phone && (await this.deps.suppressions.isSuppressed('whatsapp', phone))) {
      message.suppress({ reason: 'suppressed', now })
      await this.deps.messages.update(message)
      await this.deps.instances.delayLane(lane.id, this.deps.clock.now())
      return
    }

    try {
      const typingDelayMs = this.deps.rng.intBetween(
        this.deps.config.typingMinMs,
        this.deps.config.typingMaxMs,
      )
      const { providerMessageId } = await this.deps.whatsappGateway.sendText({
        instanceName: lane.instanceName,
        phoneNumber: phone ?? '',
        text: message.state.renderedBody,
        typingDelayMs,
      })
      message.markSent({ providerMessageId, sentAt: this.deps.clock.now(), laneId: lane.id })
      await this.deps.messages.update(message)
      // Avança o ritmo da lane (conta cota + agenda o próximo envio com jitter/descanso).
      const update = computeNextLaneState(
        lane.snapshot(),
        this.deps.config.pacing,
        this.deps.clock.now(),
        this.deps.rng,
      )
      await this.deps.instances.applyLanePacing(lane.id, update)
    } catch (error) {
      this.applySendError(message, error)
      await this.deps.messages.update(message)
      // Falha NÃO conta cota, mas atrasa a lane (não martela um número com problema).
      await this.deps.instances.delayLane(
        lane.id,
        new Date(this.deps.clock.now().getTime() + this.laneErrorDelay()),
      )
    }
  }

  /** Falha permanente → FAILED; transitória → re-enfileira com backoff. */
  private applySendError(message: Message, error: unknown): void {
    const now = this.deps.clock.now()
    const reason = error instanceof Error ? error.message : String(error)
    const code = error instanceof ProviderSendError ? error.code : null
    const permanent = error instanceof ProviderSendError && error.permanent
    if (permanent) {
      message.markFailed({ reason, code, now })
      return
    }
    message.recordSendFailure({
      reason,
      code,
      now,
      nextAttemptAt: computeRetryAt(
        message.state.attempts,
        this.deps.config.retry,
        now,
        this.deps.rng,
      ),
    })
  }
}
