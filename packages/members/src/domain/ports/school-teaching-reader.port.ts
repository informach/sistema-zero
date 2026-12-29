import type { SocioemotionalSkill } from '@sistemazero/core/socioemotional'

/**
 * Sistema Zero Escola, lote A3 (05/12/2026): o que o Members lê para quem dá aula no app Escola.
 * Só leitura: as conclusões da PRÓPRIA conta adulta de quem pede, o catálogo da Biblioteca Escolar
 * e as marcações dos cursos (conteúdo de autoria, igual para todas as escolas).
 */
export interface SchoolTeachingLibraryRow {
  library: { id: string; title: string; description: string | null } | null
  /** As atividades com revisão publicada e sem retirada que bloqueia a execução. */
  activities: { activityId: string; revisionId: string; title: string; content: unknown }[]
}

export interface SchoolTeachingReader {
  /** As conclusões da conta adulta (`subject_kind = 'adult_account'`) nas aulas pedidas. */
  adultCompletions(accountId: string, lessonIds: readonly string[]): Promise<Map<string, Date>>
  /** A biblioteca publicada com este slug e as atividades no ar, em ordem de título. */
  libraryActivities(slug: string): Promise<SchoolTeachingLibraryRow>
  /**
   * Trilhas por faixa (U3): as marcações de cada curso pedido (as habilidades da BNCC, na ordem da
   * autoria, e as competências socioemocionais). O curso sem marcação não aparece no mapa.
   */
  courseMarks(courseIds: readonly string[]): Promise<Map<string, SchoolCourseMarks>>
  /** O curso de cada aula pedida (a aula que não existe não aparece). */
  lessonCourses(lessonIds: readonly string[]): Promise<Map<string, string>>
}

/** As marcações de um curso (T5): a BNCC do curso e as competências socioemocionais. */
export interface SchoolCourseMarks {
  bnccCodes: string[]
  socioSkills: SocioemotionalSkill[]
}
