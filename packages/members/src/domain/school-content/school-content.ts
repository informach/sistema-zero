import type { LessonSetCourseRecord } from '../lesson-sets/lesson-set'
import { DomainError } from '../shared/errors'

// Sistema Zero Escola, lote E4 (04/12/2026): o que o `institutions` lê do Members para a atividade
// da escola. O fio (o pedido e a resposta) mora em `@sistemazero/core/institutions`
// (`school-activities.ts`).

/** 404 `SCHOOL_CONTENT_NOT_FOUND`: a aula não existe ou não é da Jornada; a atividade não existe. */
export class SchoolContentNotFoundError extends DomainError {
  readonly code = 'SCHOOL_CONTENT_NOT_FOUND'
  constructor(message = 'Não encontramos esta aula ou atividade.') {
    super(message)
  }
}

/**
 * 409 `SCHOOL_CONTENT_UNAVAILABLE` (revisão do E4): a aula da Jornada de um curso que não tem as
 * evidências da aula (não é Kids, das crianças, gravado: `lessonSetCourseEligible`). O resultado da
 * atividade nunca poderia ser lido, então a escola não atribui.
 */
export class SchoolContentUnavailableError extends DomainError {
  readonly code = 'SCHOOL_CONTENT_UNAVAILABLE'
  constructor(message = 'Esta aula não é de um curso das trilhas das crianças.') {
    super(message)
  }
}

/** 400 `SCHOOL_CONTENT_INVALID`: o pedido fora da forma do fio. */
export class SchoolContentInvalidError extends DomainError {
  readonly code = 'SCHOOL_CONTENT_INVALID'
  constructor(message = 'Confira o pedido do conteúdo da escola.') {
    super(message)
  }
}

/** A aula com o curso, para a atividade da escola (só a Jornada serve). */
export interface SchoolLessonRow {
  id: string
  title: string
  courseId: string
  courseTitle: string
  courseStatus: string
  courseOrigin: string
  /** O que decide se o curso tem as evidências da aula (`lessonSetCourseEligible`). */
  courseAudience: LessonSetCourseRecord['audience']
  courseLearner: LessonSetCourseRecord['learner']
  courseModality: LessonSetCourseRecord['modality']
  /** A aula publicada e fora do arquivo (a aula e o módulo). */
  lessonOnAir: boolean
}

/** A atividade da biblioteca com a revisão de agora. */
export interface SchoolLibraryActivityRow {
  activityId: string
  libraryId: string
  librarySlug: string
  libraryTitle: string
  libraryState: string
  revisionId: string
  revisionTitle: string
  /**
   * A revisão de agora foi retirada COM bloqueio da execução (`blocks_execution`, o motivo
   * segurança). A retirada que não bloqueia (correção, erro pedagógico, aposentada) deixa no ar,
   * como na execução da tentativa.
   */
  revisionBlocked: boolean
}

/** A tentativa mais nova de um perfil com a origem `institution_assignment` da atividade. */
export interface SchoolAttemptRow {
  profileId: string
  attemptId: string
  revisionId: string
  state: string
  completionMode: string | null
  startedAt: Date
  updatedAt: Date
  completedAt: Date | null
}
