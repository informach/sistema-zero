import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import {
  type ApplyDeliveryStatusService,
  type StatusAction,
  WebhookMessagePendingError,
} from '../../../application/apply-delivery-status/apply-delivery-status.service'
import type { SetInstanceConnectionService } from '../../../application/instances/instance-admin.service'
import type { Clock } from '../../../domain/ports/clock.port'
import {
  SENDGRID_SIGNATURE_HEADER,
  SENDGRID_TIMESTAMP_HEADER,
  verifySendGridSignature,
} from '../../../infrastructure/gateways/sendgrid/sendgrid.webhook'
import {
  relaySignature,
  relayTimestamp,
  relayToStaging,
  signRelay,
} from '../../../infrastructure/gateways/sendgrid/staging-relay'
import type { Logger } from '../../../infrastructure/logging/logger'
import { safeEqual } from '../auth'
import { getRawBody } from '../raw-body'

export interface WebhooksRoutesDeps {
  applyStatus: ApplyDeliveryStatusService
  setConnection: SetInstanceConnectionService
  logger: Logger
  clock: Clock
  /** Chave pública (base64) do Signed Event Webhook do SendGrid. Ausente → não verifica (dev). */
  sendgridPublicKey: string | undefined
  environment?: string
  relaySecret?: string
  /** Segredo `?token=` exigido no webhook da Evolution. Ausente → não exige (dev). */
  webhookToken: string | undefined
  /** Janela (s) de tolerância do timestamp assinado do SendGrid (anti-replay). */
  timestampToleranceSeconds: number
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
}
function str(v: unknown): string | null {
  return typeof v === 'string' && v.length > 0 ? v : null
}

/**
 * Evento do SendGrid → ação normalizada. No evento `bounce`, o campo `type`
 * distingue `bounce` (HARD — permanente, suprime) de `blocked` (SOFT — caixa
 * cheia/greylisting, temporário: NÃO suprime; o destinatário pode voltar a
 * receber). Suprimir soft bounce baniria cliente pagante para sempre.
 */
function sendgridAction(eventType: string, event: Record<string, unknown>): StatusAction {
  switch (eventType) {
    case 'bounce':
      return str(event.type) === 'blocked' ? 'ignore' : 'suppress_bounce'
    case 'delivered':
      return 'delivered'
    case 'dropped':
      return 'suppress_bounce'
    case 'spamreport':
      return 'suppress_spam'
    case 'unsubscribe':
    case 'group_unsubscribe':
      return 'suppress_unsub'
    default:
      return 'ignore' // processed, deferred, open, click, etc.
  }
}

/** Status do WhatsApp (Baileys via Evolution) → ação. Aceita número ou string. */
function evolutionAction(status: unknown): StatusAction {
  const s = typeof status === 'number' ? status : String(status ?? '').toUpperCase()
  if (s === 3 || s === 'DELIVERY_ACK') return 'delivered'
  if (s === 4 || s === 5 || s === 'READ' || s === 'PLAYED') return 'read'
  return 'ignore'
}

export function webhooksRoutes(deps: WebhooksRoutesDeps) {
  return new Elysia()
    .post('/messaging/webhooks/sendgrid', async ({ request, body, set }) => {
      const relay = request.headers.has(relaySignature) || request.headers.has(relayTimestamp)
      if (relay) {
        const timestamp = request.headers.get(relayTimestamp) ?? ''
        const skew = Math.abs(deps.clock.now().getTime() / 1000 - Number(timestamp))
        if (
          deps.environment !== 'staging' ||
          !deps.relaySecret ||
          !/^\d+$/.test(timestamp) ||
          skew > deps.timestampToleranceSeconds ||
          !safeEqual(
            request.headers.get(relaySignature) ?? '',
            signRelay(deps.relaySecret, timestamp, getRawBody(request)),
          ) ||
          !Array.isArray(body) ||
          !body.every((ev) => asRecord(ev).sz_environment === 'staging')
        )
          throw new UnauthorizedError('Repasse do SendGrid inválido')
      } else if (deps.sendgridPublicKey) {
        const timestamp = request.headers.get(SENDGRID_TIMESTAMP_HEADER) ?? ''
        const ok = verifySendGridSignature({
          publicKeyBase64: deps.sendgridPublicKey,
          payload: getRawBody(request),
          signature: request.headers.get(SENDGRID_SIGNATURE_HEADER) ?? '',
          timestamp,
        })
        if (!ok) throw new UnauthorizedError('Assinatura do webhook inválida')
        // Anti-replay: o timestamp está DENTRO da assinatura — fora da janela de
        // tolerância, um payload antigo capturado não pode ser reapresentado.
        const skewSeconds = Math.abs(deps.clock.now().getTime() / 1000 - Number(timestamp))
        if (!Number.isFinite(skewSeconds) || skewSeconds > deps.timestampToleranceSeconds) {
          throw new UnauthorizedError('Timestamp do webhook fora da janela de tolerância')
        }
      }

      const events = Array.isArray(body) ? body : []
      const staging: Record<string, unknown>[] = []
      let pending: WebhookMessagePendingError | undefined
      let invalidEnvironment = false
      let processed = 0
      for (const raw of events) {
        const ev = asRecord(raw)
        // Sem marca: preservar a busca local dos envios antigos, sem sondar o outro banco.
        if (ev.sz_environment !== undefined && ev.sz_environment !== deps.environment) {
          if (
            deps.environment === 'production' &&
            ev.sz_environment === 'staging' &&
            deps.sendgridPublicKey
          ) {
            staging.push(ev)
          } else {
            invalidEnvironment = true
          }
          continue
        }
        const eventType = str(ev.event) ?? 'unknown'
        // sg_message_id no webhook = <X-Message-Id>.<sufixo>; casamos pela base.
        const base = str(ev.sg_message_id)?.split('.')[0] ?? null
        const ts = typeof ev.timestamp === 'number' ? ev.timestamp : null
        try {
          await deps.applyStatus.execute({
            provider: 'sendgrid',
            providerEventId: str(ev.sg_event_id) ?? `${base}:${eventType}:${ts ?? ''}`,
            eventType,
            providerMessageId: base,
            action: sendgridAction(eventType, ev),
            occurredAt: ts ? new Date(ts * 1000) : deps.clock.now(),
            payload: ev,
          })
          processed += 1
        } catch (error) {
          // Um id ainda não persistido não deve bloquear o restante do lote.
          if (!(error instanceof WebhookMessagePendingError)) throw error
          pending = error
        }
      }
      if (
        staging.length &&
        (!deps.relaySecret || !(await relayToStaging(staging, deps.relaySecret, deps.clock.now())))
      ) {
        deps.logger.warn('sendgrid.staging_relay_pending', { count: staging.length })
        set.status = 503
        return { ok: false, processed }
      }
      if (pending) throw pending
      if (invalidEnvironment) {
        set.status = 400
        return { ok: false, processed }
      }
      return relay
        ? { ok: true, relayed: processed }
        : { ok: true, processed: processed + staging.length }
    })
    .post('/messaging/webhooks/evolution', async ({ body, query, headers, set }) => {
      // Header preferido (não aparece em logs de acesso/proxies); query mantido
      // porque a Evolution não suporta header custom no webhook registrado.
      const provided = headers['x-webhook-token'] ?? query.token ?? ''
      if (deps.webhookToken && !safeEqual(provided, deps.webhookToken)) {
        throw new UnauthorizedError('Token de webhook inválido')
      }
      const payload = asRecord(body)
      const event = String(payload.event ?? '')
        .toLowerCase()
        .replace(/_/g, '.')

      if (event.includes('connection.update')) {
        const data = asRecord(payload.data)
        const instanceName = str(payload.instance) ?? str(data.instance)
        const state = str(data.state) ?? str(asRecord(data.connection).state)
        // Detalhe cru p/ o alerta de queda (ex.: "state=close reason=401").
        const reason = data.statusReason
        const detail =
          [state ? `state=${state}` : null, reason != null ? `reason=${String(reason)}` : null]
            .filter(Boolean)
            .join(' ') || undefined
        if (instanceName) await deps.setConnection.execute(instanceName, state === 'open', detail)
        set.status = 200
        return { ok: true }
      }

      if (event.includes('messages.update')) {
        const rawData = payload.data
        const items = Array.isArray(rawData) ? rawData : [rawData]
        let processed = 0
        for (const item of items) {
          const d = asRecord(item)
          const key = asRecord(d.key)
          // A Evolution também avisa quando o aparelho lê mensagens recebidas.
          // Só os envios da instância podem ter um comprovante nosso.
          if ((key.fromMe ?? d.fromMe) === false) continue
          const keyId = str(key.id) ?? str(d.keyId)
          const status = d.status ?? asRecord(d.update).status
          if (!keyId) continue
          await deps.applyStatus.execute({
            provider: 'evolution',
            providerEventId: `${keyId}:${String(status)}`,
            eventType: `messages.update:${String(status)}`,
            providerMessageId: keyId,
            action: evolutionAction(status),
            occurredAt: deps.clock.now(),
            payload: d,
          })
          processed += 1
        }
        set.status = 200
        return { ok: true, processed }
      }

      set.status = 200
      return { ok: true, ignored: event }
    })
}
