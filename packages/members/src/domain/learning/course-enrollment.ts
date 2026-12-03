import type { CourseAudience } from '../course/course'
import { EntitlementAccessUnavailableError } from '../entitlement/entitlement-access-definition'
import type { EntitlementReadModel } from '../entitlement/entitlement-read-model'

/** Mesma escolha V1 por matrícula específica/chave real; nunca cria uma matrícula para equipe. */
export function courseEnrollments(
  active: readonly EntitlementReadModel[],
  audience: CourseAudience,
) {
  let master: EntitlementReadModel | null = null
  const bySlug = new Map<string, EntitlementReadModel>(),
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
function stronger(a: EntitlementReadModel, b: EntitlementReadModel | null): EntitlementReadModel {
  const end = (item: EntitlementReadModel) => {
    if (item.resolution.status !== 'active') throw new EntitlementAccessUnavailableError()
    return item.resolution.window.endsAt
  }
  const aEnd = end(a)
  if (!b || aEnd === null) return a
  const bEnd = end(b)
  if (bEnd === null) return b
  return Date.parse(aEnd) > Date.parse(bEnd) ? a : b
}
