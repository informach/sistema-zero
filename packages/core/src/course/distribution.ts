/**
 * Jornada única (J4/J6): de onde vem o curso e para qual aplicativo ele vai. A mesma regra no
 * Members (que grava e confere) e no Admin (que mostra a escolha do cadastro).
 * - `shared_journey`: curso da Jornada do Criador, com autoria única; serve Kids, Família e Escola
 *   (destino nulo). É o curso canônico: Kids, gravado, para a criança; o adulto também o estuda.
 * - `journey_copy`: cópia antiga `-adulto` de um curso da Jornada, com equivalência provada. Não é
 *   escolha do cadastro: sai do catálogo com os leitores únicos.
 * - `app_specific`: curso de um aplicativo só (curso para pais no Família, formação de
 *   professores no Escola, conteúdo infantil fora da Jornada no Kids).
 */
export const COURSE_ORIGINS = ['shared_journey', 'journey_copy', 'app_specific'] as const
export type CourseOrigin = (typeof COURSE_ORIGINS)[number]

export const COURSE_DESTINATIONS = ['kids', 'familia', 'escola'] as const
export type CourseDestination = (typeof COURSE_DESTINATIONS)[number]

/**
 * A escolha do cadastro do curso no Admin: "Curso da Jornada compartilhada" ou "curso específico"
 * do Kids, do Família ou do Escola.
 */
export const COURSE_DISTRIBUTION_CHOICES = ['shared_journey', ...COURSE_DESTINATIONS] as const
export type CourseDistributionChoice = (typeof COURSE_DISTRIBUTION_CHOICES)[number]

export interface CourseShape {
  audience: 'kids' | 'adult'
  learner?: 'child' | 'parents'
  modality?: 'recorded' | 'live'
}

/** O destino de um curso específico pelo público e pelo "Para quem" (o preenchimento da J4). */
export function defaultCourseDestination(course: CourseShape): 'kids' | 'familia' {
  return course.audience === 'kids' && (course.learner ?? 'child') === 'child' ? 'kids' : 'familia'
}

/**
 * A escolha confere com o público, o "Para quem" e a modalidade do curso? Devolve a recusa em
 * português, ou `null` quando confere. A Jornada compartilhada é o curso Kids gravado para a
 * criança; o Família recebe curso adulto ou para pais; o Escola recebe a formação do professor
 * (público adulto).
 */
export function distributionChoiceRefusal(
  course: CourseShape,
  choice: CourseDistributionChoice,
): string | null {
  const child = course.audience === 'kids' && (course.learner ?? 'child') === 'child'
  if (choice === 'shared_journey')
    return child && (course.modality ?? 'recorded') === 'recorded'
      ? null
      : 'Curso da Jornada compartilhada é um curso Kids gravado, para a criança.'
  if (choice === 'kids')
    return child ? null : 'Curso específico do Kids é um curso Kids para a criança.'
  if (choice === 'familia')
    return child ? 'Curso específico do Família é um curso adulto ou um curso para pais.' : null
  return course.audience === 'adult'
    ? null
    : 'Curso específico do Escola é a formação do professor, no público adulto.'
}

/** Filtro editorial. Uma origem compartilhada aparece em cada visão de aplicativo.
 * As cópias históricas só aparecem na gestão, nunca como outra Jornada. */
export const COURSE_CATALOGS = [...COURSE_DESTINATIONS, 'shared_journey', 'legacy', 'all'] as const
export type CourseCatalog = (typeof COURSE_CATALOGS)[number]
export type CoursePlacement =
  | { origin: 'app_specific'; destination: CourseDestination }
  | { origin: 'shared_journey'; destination: null }
  | { origin: 'journey_copy'; destination: 'familia' }

export function isCourseCatalog(raw: unknown): raw is CourseCatalog {
  return COURSE_CATALOGS.some((c) => c === raw)
}
export function inCourseCatalog(course: CoursePlacement, filter: CourseCatalog): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'legacy':
      return course.origin === 'journey_copy'
    case 'shared_journey':
      return course.origin === 'shared_journey'
    default:
      return (
        course.origin === 'shared_journey' ||
        (course.origin === 'app_specific' && course.destination === filter)
      )
  }
}

/** Tradução para os campos de autoria ainda consumidos pelo comércio e pela jornada.
 * Não aplicar sobre um curso existente ao salvar título, capa ou descrição. */
export function newCourseFor(choice: CourseDestination) {
  switch (choice) {
    case 'familia':
      return { audience: 'kids', learner: 'parents', distribution: choice } as const
    case 'escola':
      return { audience: 'adult', learner: 'child', distribution: choice } as const
    case 'kids':
      return { audience: 'kids', learner: 'child', distribution: choice } as const
  }
}
