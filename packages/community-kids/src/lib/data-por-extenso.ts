/** "12 de dezembro", no relógio do Brasil. Aceita o dia civil (`2027-01-10`) e o instante inteiro. */
export function dataPorExtenso(
  iso: string | null | undefined,
  { ano = false }: { ano?: boolean } = {},
): string {
  if (!iso) return ''
  const data = new Date(iso.length === 10 ? `${iso}T12:00:00-03:00` : iso)
  if (Number.isNaN(data.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    ...(ano ? { year: 'numeric' } : {}),
    timeZone: 'America/Sao_Paulo',
  }).format(data)
}
