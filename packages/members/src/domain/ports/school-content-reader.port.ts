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
  libraryActivity(activityId: string): Promise<SchoolLibraryActivityRow | null>
  /** A tentativa mais nova de cada perfil com a origem `institution_assignment` da atividade. */
  assignmentAttempts(input: {
    institutionId: string
    assignmentId: string
    profileIds: readonly string[]
  }): Promise<SchoolAttemptRow[]>
}
