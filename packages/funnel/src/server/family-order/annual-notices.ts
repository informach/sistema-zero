import { FAMILY_SUBSCRIPTION_RULES, familyAnnualNoticeDue } from '@sistemazero/core/family-commerce'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { z } from 'zod'
import type { GatewayClient, SendMessageInput } from '../../lib/gateway-client'
import { saoPauloHour } from '../plan-change-cycle'

/**
 * Avisos do plano de 12 meses (proposta Família, "Plano de 12 meses: aviso 30 e 7 dias antes do
 * fim, com novo aceite para renovar"). O funil é dono do pedido, de quem comprou (quem dá o novo
 * aceite) e da renovação paga; o Members, do período entregue (gravado na operação de entrega).
 */
export const ANNUAL_RENEWAL_TEMPLATE = 'family-annual-renewal-notice'
/** Uma volta a cada 10 minutos por processo; o envio é idempotente no Messaging. */
const INTERVAL_MS = 10 * 60_000
/** Os avisos saem entre 8 h e 21 h de São Paulo. */
const FIRST_HOUR = 8
const LAST_HOUR = 21
const BATCH = 200
const DAY_MS = 86_400_000

export type AnnualNoticeCandidate = Readonly<{
  orderId: string
  componentId: string
  accountId: string
  periodEnd: string
  sentDays: readonly number[]
}>

export type AnnualNoticeClaim = AnnualNoticeCandidate &
  Readonly<{
    noticeDays: number
    leaseToken: string
    leaseUntil: string
    attempt: number
  }>
export type AnnualNoticeOutcome =
  | 'sent'
  | 'recipient_missing'
  | 'contacts_unavailable'
  | 'delivery_failed'
  | 'stale_due'
export type AnnualNoticeFinish =
  | Readonly<{ outcome: 'sent'; at: Date }>
  | Readonly<{ outcome: Exclude<AnnualNoticeOutcome, 'sent'>; at: Date; retryAt: Date }>
export type AnnualNoticeStore = Readonly<{
  /** Leitura da fila elegível; não aceita envio nem cria uma tentativa. */
  candidates(
    input: Readonly<{ now: Date; until: Date; limit: number }>,
  ): Promise<readonly AnnualNoticeCandidate[]>
  claim(
    input: Readonly<{ now: Date; until: Date; limit: number; leaseMs: number }>,
  ): Promise<readonly AnnualNoticeClaim[]>
  /** Revalida base e claim originais após RPC; não renova nem aceita envio. Falha não é ausência. */
  current(claim: AnnualNoticeClaim, now: Date): Promise<boolean>
  finish(claim: AnnualNoticeClaim, result: AnnualNoticeFinish): Promise<boolean>
}>

export type AnnualNoticeRecipient = Readonly<{ email: string; firstName: string }>

export type AnnualNoticeDeps = Readonly<{
  store: AnnualNoticeStore
  recipients(accountIds: readonly string[]): Promise<ReadonlyMap<string, AnnualNoticeRecipient>>
  send(input: SendMessageInput, idempotencyKey: string): Promise<boolean>
  /** A conta no app Família (`COMMUNITY_URL/conta`), onde a família renova. */
  accountUrl: string
  clock(): Date
  log(message: string, meta?: Record<string, unknown>): void
}>

/** `DD/MM/AAAA` do dia de São Paulo em que o período termina. */
function endDay(periodEnd: string): string {
  const [year, month, day] = saoPauloDayKey(new Date(periodEnd)).split('-')
  return `${day}/${month}/${year}`
}

export function createAnnualRenewalNotices(deps: AnnualNoticeDeps): () => Promise<number> {
  let lastRun = Number.NEGATIVE_INFINITY
  const window = Math.max(...FAMILY_SUBSCRIPTION_RULES.annualNoticeDays)
  return async function run() {
    const now = deps.clock()
    const hour = saoPauloHour(now)
    if (now.getTime() - lastRun < INTERVAL_MS || hour < FIRST_HOUR || hour >= LAST_HOUR) return 0
    lastRun = now.getTime()
    const claims = await deps.store.claim({
      now,
      until: new Date(now.getTime() + (window + 1) * DAY_MS),
      limit: BATCH,
      leaseMs: 5 * 60_000,
    })
    if (!claims.length) return 0
    const defer = async (
      item: AnnualNoticeClaim,
      outcome: Exclude<AnnualNoticeOutcome, 'sent'>,
    ) => {
      const at = deps.clock()
      return deps.store.finish(item, { outcome, at, retryAt: new Date(at.getTime() + INTERVAL_MS) })
    }
    let recipients: ReadonlyMap<string, AnnualNoticeRecipient>
    try {
      recipients = await deps.recipients([...new Set(claims.map((item) => item.accountId))])
    } catch (error) {
      for (const item of claims) await defer(item, 'contacts_unavailable')
      deps.log('family_order.annual_notice_contacts_unavailable', { count: claims.length })
      throw error
    }
    let sent = 0
    for (const item of claims) {
      const at = deps.clock(),
        meta = { orderId: item.orderId, componentId: item.componentId, days: item.noticeDays }
      if (!Number.isFinite(at.getTime()) || at.getTime() >= Date.parse(item.leaseUntil)) {
        deps.log('family_order.annual_notice_lease_expired', meta)
        continue
      }
      // O prazo de 7 dias não herda uma tentativa falhada de 30; aviso velho não sai atrasado.
      if (
        familyAnnualNoticeDue({ periodEnd: item.periodEnd, now: at, sent: item.sentDays }) !==
        item.noticeDays
      ) {
        await defer(item, 'stale_due')
        continue
      }
      const to = recipients.get(item.accountId)
      if (!to) {
        await defer(item, 'recipient_missing')
        deps.log('family_order.annual_notice_without_recipient', meta)
        continue
      }
      // A saída pode ter ocorrido durante a consulta de contatos. Leitura pontual, sem
      // HTTP sob locks nem renovação: token/tentativa/período/lease continuam os capturados.
      if (!(await deps.store.current(item, at))) {
        await defer(item, 'stale_due')
        continue
      }
      const beforeSend = deps.clock()
      if (
        !Number.isFinite(beforeSend.getTime()) ||
        beforeSend.getTime() < at.getTime() ||
        beforeSend.getTime() >= Date.parse(item.leaseUntil)
      ) {
        deps.log('family_order.annual_notice_lease_expired', meta)
        continue
      }
      if (
        familyAnnualNoticeDue({
          periodEnd: item.periodEnd,
          now: beforeSend,
          sent: item.sentDays,
        }) !== item.noticeDays
      ) {
        await defer(item, 'stale_due')
        continue
      }
      let delivered = false
      try {
        delivered = await deps.send(
          {
            channel: 'email',
            templateKey: ANNUAL_RENEWAL_TEMPLATE,
            recipient: { name: to.firstName, email: to.email },
            variables: {
              nome: to.firstName,
              dias: String(item.noticeDays),
              data: endDay(item.periodEnd),
              link: deps.accountUrl,
            },
          },
          `annual-renewal:${item.orderId}:${item.componentId}:${item.noticeDays}`,
        )
      } catch {
        delivered = false
      }
      if (!delivered) {
        await defer(item, 'delivery_failed')
        deps.log('family_order.annual_notice_not_sent', meta)
        continue
      }
      if (await deps.store.finish(item, { outcome: 'sent', at: deps.clock() })) sent++
      else deps.log('family_order.annual_notice_receipt_not_recorded', meta)
    }
    return sent
  }
}

/** O Auth aceita até 100 contas por pedido. */
const USERS_PER_REQUEST = 100
const UsersEmailsSchema = z.object({ users: z.array(z.unknown()) })
const UserContactSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  firstName: z.string().nullish(),
})

/** E-mail e primeiro nome de quem comprou, pelo Auth (`/auth/internal/users/emails`). */
export function gatewayAnnualNoticeRecipients(
  gateway: GatewayClient,
): AnnualNoticeDeps['recipients'] {
  return async (accountIds) => {
    const found = new Map<string, AnnualNoticeRecipient>()
    for (let start = 0; start < accountIds.length; start += USERS_PER_REQUEST) {
      const ids = accountIds.slice(start, start + USERS_PER_REQUEST)
      const response = await gateway.postSigned('/auth/internal/users/emails', { ids })
      const parsed = response.status === 200 ? UsersEmailsSchema.safeParse(response.body) : null
      if (!parsed?.success) throw new Error('Não foi possível ler os contatos de quem comprou.')
      const wanted = new Set(ids)
      // Um contato ilegível fica sem aviso (e aparece no log), sem derrubar o lote inteiro.
      for (const raw of parsed.data.users) {
        const user = UserContactSchema.safeParse(raw)
        if (!user.success || !wanted.has(user.data.id)) continue
        const firstName = user.data.firstName?.trim() || 'família'
        found.set(user.data.id, { email: user.data.email, firstName })
      }
    }
    return found
  }
}

export function gatewayAnnualNoticeSender(gateway: GatewayClient): AnnualNoticeDeps['send'] {
  return async (input, key) => {
    const result = await gateway.sendMessage(input, key)
    return result.status >= 200 && result.status < 300
  }
}
