/**
 * Jornada única (J4): de onde vem o curso e para qual aplicativo ele vai.
 * - `shared_journey`: curso da Jornada do Criador, com autoria única; serve Kids, Família e Escola
 *   (destino nulo). É o curso canônico.
 * - `journey_copy`: cópia antiga `-adulto` de um curso da Jornada, com equivalência provada. Vale
 *   para o Família até a conversão do histórico (J5) e sai do catálogo com os leitores únicos (J7).
 * - `app_specific`: curso de um aplicativo só (curso para pais no Família, formação de
 *   professores no Escola, conteúdo infantil fora da Jornada no Kids).
 */
export const COURSE_ORIGINS = ['shared_journey', 'journey_copy', 'app_specific'] as const
export type CourseOrigin = (typeof COURSE_ORIGINS)[number]

export const COURSE_DESTINATIONS = ['kids', 'familia', 'escola'] as const
export type CourseDestination = (typeof COURSE_DESTINATIONS)[number]

/** Destino de um curso específico pelo público e pelo tipo de aluno (o preenchimento da 0250). */
export function legacyCourseDestination(course: {
  audience: 'kids' | 'adult'
  learner?: 'child' | 'parents'
}): CourseDestination {
  return course.audience === 'kids' && (course.learner ?? 'child') === 'child' ? 'kids' : 'familia'
}

/**
 * Distribuição de um curso que nasce fora da Jornada (cadastro, clone, cópia entre públicos e
 * promoção entre ambientes). Vira curso da Jornada só pela regra única do banco
 * (`members.sync_course_distribution()`): currículo publicado, equivalência provada ou seed.
 */
export function appSpecificDistribution(course: {
  audience: 'kids' | 'adult'
  learner?: 'child' | 'parents'
}): { origin: 'app_specific'; destination: CourseDestination } {
  return { origin: 'app_specific', destination: legacyCourseDestination(course) }
}
