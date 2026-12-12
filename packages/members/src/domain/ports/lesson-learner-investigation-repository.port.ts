import type {
  LessonInvestigationLabel,
  LessonInvestigationState,
} from '@sistemazero/core/learning/lesson-learner-investigations'

/** O que a tela grava em um teste do diário do Inventor (sem o dono, a aula e o id). */
export interface LessonInvestigationFields {
  sectionId: string | null
  caso: string
  esperava: string
  hipotese: string
  rotulo: LessonInvestigationLabel
  mudanca: string
  resultado: string
  estado: LessonInvestigationState
  spoken: boolean
}

/** Um teste do diário do Inventor como está na conta (`lesson_learner_investigations`). */
export interface StoredLessonInvestigation extends LessonInvestigationFields {
  id: string
  lessonId: string
  createdAt: Date
  updatedAt: Date
}

/** O teste recente do perfil todo, com a aula e o curso (Início e Meu espaço). */
export interface RecentLessonInvestigation extends StoredLessonInvestigation {
  lessonTitle: string
  courseSlug: string | null
}

/** O teste recente com o que o responsável precisa ler: a aula, o curso e a parte. */
export interface GuardianLessonInvestigation extends StoredLessonInvestigation {
  lessonTitle: string
  courseTitle: string
  /** O título da parte na estrutura publicada; `null` sem parte ou quando ela saiu da aula. */
  sectionTitle: string | null
}

export interface LessonInvestigationRepository {
  /** Os testes do perfil numa aula, do mais novo para o mais antigo. */
  listForLesson(profileId: string, lessonId: string): Promise<StoredLessonInvestigation[]>
  /**
   * Grava ou troca o teste `id` do perfil na aula. O mesmo id em outro perfil ou outra aula não é
   * tocado: devolve `null`. Depois de gravar, o perfil fica com no máximo `maxPerProfile` testes
   * (os de `updated_at` mais antigo saem).
   */
  upsert(
    profileId: string,
    lessonId: string,
    id: string,
    input: LessonInvestigationFields & { createdAt: Date; now: Date; maxPerProfile: number },
  ): Promise<StoredLessonInvestigation | null>
  /** Os mais recentes do perfil, com a aula e o curso. */
  recentForProfile(profileId: string, limit: number): Promise<RecentLessonInvestigation[]>
  /** Todos os testes guardados do perfil e quantos confirmaram a hipótese. */
  totals(profileId: string): Promise<{ testes: number; confirmadas: number }>
  /** Os mais recentes do perfil para o acompanhamento do responsável. */
  recentForGuardian(profileId: string, limit: number): Promise<GuardianLessonInvestigation[]>
}
