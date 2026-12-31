import type {
  FamilyInterestMap,
  LearningAttemptView,
  LearningBlockProgress,
  LearningTopicSummary,
  LessonLearningProgress,
  LessonSection,
  SectionProgressRecord,
} from '@sistemazero/core/learning'
import type { CourseAudience } from '../course/course'

export interface LessonStructure {
  revision: string
  sections: LessonSection[]
}
/**
 * Os fatos do Mapa de habilidades de uma criança num período (Famílias e Escolas, lote 6): as
 * partes de aula concluídas, as verificações do projeto (só o resultado de cada objetivo) e a
 * estrutura PUBLICADA das aulas citadas, que diz o que cada parte e cada objetivo pratica. A
 * marcação é lida de agora: marcar uma aula depois também conta o que a criança já fez.
 */
export interface SkillFacts {
  lessons: { lessonId: string; lessonTitle: string; sections: LessonSection[] }[]
  completions: { lessonId: string; sectionId: string; completedAt: Date }[]
  verifications: {
    lessonId: string
    sectionId: string
    createdAt: Date
    results: { checkId: string; passed: boolean }[]
  }[]
  /**
   * Objetivos das partes lidas que já tinham passado ANTES das verificações lidas: não contam de
   * novo (reabrir um projeto antigo e verificar não soma outra vez o que já foi cumprido).
   */
  passedBefore: { lessonId: string; sectionId: string; checkId: string }[]
}

/** Lê os resultados guardados numa verificação (`payload.results`), sem confiar no formato. */
export function verificationResults(value: unknown): { checkId: string; passed: boolean }[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const row = item as { checkId?: unknown; passed?: unknown } | null
    return row && typeof row.checkId === 'string' && typeof row.passed === 'boolean'
      ? [{ checkId: row.checkId, passed: row.passed }]
      : []
  })
}

export interface LearningOwner {
  userId: string
  accountId: string | null
  /** Dono qualificado (Jornada única): perfil e adulto de UUID igual não se misturam. */
  subjectKind: 'learner_profile' | 'adult_account'
}
export interface SaveLearningProgress extends LearningOwner {
  lessonId: string
  progress: LearningBlockProgress
  /** Compare under the owner transaction lock; null means no checkpoint for this revision. */
  expectedExperienceSequence?: number | null
}
export interface LearningRepository {
  listEvidence(
    owner: LearningOwner,
    lessonId: string,
    beforeId?: string,
  ): Promise<import('@sistemazero/core/learning').LessonEvidence[]>
  getEvidence(
    owner: LearningOwner,
    lessonId: string,
    id: string,
  ): Promise<import('@sistemazero/core/learning').LessonEvidence | null>
  getSectionProgress(owner: LearningOwner, lessonId: string): Promise<SectionProgressRecord[]>
  saveSectionProgress(
    owner: LearningOwner,
    lessonId: string,
    structureRevision: string,
    records: SectionProgressRecord[],
    blockRevisions: { id: string; revision: string }[],
    evidence?: import('@sistemazero/core/learning').LessonEvidence,
  ): Promise<void>
  getStructure(lessonId: string): Promise<LessonStructure | null>
  saveStructure(
    lessonId: string,
    expectedRevision: string | null,
    sections: LessonSection[],
  ): Promise<LessonStructure | null>
  getProgress(owner: LearningOwner, lessonId: string): Promise<LessonLearningProgress>
  /** Os temas do Conheça a aula que o dono já fez, em QUALQUER aula (não repetir entre aulas). */
  listConhecaTemasFeitos(owner: LearningOwner): Promise<string[]>
  getFamilyInterests(owner: LearningOwner, courseId: string): Promise<FamilyInterestMap | undefined>
  saveNavigation(
    owner: LearningOwner,
    lessonId: string,
    sectionId: string,
    options?: { opening?: boolean },
  ): Promise<void>
  saveProgress(input: SaveLearningProgress): Promise<LearningBlockProgress>
  recordMaterialDownload(
    input: LearningOwner & {
      lessonId: string
      blockId: string
      revision: string
      itemId: string
      at: Date
    },
  ): Promise<LearningBlockProgress>
  findAttempt(owner: LearningOwner, id: string): Promise<LearningAttemptView | null>
  recordAttempt(
    owner: LearningOwner,
    lessonId: string,
    attempt: LearningAttemptView,
  ): Promise<LearningBlockProgress>
  listAttempts(owner: LearningOwner, lessonId: string): Promise<LearningAttemptView[]>
  listActiveAccounts(audience: CourseAudience, since: Date, until: Date): Promise<string[]>
  listProfileIdsByAccount(accountId: string, audience: CourseAudience): Promise<string[]>
  weeklyTopics(
    accountId: string,
    userId: string,
    audience: CourseAudience,
    since: Date,
    until: Date,
  ): Promise<LearningTopicSummary[]>
  /** Fatos do Mapa de habilidades (lote 6), dos cursos publicados da vitrine. */
  skillFacts(
    accountId: string,
    userId: string,
    audience: CourseAudience,
    since: Date,
    until: Date,
  ): Promise<SkillFacts>
}
