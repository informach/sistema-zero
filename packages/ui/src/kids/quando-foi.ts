const DIA = 86_400_000
const inicioDoDia = (data: Date) =>
  new Date(data.getFullYear(), data.getMonth(), data.getDate()).getTime()

/**
 * Quando a criação foi mexida, do jeito que se lê em toda a plataforma: "hoje", "ontem", "há 3 dias"
 * e, depois de uma semana, "6 de agosto". `hora` acrescenta "às 9h15" (o Inventor compara versões).
 */
export function quandoFoi(
  valor: string | number,
  { hora = false, agora = Date.now() }: { hora?: boolean; agora?: number } = {},
): string {
  const data = new Date(valor)
  if (Number.isNaN(data.getTime())) return ''
  const dias = Math.round((inicioDoDia(new Date(agora)) - inicioDoDia(data)) / DIA)
  const outroAno = data.getFullYear() !== new Date(agora).getFullYear() && dias >= 7
  const dia =
    dias <= 0
      ? 'hoje'
      : dias === 1
        ? 'ontem'
        : dias < 7
          ? `há ${dias} dias`
          : new Intl.DateTimeFormat('pt-BR', {
              day: 'numeric',
              month: 'long',
              ...(outroAno ? { year: 'numeric' } : {}),
            }).format(data)
  return hora ? `${dia} às ${data.getHours()}h${String(data.getMinutes()).padStart(2, '0')}` : dia
}
