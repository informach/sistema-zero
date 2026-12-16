import { localDateSaoPaulo } from '../gamification/gamification'

/** Dia (0 = domingo … 6 = sábado) e hora civil de São Paulo do envio do resumo semanal. */
export interface ParentReportSchedule {
  dow: number
  hour: number
}

const mondayBased = (day: number) => (day + 6) % 7

/**
 * Quando sai o próximo resumo da semana (Mesa da família, 15/12/2026): a mesma régua do envio
 * (`isDue` dos serviços de envio, semana de segunda a domingo, UTC-3 fixo). Se o gatilho desta
 * semana ainda não passou, é ele; senão, o da semana seguinte. Pura, para a tela dizer o dia
 * certo ("Toda sexta às 17h") sem inventar.
 */
export function nextParentReportAt(now: Date, schedule: ParentReportSchedule): Date {
  const day = localDateSaoPaulo(now)
  const today = new Date(`${day}T00:00:00Z`)
  const todayIndex = mondayBased(today.getUTCDay())
  const trigger = mondayBased(schedule.dow)
  const hour = (now.getUTCHours() - 3 + 24) % 24
  const due = todayIndex > trigger || (todayIndex === trigger && hour >= schedule.hour)
  const offset = trigger - todayIndex + (due ? 7 : 0)
  return new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() + offset,
      schedule.hour + 3,
    ),
  )
}
