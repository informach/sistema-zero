/**
 * Sistema Zero Escola, lote A3 (05/12/2026): o que o Members lê para quem dá aula no app Escola.
 * Só leitura: as conclusões da PRÓPRIA conta adulta de quem pede (a Jornada do professor) e o
 * catálogo da Biblioteca Escolar (conteúdo de autoria, igual para todas as escolas).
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
}
