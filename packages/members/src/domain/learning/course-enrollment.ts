import type { CourseAudience } from '../course/course'
import type { EntitlementAggregate } from '../entitlement/entitlement.aggregate'

/** Mesma escolha V1 por matrícula específica/chave real; nunca cria uma matrícula para equipe. */
export function courseEnrollments(
  active: readonly EntitlementAggregate[],
  audience: CourseAudience,
) {
  let master: EntitlementAggregate | null = null
  const bySlug = new Map<string, EntitlementAggregate>(),
    masterType = audience === 'kids' ? 'all_kids_courses' : 'all_courses'
  for (const item of active) {
    if (item.accessType === masterType) {
      master = stronger(item, master)
      continue
    }
    if (item.accessType === 'course' && item.courseRef)
      bySlug.set(item.courseRef, stronger(item, bySlug.get(item.courseRef) ?? null))
  }
  return {
    master,
    bySlug,
    forCourse: (slug: string) => {
      const specific = bySlug.get(slug)
      return specific ? stronger(specific, master) : master
    },
  }
}
function stronger(a: EntitlementAggregate, b: EntitlementAggregate | null): EntitlementAggregate {
  if (!b || a.expiresAt === null) return a
  if (b.expiresAt === null) return b
  return a.expiresAt.getTime() > b.expiresAt.getTime() ? a : b
}
