import {
  type LessonQuestionGroupView,
  type LessonQuestionView,
  videoTimeLabel,
} from '@sistemazero/core/lesson-questions'
import { saoPauloDayKey } from '@sistemazero/core/time'

/** "3:05" ou "sem minuto" (pergunta feita fora do vídeo, ou antes de o minuto existir). */
export function questionMinute(question: Pick<LessonQuestionView, 'videoSecond'>): string {
  return question.videoSecond === null ? 'sem minuto' : videoTimeLabel(question.videoSecond)
}

/** "de 3:05 a 3:21", "em 3:05" ou "sem minuto". */
export function groupWindow(group: Pick<LessonQuestionGroupView, 'startSecond' | 'endSecond'>) {
  if (group.startSecond === null || group.endSecond === null) return 'sem minuto'
  return group.startSecond === group.endSecond
    ? `em ${videoTimeLabel(group.startSecond)}`
    : `de ${videoTimeLabel(group.startSecond)} a ${videoTimeLabel(group.endSecond)}`
}

/**
 * A média de perguntas por semana antes e depois da explicação (ou correção) publicada. A semana
 * da publicação conta como "depois". Sem publicação, só existe o "antes".
 */
export function beforeAfter(group: Pick<LessonQuestionGroupView, 'weekly' | 'publishedAt'>): {
  before: number | null
  after: number | null
} {
  const average = (weeks: readonly { count: number }[]) =>
    weeks.length === 0
      ? null
      : Math.round((weeks.reduce((sum, week) => sum + week.count, 0) / weeks.length) * 10) / 10
  if (!group.publishedAt) return { before: average(group.weekly), after: null }
  // As semanas são de São Paulo: a data da publicação também.
  const published = saoPauloDayKey(new Date(group.publishedAt))
  // A semana que contém a publicação: a segunda-feira dela é <= a data publicada < a seguinte.
  const weekOf = (start: string) => {
    const next = new Date(`${start}T00:00:00.000Z`)
    next.setUTCDate(next.getUTCDate() + 7)
    return published >= start && published < next.toISOString().slice(0, 10)
  }
  const index = group.weekly.findIndex((week) => weekOf(week.weekStart))
  const cut =
    index === -1
      ? published < (group.weekly[0]?.weekStart ?? '')
        ? 0
        : group.weekly.length
      : index
  return { before: average(group.weekly.slice(0, cut)), after: average(group.weekly.slice(cut)) }
}

/** "1,5" em vez de "1.5". */
export function decimal(value: number): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}
