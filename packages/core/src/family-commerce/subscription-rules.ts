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
