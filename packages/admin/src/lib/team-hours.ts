import type { TeamReinforcementState } from '@sistemazero/core/team-operations'

/** Horas da equipe (melhoria do admin, Lote 15): as contas puras da tela. */

/** "44,5 h". */
export function hoursLabel(hours: number): string {
  return `${hours.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`
}

/** O que a pessoa digitou ("2,5", "3") em horas; `null` fora de 0 a 60 ou com mais de uma casa. */
export function parseHours(text: string): number | null {
  const clean = text.trim().replace(',', '.')
  if (!/^\d{1,2}(\.\d)?$/.test(clean)) return null
  const hours = Number(clean)
  return hours >= 0 && hours <= 60 ? hours : null
}

/** O estado do reforço sempre escrito, nunca só a cor. */
export const REINFORCEMENT_TEXT: Record<
  TeamReinforcementState,
  { label: string; variant: 'success' | 'warning' | 'destructive' }
> = {
  ok: { label: 'Dentro das horas', variant: 'success' },
  indisponivel: { label: 'Registros ou capacidade incompletos', variant: 'warning' },
  atencao: { label: 'Uma semana acima de 80%', variant: 'warning' },
  reforco: { label: 'Duas semanas acima de 80%: hora de reforço', variant: 'destructive' },
}
