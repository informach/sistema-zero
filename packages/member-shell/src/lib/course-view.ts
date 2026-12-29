import type {
  NativeCourseCollectionView,
  NativeCourseDetailView,
  StudyCourseDetailView,
} from './types'

/** A prévia não participa de retomada, progresso, opinião ou conquistas. */
export function studyCourseOf(course: NativeCourseDetailView | null | undefined) {
  return course?.viewMode === 'study' ? course : null
}

/** null é uma seleção sem fatos de estudo, nunca uma lista vazia de conquistas. */
export function studyCoursesOf(collection: NativeCourseCollectionView | null | undefined) {
  return collection?.viewMode === 'study' ? collection.courses : null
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
  const start = new Date(period.startsAt),
    end = period.endsAt ? new Date(period.endsAt) : null
  if (!Number.isFinite(start.getTime()) || (end && !Number.isFinite(end.getTime()))) return null
  const format = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  return end
    ? `Acesso de ${format.format(start)} até ${format.format(end)} (horário de Brasília).`
    : `Acesso desde ${format.format(start)}, sem data de término definida.`
}

/** Uma resposta ausente ou de prévia não prova uma coleção vazia de estudo. */
export function requireStudyCourses(collection: NativeCourseCollectionView | null | undefined) {
  const courses = studyCoursesOf(collection)
  if (!courses) throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  return courses
}

/**
 * Jornada única (J7): o Members responde 409 `COURSE_MOVED` quando a cópia antiga `-adulto` mudou
 * para o curso canônico (depois da conversão do histórico). Devolve o endereço novo, ou `null`.
 */
export function movedCourseFromBody(
  body: unknown,
): { courseSlug: string; lessonId?: string } | null {
  if (!body || typeof body !== 'object') return null
  const record = body as {
    error?: { code?: unknown }
    moved?: { courseSlug?: unknown; lessonId?: unknown }
  }
  if (record.error?.code !== 'COURSE_MOVED') return null
  const courseSlug = record.moved?.courseSlug
  if (typeof courseSlug !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(courseSlug)) return null
  const lessonId = record.moved?.lessonId
  return typeof lessonId === 'string' && /^[0-9a-f-]{36}$/i.test(lessonId)
    ? { courseSlug, lessonId }
    : { courseSlug }
}
