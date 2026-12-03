import type { NativeCourseDetailView, StudyCourseDetailView } from './types'

/** A prévia não participa de retomada, progresso, opinião ou conquistas. */
export function studyCourseOf(course: NativeCourseDetailView | null | undefined) {
  return course?.viewMode === 'study' ? course : null
}

export function courseRatingErrorText(error: unknown) {
  return typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED'
    ? 'Seu histórico de avaliações precisa ser conferido pela equipe antes de salvar uma nova opinião.'
    : 'Não foi possível salvar sua classificação. Tente de novo.'
}

/** Período comercial recebido; não confundir com a janela curta de autorização. */
export function courseAccessPeriodText(period: StudyCourseDetailView['accessPeriod']) {
  if (!period) return null
  const start = new Date(period.startsAt), end = period.endsAt ? new Date(period.endsAt) : null
  if (!Number.isFinite(start.getTime()) || (end && !Number.isFinite(end.getTime()))) return null
  const format = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  return end ? `Acesso de ${format.format(start)} até ${format.format(end)} (horário de Brasília).` : `Acesso desde ${format.format(start)}, sem data de término definida.`
}
