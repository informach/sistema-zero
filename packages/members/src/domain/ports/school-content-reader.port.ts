import type {
  SchoolAttemptRow,
  SchoolLessonRow,
  SchoolLibraryActivityRow,
} from '../school-content/school-content'

/**
 * Sistema Zero Escola, lote E4: as leituras do Members para a atividade da escola (só leitura; nada
 * aqui escreve nem mexe em XP, acesso ou progresso).
 */
export interface SchoolContentReader {
  lesson(lessonId: string): Promise<SchoolLessonRow | null>
  /**
   * A revisão da estrutura de cada aula que tem estrutura (`lesson_structures.revision`, a mesma do
   * `getStructure`), numa leitura só. A aula sem estrutura fica de fora.
   */
  structureRevisions(lessonIds: readonly string[]): Promise<Map<string, string>>
  libraryActivity(activityId: string): Promise<SchoolLibraryActivityRow | null>
  /** A tentativa mais nova de cada perfil com a origem `institution_assignment` da atividade. */
  assignmentAttempts(input: {
    institutionId: string
    assignmentId: string
    profileIds: readonly string[]
  }): Promise<SchoolAttemptRow[]>
}
