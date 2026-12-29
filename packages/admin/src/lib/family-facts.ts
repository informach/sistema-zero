import type { FamilyDirectoryDetail } from '@sistemazero/core/family-directory'
import type { AcquisitionView } from '@sistemazero/core/referrals'
import { formatCents } from './format'
import type { PaymentView } from './types'

/**
 * Fatos da família lidos por regras simples, sem IA lendo pedido nenhum (proposta de melhoria do
 * admin): o quadro "O que aconteceu" da Caixa e a linha do tempo da ficha. Cada fato diz quando
 * aconteceu e o que foi registrado; a equipe tira a conclusão.
 */

export interface FamilyFact {
  at: string
  text: string
  tone: 'alerta' | 'info'
}

const SP_DATE_TIME = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

function when(iso: string): string {
  return SP_DATE_TIME.format(new Date(iso)).replace(',', ' às')
}

const DAY = 86_400_000

/**
 * A busca de cobranças do Payments casa o e-mail por pedaço (`ana@x.com` traz `joana@x.com`): a
 * ficha e a Caixa só aceitam a cobrança cujo e-mail é IGUAL ao de um responsável.
 */
export function paymentsOfEmails(
  payments: readonly PaymentView[],
  emails: readonly string[],
): PaymentView[] {
  const wanted = new Set(emails.map((email) => email.trim().toLowerCase()))
  return payments.filter((payment) =>
    wanted.has(payment.customer?.email?.trim().toLowerCase() ?? ''),
  )
}

/**
 * "O que aconteceu": o que mudou nos últimos dias e costuma explicar um pedido de ajuda.
 * - criança desligada de um aparelho (até 3 dias);
 * - aparelho desligado ou vencido (até 3 dias);
 * - cobrança recusada ou expirada (até 7 dias) e cobrança esperando pagamento há mais de 1 dia;
 * - família fora do estado ativo.
 */
export function whatHappened(input: {
  family: FamilyDirectoryDetail | null
  payments: readonly PaymentView[]
  now: Date
}): FamilyFact[] {
  const { family, payments, now } = input
  const facts: FamilyFact[] = []
  const recent = (iso: string | null, days: number) =>
    iso !== null &&
    now.getTime() - Date.parse(iso) <= days * DAY &&
    Date.parse(iso) <= now.getTime()
  if (family) {
    if (family.state === 'recovery_pending')
      facts.push({
        at: now.toISOString(),
        text: 'A família está em recuperação de acesso.',
        tone: 'alerta',
      })
    if (family.state === 'closed')
      facts.push({ at: now.toISOString(), text: 'A família foi encerrada.', tone: 'alerta' })
    for (const device of family.devices) {
      for (const grant of device.profiles)
        if (recent(grant.revokedAt, 3))
          facts.push({
            at: grant.revokedAt as string,
            text: `${grant.name} foi desligado do aparelho ${grant.label ? `"${grant.label}"` : 'de estudo'} em ${when(grant.revokedAt as string)}.`,
            tone: 'alerta',
          })
      if (recent(device.retiredAt, 3))
        facts.push({
          at: device.retiredAt as string,
          text: `Um aparelho de estudo foi desligado em ${when(device.retiredAt as string)}.`,
          tone: 'alerta',
        })
      else if (!device.retiredAt && recent(device.expiresAt, 3))
        facts.push({
          at: device.expiresAt,
          text: `Um aparelho de estudo venceu em ${when(device.expiresAt)} e precisa ser liberado de novo.`,
          tone: 'alerta',
        })
    }
  }
  for (const payment of payments) {
    const amount = formatCents(Number(payment.amountInCents))
    if (
      (payment.status === 'FAILED' || payment.status === 'EXPIRED') &&
      recent(payment.updatedAt, 7)
    )
      facts.push({
        at: payment.updatedAt,
        text: `Uma cobrança de ${amount} ${payment.status === 'FAILED' ? 'foi recusada' : 'expirou'} em ${when(payment.updatedAt)}${payment.failureReason ? ` (${payment.failureReason})` : ''}.`,
        tone: 'alerta',
      })
    if (payment.status === 'PENDING' && now.getTime() - Date.parse(payment.createdAt) > DAY)
      facts.push({
        at: payment.createdAt,
        text: `Uma cobrança de ${amount} espera pagamento desde ${when(payment.createdAt)}.`,
        tone: 'info',
      })
  }
  return facts.sort((a, b) => b.at.localeCompare(a.at))
}

export interface TimelineEvent {
  at: string
  text: string
}

/** A linha do tempo da ficha: Auth, Payments, Referrals e Atendimento, do mais novo ao mais antigo. */
export function familyTimeline(input: {
  family: FamilyDirectoryDetail
  payments: readonly PaymentView[]
  acquisitions: readonly AcquisitionView[]
  tickets: readonly { subject: string; createdAt: string }[]
  limit?: number
}): TimelineEvent[] {
  const { family } = input
  const events: TimelineEvent[] = [{ at: family.createdAt, text: 'Família criada.' }]
  for (const guardian of family.guardians)
    events.push({
      at: guardian.since,
      text: `${guardian.name} entrou como ${guardian.principal ? 'titular' : 'responsável'}.`,
    })
  for (const device of family.devices) {
    events.push({ at: device.createdAt, text: 'Aparelho de estudo liberado.' })
    if (device.retiredAt)
      events.push({ at: device.retiredAt, text: 'Aparelho de estudo desligado.' })
    for (const grant of device.profiles)
      if (grant.revokedAt)
        events.push({
          at: grant.revokedAt,
          text: `${grant.name} desligado do aparelho ${grant.label ? `"${grant.label}"` : 'de estudo'}.`,
        })
  }
  for (const payment of input.payments) {
    const amount = formatCents(Number(payment.amountInCents))
    if (payment.paidAt)
      events.push({ at: payment.paidAt, text: `Pagamento de ${amount} confirmado.` })
    else if (payment.status === 'FAILED')
      events.push({ at: payment.updatedAt, text: `Cobrança de ${amount} recusada.` })
    if (payment.refundedAt) events.push({ at: payment.refundedAt, text: `Devolução de ${amount}.` })
  }
  for (const acquisition of input.acquisitions)
    events.push({
      at: acquisition.acquiredAt,
      text: `${acquisition.kind === 'subscription' ? 'Assinatura' : acquisition.kind === 'gift' ? 'Presente' : 'Compra'}${acquisition.offerSlug ? ` (${acquisition.offerSlug})` : ''}${acquisition.ambassadorName ? `, indicada por ${acquisition.ambassadorName}` : ''}.`,
    })
  for (const ticket of input.tickets)
    events.push({ at: ticket.createdAt, text: `Pedido no Atendimento: ${ticket.subject}` })
  return events
    .filter((event) => Boolean(event.at))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, input.limit ?? 40)
}
