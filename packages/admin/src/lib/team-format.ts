import type { TeamMemberView } from '@sistemazero/core/team-operations'
import { saoPauloDayKey } from '@sistemazero/core/time'

/** Prazo da fila em palavras: horas até um dia, depois dias, e semanas inteiras. */
export function deadlineLabel(hours: number): string {
  if (hours % 168 === 0) {
    const weeks = hours / 168
    return weeks === 1 ? '1 semana' : `${weeks} semanas`
  }
  if (hours % 24 === 0 && hours >= 48) return `${hours / 24} dias`
  if (hours === 24) return '1 dia'
  return hours === 1 ? '1 hora' : `${hours} horas`
}

/** `AAAA-MM-DD` → `DD/MM/AAAA`, sem fuso (o dia já é o dia civil de São Paulo). */
export function dayLabel(day: string): string {
  const [year, month, date] = day.split('-')
  return year && month && date ? `${date}/${month}/${year}` : day
}

/** O intervalo de uma ausência: um dia só ou "de … a …". */
export function absenceRangeLabel(startsOn: string, endsOn: string): string {
  return startsOn === endsOn ? dayLabel(startsOn) : `de ${dayLabel(startsOn)} a ${dayLabel(endsOn)}`
}

/** Horas planejadas e de reserva por semana das pessoas ativas do cadastro. */
export function teamCapacity(members: readonly TeamMemberView[]): {
  planned: number
  reserve: number
} {
  return members
    .filter((member) => member.active)
    .reduce(
      (total, member) => ({
        planned: total.planned + member.plannedHours,
        reserve: total.reserve + member.reserveHours,
      }),
      { planned: 0, reserve: 0 },
    )
}

/** Hoje no calendário de São Paulo (`AAAA-MM-DD`), o mesmo dia que o Helpdesk usa. */
export function todaySaoPaulo(now: Date = new Date()): string {
  return saoPauloDayKey(now)
}

/**
 * O problema de um campo de horas, em português, ou `null` quando está certo: número inteiro
 * dentro da faixa. Campo vazio não vira zero sem ninguém ver.
 */
export function hoursError(
  raw: string,
  { min, max, what }: { min: number; max: number; what: string },
): string | null {
  const text = raw.trim()
  if (!/^\d+$/.test(text)) return `${what} precisa ser um número inteiro de ${min} a ${max}.`
  const value = Number(text)
  if (value < min || value > max) return `${what} vai de ${min} a ${max}.`
  return null
}

/** O nome sugerido para a fila: o nome da conta inteiro; e-mail não vira nome. */
export function suggestedQueueName(accountName: string): string {
  return accountName.includes('@') ? '' : accountName.trim()
}

/** "R$ 5,40" a partir dos centavos por US$ 1. */
export function rateLabel(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/**
 * O que a pessoa digitou ("5,40", "5.4", "R$ 5,40") em centavos; `null` se não for um valor entre
 * R$ 1,00 e R$ 50,00 com até dois decimais.
 */
export function parseRateCents(text: string): number | null {
  const clean = text.replace(/R\$|\s/g, '').replace(',', '.')
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(clean)) return null
  const cents = Math.round(Number(clean) * 100)
  return cents >= 100 && cents <= 5_000 ? cents : null
}
