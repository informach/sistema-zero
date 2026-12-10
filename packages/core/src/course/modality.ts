/**
 * Modalidade do curso (14/10/2026, decisão da dona): um curso é GRAVADO ou AO VIVO, nunca os dois.
 *
 * - `recorded`: o curso de sempre (trilha, Jornada do Criador, catálogo, chave-mestra).
 * - `live`: só existe em Oficinas. Cada aula é um encontro marcado de uma turma; o acesso vem da
 *   vaga na turma, pelo prazo dela. Nunca entra na trilha, na Jornada (sem `careerSlot`), na
 *   chave-mestra, na liberação de blocos do Estúdio pelo currículo nem na base do Zappy.
 *
 * O mesmo tema nas duas formas são DOIS cursos (o clone de curso ajuda a começar um do outro).
 */
import type { LessonDraftIssue, LessonSection } from '../learning'

export const COURSE_MODALITIES = ['recorded', 'live'] as const
export type CourseModality = (typeof COURSE_MODALITIES)[number]
export const DEFAULT_COURSE_MODALITY: CourseModality = 'recorded'

export function isCourseModality(value: unknown): value is CourseModality {
  return COURSE_MODALITIES.some((modality) => modality === value)
}

/** Ausente ou desconhecido = gravado: curso anterior à modalidade é gravado. */
export function courseModalityOf(value: unknown): CourseModality {
  return isCourseModality(value) ? value : DEFAULT_COURSE_MODALITY
}

/** Só o curso gravado participa da Jornada (posições, trilha, liberação de blocos). */
export function modalityJoinsJourney(modality: CourseModality): boolean {
  return modality === 'recorded'
}

/**
 * Curso GRAVADO que a equipe marcou como "pode ser usado em turma ao vivo" (proposta Família,
 * 08/12/2026). A marcação fica em `metadata.liveCohortEligible` (jsonb, sem migração) e só vale
 * no gravado: o curso ao vivo já é de turma. A turma de um curso gravado abre para a família só as
 * aulas dos encontros, nunca o curso inteiro (esse continua sendo do plano ou da compra avulsa).
 */
export const LIVE_COHORT_ELIGIBLE_KEY = 'liveCohortEligible'

export function recordedCourseLiveCohortEligible(course: {
  modality: CourseModality
  metadata?: Readonly<Record<string, unknown>> | null
}): boolean {
  return course.modality === 'recorded' && course.metadata?.[LIVE_COHORT_ELIGIBLE_KEY] === true
}

/** De onde uma turma pode sair: o curso ao vivo, ou o gravado marcado. `null` = não pode. */
export type CohortCourseSource = 'live' | 'recorded'

export function cohortCourseSource(course: {
  modality: CourseModality
  metadata?: Readonly<Record<string, unknown>> | null
}): CohortCourseSource | null {
  if (course.modality === 'live') return 'live'
  return recordedCourseLiveCohortEligible(course) ? 'recorded' : null
}

/** Live Studio uses the canonical workspace and project checks, without course submissions. */
export function liveLessonCompletionIssues(
  blocks: { id: string; content: { kind: string; purpose?: unknown } }[],
  sections: LessonSection[],
): LessonDraftIssue[] {
  const issues: LessonDraftIssue[] = []
  const studioIds = new Set(blocks.filter((b) => b.content.kind === 'studio').map((b) => b.id))
  for (const block of blocks) {
    if (block.content.kind === 'studio' && block.content.purpose !== 'experiment')
      issues.push({
        blockId: block.id,
        message:
          'No Estúdio ao vivo, escolha o propósito “Experimento independente, sem entrega”. Use objetivos de verificação para concluir a parte.',
      })
  }
  for (const section of sections) {
    if (
      section.completion?.submissionUpToDate &&
      section.workspaceBlockId &&
      studioIds.has(section.workspaceBlockId)
    )
      issues.push({
        sectionId: section.id,
        message:
          'Retire “Envio em dia” desta parte: o Estúdio ao vivo guarda o projeto sem uma entrega para a equipe.',
      })
  }
  return issues
}
