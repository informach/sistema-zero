/** Tipo do dono de um fato de aula (Jornada única): perfil de criança ou conta adulta. */
export type LessonFactKind = 'learner_profile' | 'adult_account'

/** Dono qualificado de um fato de aula: o mesmo UUID pode existir como perfil e como conta. */
export interface LessonFactOwner {
  userId: string
  subjectKind: LessonFactKind
}

/** Namespace do trabalho do sujeito já autorizado, independente da vitrine do curso. */
export function lessonFactAudience(kind: LessonFactKind): 'kids' | 'adult' {
  return kind === 'learner_profile' ? 'kids' : 'adult'
}

/**
 * Jornada única: dono dos fatos de aula nos caminhos ANTIGOS (serviços que recebem só o `userId`).
 * Esses caminhos sempre recusaram a leitura cruzada pelo público do curso, então o tipo de sujeito
 * é o do curso: Kids com aluno criança = perfil; qualquer outro = conta adulta. É a mesma regra do
 * preenchimento histórico (migration 0243). O caminho nativo usa o sujeito da sessão.
 */
export function legacyLessonFactKind(course: {
  audience: 'kids' | 'adult'
  learner?: 'child' | 'parents'
}): LessonFactKind {
  return course.audience === 'kids' && (course.learner ?? 'child') === 'child'
    ? 'learner_profile'
    : 'adult_account'
}

/**
 * Dono de fato pelo público, para leitores que recebem só o público do recorte (relatórios, aula
 * ao vivo): Kids = perfil; adulto = conta. Nunca pelo par (usuário, conta): um perfil pode ter o
 * mesmo UUID da conta que o criou.
 */
export function lessonFactKindOfAudience(audience: 'kids' | 'adult'): LessonFactKind {
  return audience === 'kids' ? 'learner_profile' : 'adult_account'
}
