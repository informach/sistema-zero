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

export type AnnualNoticeStore = Readonly<{
  /** Bases de 12 meses entregues que terminam até `until`, sem renovação já paga. */
  candidates(
    input: Readonly<{ now: Date; until: Date; limit: number }>,
  ): Promise<readonly AnnualNoticeCandidate[]>
  record(
    input: Readonly<{
      orderId: string
      componentId: string
      noticeDays: number
      periodEnd: string
      sentAt: Date
    }>,
  ): Promise<void>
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
    const rows = await deps.store.candidates({
      now,
      until: new Date(now.getTime() + (window + 1) * DAY_MS),
      limit: BATCH,
    })
    const due = rows.flatMap((row) => {
      const days = familyAnnualNoticeDue({ periodEnd: row.periodEnd, now, sent: row.sentDays })
      return days === null ? [] : [{ ...row, days }]
    })
    if (!due.length) return 0
    const recipients = await deps.recipients([...new Set(due.map((row) => row.accountId))])
    let sent = 0
    for (const item of due) {
      const meta = { orderId: item.orderId, componentId: item.componentId, days: item.days }
      const to = recipients.get(item.accountId)
      if (!to) {
        deps.log('family_order.annual_notice_without_recipient', meta)
        continue
      }
      const delivered = await deps.send(
        {
          channel: 'email',
          templateKey: ANNUAL_RENEWAL_TEMPLATE,
          recipient: { name: to.firstName, email: to.email },
          variables: {
            nome: to.firstName,
            dias: String(item.days),
            data: endDay(item.periodEnd),
            link: deps.accountUrl,
          },
        },
        `annual-renewal:${item.orderId}:${item.componentId}:${item.days}`,
      )
      if (!delivered) {
        deps.log('family_order.annual_notice_not_sent', meta)
        continue
      }
      await deps.store.record({
        orderId: item.orderId,
        componentId: item.componentId,
        noticeDays: item.days,
        periodEnd: item.periodEnd,
        sentAt: deps.clock(),
      })
      sent += 1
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
