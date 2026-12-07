import {
  parseSchoolAttemptsRequest,
  parseSchoolContentRef,
  SCHOOL_ATTEMPT_COMPLETION_MODES,
  SCHOOL_ATTEMPT_STATES,
  type SchoolAttemptView,
  type SchoolContentResolution,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
  coursePublicationRevisionIdFor,
  sha256Hex,
  stableJson,
} from '../../domain/activity-attempts/attempt'
import { lessonSetCourseEligible } from '../../domain/lesson-sets/lesson-set'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { SchoolContentReader } from '../../domain/ports/school-content-reader.port'
import {
  SchoolContentInvalidError,
  SchoolContentNotFoundError,
  SchoolContentUnavailableError,
} from '../../domain/school-content/school-content'

/** O mesmo teto do manifesto da execução da Jornada (a revisão sai da mesma régua). */
const MAX_MANIFEST_LESSONS = 500

function includes<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
}

/**
 * Sistema Zero Escola, lote E4 (04/12/2026): o que o serviço das escolas (`institutions`, consumidor
 * HMAC pela borda) lê do Members para a atividade da escola. Só leitura.
 *
 * - `resolve`: a aula da Jornada (só curso `shared_journey`, e só o que tem as evidências da aula:
 *   Kids, das crianças, gravado, senão 409) com a revisão publicada do curso, a MESMA régua da
 *   execução da Jornada (`coursePublicationRevisionIdFor` sobre o manifesto das aulas publicadas e
 *   as revisões das estruturas, lidas numa consulta só), o número da aula e se está no ar; ou a
 *   atividade da biblioteca com a revisão publicada de agora, o slug da biblioteca e se está no ar
 *   (a biblioteca publicada e a revisão sem retirada que bloqueia a execução).
 * - `attempts`: a tentativa mais nova de cada perfil (até 60) com a origem `institution_assignment`
 *   da atividade daquela escola. Quem decide de quais perfis perguntar é o `institutions` (as
 *   matrículas da turma, pela política de linha dele); aqui, os ids dos perfis nunca vão ao log.
 */
export class SchoolContentService {
  constructor(
    private readonly deps: {
      reader: SchoolContentReader
      courses: Pick<CourseRepository, 'findOutline'>
      logger: Logger
    },
  ) {}

  async resolve(input: unknown): Promise<{ content: SchoolContentResolution }> {
    const ref = parseSchoolContentRef(input)
    if (!ref) throw new SchoolContentInvalidError()
    if (ref.kind === 'jornada_aula') return { content: await this.lesson(ref.lessonId) }
    return { content: await this.activity(ref.activityId) }
  }

  private async lesson(lessonId: string): Promise<SchoolContentResolution> {
    const lesson = await this.deps.reader.lesson(lessonId)
    // Só a Jornada: curso específico de um app (ou para pais) não é atividade da escola.
    if (lesson?.courseOrigin !== 'shared_journey')
      throw new SchoolContentNotFoundError('Não encontramos esta aula nos cursos das trilhas.')
    // A régua das evidências da aula (lote 18): só o curso Kids, das crianças, gravado. Outro curso
    // nunca teria o resultado da atividade, então a escola não atribui (409).
    if (
      !lessonSetCourseEligible({
        audience: lesson.courseAudience,
        learner: lesson.courseLearner,
        modality: lesson.courseModality,
      })
    )
      throw new SchoolContentUnavailableError()
    const outline = await this.deps.courses.findOutline(lesson.courseId, { publishedOnly: true })
    const lessonIds = outline
      .flatMap((module) => module.lessons.map((item) => item.id))
      .slice(0, MAX_MANIFEST_LESSONS)
    // As revisões das estruturas numa leitura só (a mesma coluna do `getStructure` da execução).
    const revisions = await this.deps.reader.structureRevisions(lessonIds)
    const manifest = lessonIds.map((id) => ({
      lessonId: id,
      structureRevision: revisions.get(id) ?? null,
    }))
    const position = lessonIds.indexOf(lesson.id)
    return {
      kind: 'jornada_aula',
      id: lesson.id,
      revisionId: coursePublicationRevisionIdFor(lesson.courseId, sha256Hex(stableJson(manifest))),
      title: lesson.title,
      parentId: lesson.courseId,
      parentTitle: lesson.courseTitle,
      number: position >= 0 ? position + 1 : null,
      librarySlug: null,
      available: lesson.courseStatus === 'published' && lesson.lessonOnAir && position >= 0,
    }
  }

  private async activity(activityId: string): Promise<SchoolContentResolution> {
    const activity = await this.deps.reader.libraryActivity(activityId)
    if (!activity) throw new SchoolContentNotFoundError('Não encontramos esta atividade.')
    return {
      kind: 'biblioteca_atividade',
      id: activity.activityId,
      revisionId: activity.revisionId,
      title: activity.revisionTitle,
      parentId: activity.libraryId,
      parentTitle: activity.libraryTitle,
      number: null,
      librarySlug: activity.librarySlug,
      available: activity.libraryState === 'published' && !activity.revisionBlocked,
    }
  }

  async attempts(input: unknown): Promise<{ attempts: SchoolAttemptView[] }> {
    const request = parseSchoolAttemptsRequest(input)
    if (!request) throw new SchoolContentInvalidError()
    const rows = await this.deps.reader.assignmentAttempts(request)
    const attempts: SchoolAttemptView[] = []
    for (const row of rows) {
      // O CHECK do banco garante os dois; um valor novo no Members fica de fora até o fio conhecer.
      if (!includes(SCHOOL_ATTEMPT_STATES, row.state)) continue
      const completionMode = includes(SCHOOL_ATTEMPT_COMPLETION_MODES, row.completionMode)
        ? row.completionMode
        : null
      attempts.push({
        profileId: row.profileId,
        attemptId: row.attemptId,
        revisionId: row.revisionId,
        state: row.state,
        completionMode,
        startedAt: row.startedAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        completedAt: row.completedAt ? row.completedAt.toISOString() : null,
      })
    }
    this.deps.logger.info('members.school_content.attempts_read', {
      institutionId: request.institutionId,
      profiles: request.profileIds.length,
      attempts: attempts.length,
    })
    return { attempts }
  }
}
