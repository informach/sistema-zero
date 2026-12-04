import type { SessionApp } from '@sistemazero/core/security'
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

/**
 * Jornada única (J4c): quem está estudando, pela sessão atestada pelo Auth e pelo gateway.
 * - `app`: o app da sessão (`x-auth-app`); `null` em token anterior à J4b.
 * - `subjectKind`: perfil (criança) ou conta adulta (`resolveLearnerSubjectKind`).
 * - `schoolStaff`: vínculo de equipe ativo com uma escola (claim `inst`, relida a cada emissão).
 */
export interface CourseSession {
  app: SessionApp | null
  subjectKind: 'learner_profile' | 'adult_account'
  schoolStaff: boolean
}

/**
 * O curso serve esta sessão? Só restringe: a matrícula, a chave-mestra e a Jornada continuam
 * decidindo depois. Curso sem distribuição conhecida (objeto antigo) não muda nada.
 * - Jornada compartilhada: o canônico (Kids com criança) serve a criança no Kids e o adulto no
 *   Família e no Escola.
 * - Cópia da Jornada: só o adulto, no Família (até a conversão da J5 e os leitores da J7).
 * - Específico: só no app de destino. O curso para pais (destino Família) segue aberto ao
 *   responsável no Kids (Aprender dos pais) até a frente Família assumir essa área. O curso do
 *   Escola exige também o vínculo de equipe.
 * Sem o app (token anterior à J4b ou sessão sem app, como o desktop de marketing), vale o
 * público do curso, como antes: o canônico só para a criança; o curso do Escola fecha.
 */
export function courseServesSession(
  course: {
    origin?: CourseOrigin
    destination?: CourseDestination | null
    audience: 'kids' | 'adult'
    learner?: 'child' | 'parents'
  },
  session: CourseSession,
): boolean {
  if (!course.origin) return true
  const adult = session.subjectKind === 'adult_account'
  if (course.origin === 'shared_journey')
    return session.app === null ? !adult : adult ? session.app !== 'kids' : session.app === 'kids'
  if (course.origin === 'journey_copy') return adult && (session.app ?? 'familia') === 'familia'
  const destination = course.destination ?? legacyCourseDestination(course)
  // O curso do Escola não tem régua de público para cair: sem o app e o vínculo, fecha.
  if (destination === 'escola') return adult && session.app === 'escola' && session.schoolStaff
  if (session.app === null) return true
  if (destination === 'familia')
    return (
      adult &&
      (session.app === 'familia' || (session.app === 'kids' && course.learner === 'parents'))
    )
  return !adult && session.app === 'kids'
}
