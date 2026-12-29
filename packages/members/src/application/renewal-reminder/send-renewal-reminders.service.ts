import { createHash } from 'node:crypto'
import { isCodePlanOfferSlug } from '@sistemazero/core/family-tier'
import type { Logger } from '@sistemazero/core/logging'
import { challengeAudience } from '../../domain/entitlement/challenge-courses'
import { familiaLink } from '../../domain/familia-links'
import type { AuthGateway } from '../../domain/ports/auth-gateway.port'
import type { ChallengeAnalyticsGateway } from '../../domain/ports/challenge-analytics-gateway.port'
import type { MessagingGateway } from '../../domain/ports/messaging-gateway.port'
import {
  type ExpiringTermEntitlement,
  expiresOnKey,
  type RenewalReminderRepository,
} from '../../domain/ports/renewal-reminder-repository.port'
import { accessEndedLink, familyPlansLink } from './send-access-ended-messages.service'

export interface RenewalReminderOptions {
  /** Janela: lembra quando faltam ≤ N dias p/ o vencimento (default 7). */
  daysBefore: number
  /** Teto de compras processadas por CICLO (o próximo continua o resto). */
  batchLimit?: number
  /** URL pública do FUNIL (base do link `/renovar?oferta=<slug>`). */
  funnelUrl: string
  /** URL pública do app Kids (Área dos pais nos avisos de vencimento do Desafio). */
  kidsUrl: string
  /** O app adulto (`COMMUNITY_URL`): os avisos de prazo do Desafio adulto levam a ele. */
  adultUrl?: string
}

const DEFAULT_BATCH_LIMIT = 200

/**
 * A chave pertence ao grupo comercial, não à primeira matrícula retornada.
 * Assim, se o envio ocorrer e o processo cair depois de marcar apenas parte das
 * matrículas, o retry continua sendo deduplicado pelo Messaging. O hash evita
 * expor ids internos no header e mantém a chave bem abaixo do limite de 200 chars.
 */
function lifecycleIdempotencyKey(
  templateKey: string,
  userId: string,
  offerSlug: string | null,
  expiresOn: string,
): string {
  const groupHash = createHash('sha256')
    .update(`${userId}\u0000${offerSlug ?? ''}\u0000${expiresOn}`)
    .digest('hex')
    .slice(0, 32)
  return `${templateKey}:${groupHash}`
}

/** `DD/MM/AAAA` a partir do vencimento (data UTC — a carência absorve o fuso). */
function ddmmyyyy(expiresAt: Date): string {
  const key = expiresOnKey(expiresAt)
  return `${key.slice(8, 10)}/${key.slice(5, 7)}/${key.slice(0, 4)}`
}

/**
 * O link do lembrete de renovação. O plano pelo código (lote 15) renova SÓ pela tela Planos do
 * Kids (a origem `family-plan` confere a elegibilidade); o `/renovar` do funil recusa essa oferta e
 * caía na home. As outras ofertas seguem no `/renovar?oferta=` de sempre.
 */
export function renewalLink(
  opts: Pick<RenewalReminderOptions, 'funnelUrl' | 'kidsUrl' | 'adultUrl'>,
  offerSlug: string | null,
): string {
  if (isCodePlanOfferSlug(offerSlug)) return familyPlansLink(opts.adultUrl, opts.kidsUrl)
  return offerSlug
    ? `${opts.funnelUrl}/renovar?oferta=${encodeURIComponent(offerSlug)}`
    : `${opts.funnelUrl}/renovar`
}

function ddmmyyyySaoPaulo(expiresAt: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(expiresAt)
}

/**
 * LEMBRETE DE RENOVAÇÃO do plano anual à vista (Pix/boleto): matrícula por
 * período vencendo em ≤ N dias → e-mail com o link `/renovar?oferta=<slug>` do
 * funil (renovar = nova compra = nova matrícula; ver grant do members).
 * Assinaturas recorrentes NÃO recebem (a Efí renova sozinha).
 *
 * Uma compra concede N matrículas (oferta com bônus) com o MESMO vencimento —
 * o ciclo agrupa por (usuário, oferta, vencimento) e envia UM e-mail por grupo,
 * marcando todas. Crash-safety: marca APÓS enviar; o dedupe do messaging
 * (idempotencyKey `renewal-reminder:<entitlementId>:<expiresOn>`) absorve o retry.
 */
export class SendRenewalRemindersService {
  constructor(
    private readonly reminders: RenewalReminderRepository,
    private readonly auth: AuthGateway,
    private readonly messaging: MessagingGateway,
    private readonly clock: () => Date,
    private readonly logger: Logger,
    private readonly opts: RenewalReminderOptions,
    private readonly analytics?: ChallengeAnalyticsGateway,
  ) {}

  async runCycle(): Promise<{ sent: number; skipped: number; failed: number }> {
    const now = this.clock()
    const to = new Date(now.getTime() + this.opts.daysBefore * 86_400_000)
    const rows = await this.reminders.listExpiringTermEntitlements(
      now,
      to,
      this.opts.batchLimit ?? DEFAULT_BATCH_LIMIT,
    )

    // Agrupa por (usuário, oferta, vencimento): 1 e-mail por COMPRA, não por item.
    const groups = new Map<string, ExpiringTermEntitlement[]>()
    for (const row of rows) {
      const key = `${row.userId}|${row.offerSlug ?? ''}|${expiresOnKey(row.expiresAt)}`
      const list = groups.get(key)
      if (list) list.push(row)
      else groups.set(key, [row])
    }

    let sent = 0
    let skipped = 0
    let failed = 0

    for (const group of groups.values()) {
      const first = group[0]
      if (!first) continue
      const expiresOn = expiresOnKey(first.expiresAt)
      try {
        const [identity] = await this.auth.getAccountIdentities([first.userId])
        // Conta sem e-mail (excluída/anonimizada) → marca e segue (nunca entrega).
        if (!identity) {
          for (const e of group) await this.reminders.markReminded(e.id, expiresOn, this.clock())
          skipped++
          continue
        }

        const nome = identity.firstName || 'Aluno(a)'
        const produto = first.productName ?? 'seu plano'
        const oferta = first.offerSlug
        const link = renewalLink(this.opts, oferta)

        await this.messaging.sendEmail({
          templateKey: 'renewal-reminder',
          recipient: { name: nome, email: identity.email },
          variables: { nome, produto, data: ddmmyyyy(first.expiresAt), link },
          idempotencyKey: lifecycleIdempotencyKey(
            'renewal-reminder',
            first.userId,
            first.offerSlug,
            expiresOn,
          ),
        })
        // Mark-AFTER-send (crash-safety) — todas as matrículas do grupo.
        for (const e of group) await this.reminders.markReminded(e.id, expiresOn, this.clock())
        sent++
      } catch (error) {
        failed++
        this.logger.warn('renewal_reminder.group_failed', {
          entitlementId: first.id,
          expiresOn,
          error: error instanceof Error ? error.message : String(error),
        })
      }
    }

    const fixedRows = await this.reminders.listFixedAccessLifecycleEntitlements(
      now,
      this.opts.batchLimit ?? DEFAULT_BATCH_LIMIT,
    )
    const fixedGroups = new Map<string, typeof fixedRows>()
    for (const row of fixedRows) {
      // O curso entra na chave: o template (Kids ou adulto) sai da primeira linha do grupo.
      const key = `${row.userId}|${row.offerSlug ?? ''}|${row.courseRef}|${expiresOnKey(row.expiresAt)}|${row.messageKind}`
      const list = fixedGroups.get(key)
      if (list) list.push(row)
      else fixedGroups.set(key, [row])
    }

    for (const group of fixedGroups.values()) {
      const first = group[0]
      if (!first) continue
      const expiresOn = expiresOnKey(first.expiresAt)
      try {
        const [identity] = await this.auth.getAccountIdentities([first.userId])
        if (!identity) {
          for (const entitlement of group) {
            await this.reminders.markLifecycleMessageSent(
              entitlement.id,
              expiresOn,
              entitlement.messageKind,
              this.clock(),
            )
          }
          skipped++
          continue
        }

        const adult = challengeAudience(first.courseRef) === 'adult'
        const nome = identity.firstName || (adult ? 'Aluno(a)' : 'Responsável')
        const expired = first.messageKind === 'expired'
        const baseKey = expired
          ? 'challenge-expired'
          : first.messageKind === 'expiry_3d'
            ? 'challenge-expiry-3d'
            : 'challenge-expiry-7d'
        const templateKey = adult ? `${baseKey}-adult` : baseKey
        // Kids: o aviso é do responsável. Faltando 7 dias ele mostra onde a criança parou (a
        // Família, de onde se abre o Progresso de cada filho); faltando 3, o Início da área
        // dos pais, onde o aviso de vencimento pede renovar. A fase em si abre no perfil da criança. Adulto (21/10/2026):
        // 7 dias leva ao Seu progresso, 3 dias ao curso e o fim à continuidade adulta.
        const link = adult
          ? expired
            ? accessEndedLink(this.opts.funnelUrl, 'adult', 'desafio-encerrado')
            : this.opts.adultUrl
              ? first.messageKind === 'expiry_7d'
                ? `${this.opts.adultUrl}/progresso`
                : `${this.opts.adultUrl}/cursos/${encodeURIComponent(first.courseRef)}`
              : null
          : expired
            ? `${this.opts.funnelUrl}/kids/comunidade-dos-criadores/oferta/continuar`
            : first.messageKind === 'expiry_7d'
              ? familiaLink(this.opts.adultUrl, '/minha-familia/criancas', {
                  kidsUrl: this.opts.kidsUrl,
                  path: '/pais/familia',
                })
              : familiaLink(this.opts.adultUrl, '/minha-familia', {
                  kidsUrl: this.opts.kidsUrl,
                  path: '/pais',
                })
        if (!link) {
          // Sem a URL do app adulto não há para onde levar; tenta de novo no próximo ciclo.
          skipped++
          this.logger.warn('renewal_reminder.adult_url_missing', {
            userId: first.userId,
            messageKind: first.messageKind,
          })
          continue
        }

        await this.messaging.sendEmail({
          templateKey,
          recipient: { name: nome, email: identity.email },
          variables: { nome, data: ddmmyyyySaoPaulo(first.expiresAt), link },
          idempotencyKey: lifecycleIdempotencyKey(
            templateKey,
            first.userId,
            first.offerSlug,
            expiresOn,
          ),
        })
        for (const entitlement of group) {
          await this.reminders.markLifecycleMessageSent(
            entitlement.id,
            expiresOn,
            entitlement.messageKind,
            this.clock(),
          )
        }
        if (this.analytics) {
          try {
            await this.analytics.publish([
              {
                buyerUserId: first.userId,
                eventName: expired ? 'challenge_expired' : 'expiry_reminder_sent',
                occurredAt: this.clock(),
              },
            ])
          } catch (error) {
            this.logger.warn('fixed_access_lifecycle.analytics_failed', {
              entitlementId: first.id,
              messageKind: first.messageKind,
              error: error instanceof Error ? error.message : String(error),
            })
          }
        }
        sent++
      } catch (error) {
        failed++
        this.logger.warn('fixed_access_lifecycle.group_failed', {
          entitlementId: first.id,
          expiresOn,
          messageKind: first.messageKind,
          error: error instanceof Error ? error.message : String(error),
        })
      }
    }

    if (sent > 0 || failed > 0) {
      this.logger.info('entitlement_lifecycle.cycle', { sent, skipped, failed })
    }
    return { sent, skipped, failed }
  }
}
