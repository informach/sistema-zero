import { type Course, previousCourseApp } from '../../domain/course/course'
import type { EntitlementAggregate } from '../../domain/entitlement/entitlement.aggregate'
import { activeCoursePurchase } from '../../domain/entitlement/independent-course-access'

/** Identifica o par compra/curso sem colocar o id da matrícula ou o pagamento no endereço do Kids.
 * A referência orienta a navegação. A aula sempre exige a própria autorização de estudo. */
export async function purchaseEntry(courseId: string, entitlementId: string) {
  const bytes = new TextEncoder().encode(
    JSON.stringify(['curso-comprado', courseId, entitlementId]),
  )
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function previousCourseItems(
  accountId: string,
  rights: readonly EntitlementAggregate[],
  courses: readonly Course[],
  at: Date,
) {
  const bySlug = new Map(courses.map((course) => [course.slug, course]))
  return Promise.all(
    rights.flatMap((item) => {
      const course = item.courseRef ? bySlug.get(item.courseRef) : undefined
      if (!course || !activeCoursePurchase(item, accountId, at)) return []
      const app = previousCourseApp(course)
      if (!app) return []
      return [
        purchaseEntry(course.id, item.id).then((entry) => ({
          entry,
          paymentId: item.toSnapshot().sourceId,
          slug: course.slug,
          title: course.title,
          app,
          expiresAt: item.expiresAt?.toISOString() ?? null,
        })),
      ]
    }),
  )
}
