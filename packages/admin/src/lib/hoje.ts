import {
  absenceCovers,
  resolveTeamOwner,
  type TeamAbsenceView,
  type TeamQueueView,
} from '@sistemazero/core/team-operations'
import { saoPauloDayKey, saoPauloMidnight } from '@sistemazero/core/time'
import { type CaixaItem, type CaixaQueueSummary, ownerLabel } from './caixa'
import type { PaymentStats } from './types'

/** O que vence hoje ou amanhã (e o que já venceu) com a pessoa, pelo prazo. */
export function dueForMe(items: readonly CaixaItem[], userId: string): CaixaItem[] {
  return items.filter(
    (item) =>
      item.owner.person?.userId === userId &&
      (item.deadlineState === 'vencido' ||
        item.deadlineState === 'hoje' ||
        item.deadlineState === 'amanha'),
  )
}

/** As ausências que valem hoje, para o aviso no topo do Hoje. */
export function absentToday(absences: readonly TeamAbsenceView[], now: Date): TeamAbsenceView[] {
  const day = saoPauloDayKey(now)
  return absences.filter((absence) => absenceCovers(absence, day))
}

/** O aviso de uma ausência que vale hoje: quem está fora, até quando e quem cobre. */
export function absenceNotice(absence: TeamAbsenceView, today: string): string {
  const until =
    absence.endsOn === today ? 'hoje' : `até ${absence.endsOn.split('-').reverse().join('/')}`
  return absence.coveredBy
    ? `${absence.person.name} está fora ${until}. ${absence.coveredBy.name} cobre.`
    : `${absence.person.name} está fora ${until}, sem cobertura combinada: em cada fila, quem é substituto assume.`
}

/** Quem responde pela fila hoje, já com ausência e cobertura ("Júlio, fora · Helena cobre"). */
export function queueOwnerToday(
  queue: Pick<CaixaQueueSummary, 'owner' | 'substitute'> & { key?: CaixaQueueSummary['key'] },
  absences: readonly TeamAbsenceView[],
  day: string,
): string {
  if (queue.key === 'protegidos') return 'Responsável definido por caso, conforme o acesso atual.'
  if (!queue.owner)
    return queue.substitute ? `Sem dono (${queue.substitute.name} substitui)` : 'Sem dono'
  const resolved = resolveTeamOwner({
    queue: queue as Pick<TeamQueueView, 'owner' | 'substitute'>,
    absences,
    day,
  })
  if (resolved.reason === 'dono')
    return `${queue.owner.name}${queue.substitute ? ` (${queue.substitute.name})` : ''}`
  return ownerLabel(resolved)
}

/**
 * Ontem em São Paulo: das 0h de ontem até 1 ms antes das 0h de hoje (o dia civil, não as
 * últimas 24 horas). O fim é inclusivo nos números de vendas, então a meia-noite fica de fora.
 */
export function yesterdayWindow(now: Date): { from: string; to: string; label: string } {
  const today = saoPauloDayKey(now)
  const midnight = saoPauloMidnight(today)
  const yesterdayNoon = new Date(midnight.getTime() - 12 * 3_600_000)
  const from = saoPauloMidnight(saoPauloDayKey(yesterdayNoon))
  return {
    from: from.toISOString(),
    to: new Date(midnight.getTime() - 1).toISOString(),
    label: saoPauloDayKey(yesterdayNoon),
  }
}

/** Cobranças que não deram certo: recusadas e expiradas (o estorno é outra conversa). */
export function chargeProblems(stats: Pick<PaymentStats, 'byStatus'>): number {
  return stats.byStatus
    .filter((bucket) => bucket.status === 'FAILED' || bucket.status === 'EXPIRED')
    .reduce((sum, bucket) => sum + bucket.count, 0)
}
