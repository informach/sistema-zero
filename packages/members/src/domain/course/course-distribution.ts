import {
  type CourseDestination,
  type CourseDistributionChoice,
  type CourseOrigin,
  defaultCourseDestination,
} from '@sistemazero/core/course/distribution'
import type { SessionApp } from '@sistemazero/core/security'

/**
 * Jornada única (J4): de onde vem o curso e para qual aplicativo ele vai. A regra e os nomes vêm
 * do Core (`@sistemazero/core/course/distribution`), o mesmo que o Admin usa no cadastro.
 */
export {
  COURSE_DESTINATIONS,
  COURSE_DISTRIBUTION_CHOICES,
  COURSE_ORIGINS,
  type CourseDestination,
  type CourseDistributionChoice,
  type CourseOrigin,
  distributionChoiceRefusal,
} from '@sistemazero/core/course/distribution'

/** Destino de um curso específico pelo público e pelo tipo de aluno (o preenchimento da 0250). */
export function legacyCourseDestination(course: {
  audience: 'kids' | 'adult'
  learner?: 'child' | 'parents'
}): CourseDestination {
  return defaultCourseDestination(course)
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

/** A escolha que descreve o curso agora (`null` para a cópia antiga da Jornada). */
export function distributionChoiceOf(course: {
  origin?: CourseOrigin
  destination?: CourseDestination | null
  audience: 'kids' | 'adult'
  learner?: 'child' | 'parents'
}): CourseDistributionChoice | null {
  if (course.origin === 'shared_journey') return 'shared_journey'
  if (course.origin === 'journey_copy') return null
  return course.destination ?? legacyCourseDestination(course)
}

/** As colunas que a escolha grava. */
export function distributionFromChoice(choice: CourseDistributionChoice): {
  origin: 'shared_journey' | 'app_specific'
  destination: CourseDestination | null
} {
  return choice === 'shared_journey'
    ? { origin: 'shared_journey', destination: null }
    : { origin: 'app_specific', destination: choice }
}

/**
 * Jornada única (J7): o curso atende o público pedido pelo app (`?audience=` do Família e do
 * Kids)? O curso da Jornada compartilhada também atende o adulto.
 */
export function courseMatchesAudience(
  course: { audience: 'kids' | 'adult'; origin?: CourseOrigin | null },
  audience: 'kids' | 'adult',
): boolean {
  return (
    course.audience === audience || (audience === 'adult' && course.origin === 'shared_journey')
  )
}

/**
 * Jornada única (J4c): quem está estudando, pela sessão atestada pelo Auth e pelo gateway.
 * - `app`: o app da sessão (`x-auth-app`); `null` em token anterior à J4b.
 * - `subjectKind`: perfil (criança) ou conta adulta (`resolveLearnerSubjectKind`).
 * - `schoolStaff`: vínculo de equipe ativo com uma escola (claim `inst`, relida a cada emissão).
 * - `schoolStaffInstitutionIds` (E6): as escolas desse vínculo, para a Jornada do professor (a fonte
 *   `institution_link` de cada escola). Ausente = nenhuma.
 */
export interface CourseSession {
  app: SessionApp | null
  subjectKind: 'learner_profile' | 'adult_account'
  schoolStaff: boolean
  schoolStaffInstitutionIds?: readonly string[]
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

/** O parâmetro histórico é um filtro, nunca uma licença. Na Família o endereço
 * resolve os dois cadastros na própria leitura, inclusive na prévia da equipe. */
export function courseMatchesRead(
  course: Parameters<typeof courseServesSession>[0],
  audience: 'kids' | 'adult' | undefined,
  session?: CourseSession,
): boolean {
  if (session?.app === 'familia') {
    if (session.subjectKind !== 'adult_account') return false
    if (
      course.origin
        ? !courseServesSession(course, session)
        : legacyCourseDestination(course) !== 'familia'
    )
      return false
    if (audience === 'adult' && course.learner === 'parents') return true
  }
  return !audience || courseMatchesAudience(course, audience)
}
