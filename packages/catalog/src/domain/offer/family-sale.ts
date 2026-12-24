import { parentSchoolCourse } from '@sistemazero/core/course/parent-school'
import { isCourseGift, STANDALONE_COURSE_ACCESS } from '@sistemazero/core/course/standalone'
import type { ProductAggregate } from '../product/product.aggregate'
import type { ResolvedEntitlement } from '../services/resolve-entitlements'
import type { OfferAggregate } from './offer.aggregate'

/** O cadastro da Escola de Pais também é Kids. Só a venda direta do curso
 * correspondente pode entregar um curso isolado, inclusive dentro de combos. */
export function allowsCourseSale(
  product: ProductAggregate,
  offer: OfferAggregate,
  items: readonly ResolvedEntitlement[],
) {
  // Campanhas não passam no gate de cotação paga. Preservar a leitura do presente.
  if (product.audience !== 'kids' || isCourseGift(offer.slug)) return true
  // O plano por código é resgatado, não é a assinatura da vitrine.
  if (product.sku === 'plano-familia-codigo') return true
  if (product.sku === 'comunidade-dos-criadores') return false
  const courses = items.filter((item) => item.kind === 'course')
  if (product.kind !== 'course') return courses.length === 0
  const delivery = product.fulfillment
  return (
    offer.pricingMode === 'one_time' &&
    offer.accessMode === STANDALONE_COURSE_ACCESS.accessMode &&
    offer.accessDurationUnit === STANDALONE_COURSE_ACCESS.accessDurationUnit &&
    offer.accessDurationValue === STANDALONE_COURSE_ACCESS.accessDurationValue &&
    delivery?.accessType === 'course' &&
    delivery.courseRef === product.sku &&
    parentSchoolCourse(product.sku) !== undefined &&
    courses.length === 1 &&
    courses[0]?.productId === product.id
  )
}
