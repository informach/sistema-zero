/**
 * Mês do contador de um fornecedor, no fuso de São Paulo (UTC−3, sem horário de verão desde 2019).
 * Começa no `resetDay` (dia em que o crédito renova) às 00h de São Paulo.
 */
const SAO_PAULO_OFFSET_MS = 3 * 60 * 60 * 1000

export function creditPeriod(now: Date, resetDay: number): { start: Date; end: Date } {
  const local = new Date(now.getTime() - SAO_PAULO_OFFSET_MS)
  let year = local.getUTCFullYear()
  let month = local.getUTCMonth()
  if (local.getUTCDate() < resetDay) month -= 1
  if (month < 0) {
    month = 11
    year -= 1
  }
  const start = new Date(Date.UTC(year, month, resetDay) + SAO_PAULO_OFFSET_MS)
  const end = new Date(Date.UTC(year, month + 1, resetDay) + SAO_PAULO_OFFSET_MS)
  return { start, end }
}
