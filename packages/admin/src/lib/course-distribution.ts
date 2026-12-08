import {
  type CourseDistributionChoice,
  defaultCourseDestination,
  distributionChoiceRefusal,
} from '@sistemazero/core/course/distribution'
import type { CourseView } from './types'

export type { CourseDistributionChoice }

/** Os nomes da origem do curso no cadastro e na lista (o canônico vale no Kids, no Família e no Escola). */
export const COURSE_DISTRIBUTION_LABELS: Record<CourseDistributionChoice, string> = {
  shared_journey: 'Curso canônico (Kids, Família e Escola)',
  kids: 'Curso específico do Kids',
  familia: 'Curso específico do Família',
  escola: 'Curso específico do Escola',
}
/** O selo curto da lista de cursos. */
export const COURSE_DISTRIBUTION_BADGES: Record<CourseDistributionChoice | 'journey_copy', string> =
  {
    shared_journey: 'Canônico',
    kids: 'Só no Kids',
    familia: 'Só no Família',
    escola: 'Só no Escola',
    journey_copy: 'Cópia antiga da Jornada',
  }

interface FormShape {
  audience: string
  learner: 'child' | 'parents'
  modality: 'recorded' | 'live'
}
const shape = (form: FormShape) => ({
  audience: form.audience === 'kids' ? ('kids' as const) : ('adult' as const),
  learner: form.learner,
  modality: form.modality,
})

/** A origem gravada do curso (`journey_copy` para a cópia antiga; `null` em Members antigo). */
export function courseDistributionOf(
  course: Pick<CourseView, 'origin' | 'destination' | 'audience' | 'learner'>,
): CourseDistributionChoice | 'journey_copy' | null {
  if (!course.origin) return null
  if (course.origin === 'shared_journey' || course.origin === 'journey_copy') return course.origin
  return (
    course.destination ??
    defaultCourseDestination({
      audience: course.audience === 'kids' ? 'kids' : 'adult',
      learner: course.learner,
    })
  )
}

/** A escolha vale para o público, o "Para quem" e a modalidade do formulário? (A regra do Core.) */
export function distributionRefusal(form: FormShape, choice: CourseDistributionChoice) {
  return distributionChoiceRefusal(shape(form), choice)
}

/** Quando o formulário muda, a escolha que deixou de valer volta ao padrão do público. */
export function adjustedDistribution(
  form: FormShape,
  choice: CourseDistributionChoice,
): CourseDistributionChoice {
  return distributionRefusal(form, choice) ? defaultCourseDestination(shape(form)) : choice
}
