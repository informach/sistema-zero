/** O nome do mês do ranking (`m:2026-12` → "dezembro"); `null` sem a chave ou fora do formato. */
export function rankingMonthName(monthKey: string | undefined): string | null {
  const match = /^m:(\d{4})-(\d{2})$/.exec(monthKey ?? '')
  if (!match) return null
  const month = Number(match[2])
  if (month < 1 || month > 12) return null
  const date = new Date(Date.UTC(Number(match[1]), month - 1, 15))
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(date)
}
