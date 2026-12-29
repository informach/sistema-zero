/** Período de uma compra avulsa. Meses de calendário, contados da liberação. */
export const STANDALONE_COURSE_ACCESS = {
  accessMode: 'fixed',
  accessDurationValue: 6,
  accessDurationUnit: 'months',
} as const

/** Regra das novas ofertas. Uma compra antiga conserva o prazo mais curto do contrato. */
export function hasStandaloneCourseTerm(offer: {
  accessMode: string | null
  accessDurationValue: number | null
  accessDurationUnit: string | null
}): boolean {
  return (
    offer.accessMode === STANDALONE_COURSE_ACCESS.accessMode &&
    offer.accessDurationValue === STANDALONE_COURSE_ACCESS.accessDurationValue &&
    offer.accessDurationUnit === STANDALONE_COURSE_ACCESS.accessDurationUnit
  )
}

/** Ofertas exclusivas das campanhas, nunca elegíveis para uma cotação paga. */
export function isCourseGift(slug: string): boolean {
  return (
    slug === 'cade-todo-mundo-7-dias' ||
    slug === 'cade-todo-mundo-adulto-7-dias' ||
    slug === 'transformando-o-vilao-em-aliado-presente'
  )
}

export function isCourseSale(kind: string, pricingMode: string, slug: string): boolean {
  return kind === 'course' && pricingMode === 'one_time' && !isCourseGift(slug)
}
