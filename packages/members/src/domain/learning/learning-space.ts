import type { CourseOrigin } from '@sistemazero/core/course/distribution'

/**
 * Jornada única (J7): o curso pertence ao espaço de aprendizagem deste tipo de sujeito?
 * - O perfil de estudo (criança) fica nos cursos Kids para a criança.
 * - A conta adulta fica nos outros cursos e também nos cursos da Jornada compartilhada: o curso
 *   canônico, que o adulto estuda no Família e no Escola, com o próprio progresso (as chaves dos
 *   fatos têm o tipo do sujeito desde a J2).
 * O app da sessão e o acesso continuam decidindo à parte (`courseServesSession`, a matrícula, a
 * chave-mestra e a Jornada).
 */
export function courseInLearningSpace(
  course: {
    audience: 'kids' | 'adult'
    learner?: 'child' | 'parents'
    origin?: CourseOrigin | null
  },
  kind: 'learner_profile' | 'adult_account',
  presentationAudience?: 'kids' | 'adult',
): boolean {
  const child = course.audience === 'kids' && (course.learner ?? 'child') === 'child'
  if ((presentationAudience ?? (kind === 'learner_profile' ? 'kids' : 'adult')) === 'kids')
    return child
  return !child || course.origin === 'shared_journey'
}
