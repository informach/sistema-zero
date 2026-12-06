import type { Logger } from '@sistemazero/core/logging'
import { familiaLink } from '../../domain/familia-links'
import type { AuthGateway } from '../../domain/ports/auth-gateway.port'
import type { MessagingGateway } from '../../domain/ports/messaging-gateway.port'
import type { ScholarshipFamilyDirectory } from '../../domain/ports/scholarship-family-directory.port'
import type {
  ClaimedScholarshipNotification,
  ScholarshipRepository,
} from '../../domain/ports/scholarship-repository.port'

const BATCH = 100
const DELIVERY_BATCH = 20
const LEASE_MS = 60_000
/** Espera crescente entre tentativas: 1, 2, 4, 8... minutos, até seis horas. */
const MAX_BACKOFF_MS = 6 * 3_600_000
/** Avisos que só fazem sentido com a bolsa ativa; revogada ou encerrada, eles são descartados. */
const ACTIVE_ONLY = new Set(['awarded', 'expiring', 'renewed'])
/** Depois disso o aviso é abandonado com log de erro (sem conteúdo restrito). */
export const SCHOLARSHIP_NOTIFICATION_MAX_ATTEMPTS = 8

export const SCHOLARSHIP_TEMPLATES = {
  awarded: 'scholarship-awarded',
  expiring: 'scholarship-expiring',
  renewed: 'scholarship-renewed',
  ended: 'scholarship-ended',
} as const

function backoff(attempts: number) {
  return Math.min(MAX_BACKOFF_MS, 60_000 * 2 ** Math.max(0, attempts - 1))
}

function saoPauloDate(instant: Date) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(instant)
}

/**
 * Ciclo das bolsas: encerra períodos vencidos sem renovação (a fonte não é revogada; a decisão já
 * trata a vigência e a continuidade 30/90), enfileira o aviso de vencimento e entrega a saída.
 * O destinatário é o responsável principal da família (Auth); nada de justificativa no e-mail.
 */
export class ScholarshipCycleService {
  constructor(
    private readonly deps: {
      repository: ScholarshipRepository
      families: ScholarshipFamilyDirectory | undefined
      auth: Pick<AuthGateway, 'getAccountIdentities'> | undefined
      messaging: MessagingGateway | undefined
      clock: () => Date
      logger: Logger
      kidsUrl?: string
      /** O app Família (`COMMUNITY_URL`): o aviso da bolsa abre a Conta lá. */
      familiaUrl?: string
    },
  ) {}

  async runCycle() {
    const now = this.deps.clock()
    const ended = await this.deps.repository.endElapsed(now, BATCH)
    const expiring = await this.deps.repository.queueExpiring(now, BATCH)
    const delivered = await this.deliver()
    if (ended || expiring || delivered)
      this.deps.logger.info('scholarship.cycle', { ended, expiring, delivered })
  }

  /** Sem mensageria, Auth ou ponte familiar configurados, os avisos esperam na fila. */
  async deliver() {
    const { families, auth, messaging } = this.deps
    if (!families || !auth || !messaging) return 0
    const claimed = await this.deps.repository.claimNotifications(
      this.deps.clock(),
      DELIVERY_BATCH,
      LEASE_MS,
    )
    let sent = 0
    for (const item of claimed) if (await this.send(item, families, auth, messaging)) sent += 1
    return sent
  }

  private async skip(item: ClaimedScholarshipNotification, reason: string) {
    await this.deps.repository.settleNotification(item, { state: 'skipped' }, this.deps.clock())
    this.deps.logger.warn('scholarship.notification.skipped', { notificationId: item.id, reason })
    return false
  }

  private async send(
    item: ClaimedScholarshipNotification,
    families: ScholarshipFamilyDirectory,
    auth: Pick<AuthGateway, 'getAccountIdentities'>,
    messaging: MessagingGateway,
  ) {
    try {
      if (ACTIVE_ONLY.has(item.kind) && item.awardState !== 'active')
        return this.skip(item, 'award_not_active')
      if (item.kind === 'expiring' && item.periodIndex !== item.currentPeriodIndex)
        return this.skip(item, 'period_superseded')
      const records = await families.resolve(item.profileIds)
      // A guarda pode ter mudado: o aviso só vai ao responsável da família da concessão.
      if (records.some((record) => record.familyId !== item.familyId))
        return this.skip(item, 'family_changed')
      const principal = records.find(
        (record) => record.familyPrincipalUserId,
      )?.familyPrincipalUserId
      const [identity] = principal ? await auth.getAccountIdentities([principal]) : []
      if (!identity) return this.skip(item, 'no_recipient')
      const name = identity.firstName || 'família'
      await messaging.sendEmail({
        templateKey: SCHOLARSHIP_TEMPLATES[item.kind],
        recipient: { name, email: identity.email },
        variables: {
          nome: name,
          programa: item.programName,
          fim: saoPauloDate(item.periodEndsAt),
          renovacao: item.renewable
            ? 'A equipe ainda pode renovar a bolsa antes do fim.'
            : 'Esta bolsa não prevê renovação.',
          link: familiaLink(this.deps.familiaUrl, '/conta', {
            kidsUrl: this.deps.kidsUrl,
            path: '/pais/conta',
          }),
        },
        idempotencyKey: `scholarship:${item.id}`,
      })
      await this.deps.repository.settleNotification(item, { state: 'sent' }, this.deps.clock())
      return true
    } catch (error) {
      const now = this.deps.clock()
      const abandoned = item.attempts >= SCHOLARSHIP_NOTIFICATION_MAX_ATTEMPTS
      await this.deps.repository.settleNotification(
        item,
        abandoned
          ? { state: 'skipped' }
          : { state: 'retry', nextAttemptAt: new Date(now.getTime() + backoff(item.attempts)) },
        now,
      )
      this.deps.logger[abandoned ? 'error' : 'warn']('scholarship.notification.failed', {
        notificationId: item.id,
        attempts: item.attempts,
        abandoned,
        error: error instanceof Error ? error.name : 'unknown',
      })
      return false
    }
  }
}
