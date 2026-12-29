/**
 * Regras da assinatura familiar (proposta Família, 03/12/2026, "Políticas da assinatura"):
 *
 * - **Falha na renovação:** até 7 dias de carência após o fim pago. Tentativas nos dias 0, 3 e 7
 *   só para cobrança confirmadamente recusada; resultado desconhecido é conciliado antes de nova
 *   tentativa; sem cobrança duplicada nem cancelamento precoce.
 * - **Pausa:** cancela a próxima renovação e agenda um lembrete opcional em 30 ou 60 dias; a
 *   volta é uma nova contratação.
 * - **Plano de 12 meses:** aviso 30 e 7 dias antes do fim, com novo aceite para renovar.
 * - **Arrependimento:** 7 dias nas compras a distância.
 *
 * O Catalog prova que estes números são os da tabela oficial (`family-pricing.source.json`:
 * `grace`, `pause_reminder_days`, `family_package.annual_notice_days`, `withdrawal_days`); mudou lá,
 * mude aqui. Quem cobra (Payments), quem dá acesso (Members) e quem avisa leem daqui.
 */
export const FAMILY_SUBSCRIPTION_RULES: Readonly<{
  graceDays: number
  attemptDays: readonly number[]
  pauseReminderDays: readonly number[]
  annualNoticeDays: readonly number[]
  withdrawalDays: number
}> = Object.freeze({
  graceDays: 7,
  attemptDays: Object.freeze([0, 3, 7]),
  pauseReminderDays: Object.freeze([30, 60]),
  annualNoticeDays: Object.freeze([30, 7]),
  withdrawalDays: 7,
})

const DAY_MS = 86_400_000

/**
 * Fim do acesso de um componente cobrado por ciclo: o fim PAGO mais a carência. O período pago
 * (base da conta pró-rata, do término das extras e da renovação) continua sendo o fim pago; só o
 * acesso se estende, para a família não perder nada enquanto a cobrança recusada se regulariza.
 */
export function familyGraceAccessEnd(paidEndsAt: string): string {
  const paid = Date.parse(paidEndsAt)
  if (!Number.isFinite(paid)) throw new Error('Fim pago inválido.')
  return new Date(paid + FAMILY_SUBSCRIPTION_RULES.graceDays * DAY_MS).toISOString()
}

/** Dias do lembrete da pausa que a família pode escolher (30 ou 60). */
export type FamilyPauseReminderDays = 30 | 60

export function isFamilyPauseReminderDays(value: unknown): value is FamilyPauseReminderDays {
  return typeof value === 'number' && FAMILY_SUBSCRIPTION_RULES.pauseReminderDays.includes(value)
}

/**
 * Quando a pausa lembra a família: os dias escolhidos contados a partir do fim pago (a pausa
 * começa quando o período já pago termina, e o acesso vai até ele). Se o fim pago já passou (a
 * família pausou durante a carência) ou não é conhecido, conta a partir do pedido.
 */
export function familyPauseReminderAt(input: {
  paidEndsAt: string | null
  requestedAt: string
  days: FamilyPauseReminderDays
}): string {
  const requested = Date.parse(input.requestedAt)
  if (!Number.isFinite(requested)) throw new Error('Data do pedido inválida.')
  if (!isFamilyPauseReminderDays(input.days)) throw new Error('Dias do lembrete inválidos.')
  const paid = input.paidEndsAt === null ? Number.NaN : Date.parse(input.paidEndsAt)
  const from = Number.isFinite(paid) ? Math.max(paid, requested) : requested
  return new Date(from + input.days * DAY_MS).toISOString()
}
