/**
 * O período pedido na URL (`?de=AAAA-MM-DD&ate=AAAA-MM-DD`), com teto de dias. Sem período ou com
 * período inválido, os últimos 30 dias até agora.
 */
export function businessWindow(
  params: URLSearchParams,
  now: Date,
  maxDays: number,
): { from: Date; to: Date } {
  const day = (value: string | null) =>
    value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00-03:00`) : null
  const parsedTo = day(params.get('ate'))
  const to = parsedTo ? new Date(Math.min(parsedTo.getTime() + 86_400_000, now.getTime())) : now
  const parsedFrom = day(params.get('de'))
  const earliest = to.getTime() - maxDays * 86_400_000
  const from =
    parsedFrom && parsedFrom.getTime() < to.getTime()
      ? new Date(Math.max(parsedFrom.getTime(), earliest))
      : new Date(to.getTime() - 30 * 86_400_000)
  return { from, to }
}
