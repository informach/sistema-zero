import type { CourseAudience } from '../course/course'
import type { EntitlementAggregate } from '../entitlement/entitlement.aggregate'

/** Mesma escolha V1 por matrícula específica/chave real; nunca cria uma matrícula para equipe. */
export function courseEnrollments(
  active: readonly EntitlementAggregate[],
  audience: CourseAudience,
  /**
   * Jornada única (J7): slug da cópia antiga `-adulto` → slug do canônico, depois da conversão do
   * histórico. A matrícula da cópia vale no canônico (a compra continua a mesma).
   */
  aliases?: ReadonlyMap<string, string>,
) {
  let master: EntitlementAggregate | null = null
  const bySlug = new Map<string, EntitlementAggregate>(),
    masterType = audience === 'kids' ? 'all_kids_courses' : 'all_courses'
  for (const item of active) {
    if (item.accessType === masterType) {
      master = stronger(item, master)
      continue
    }
    if (item.accessType === 'course' && item.courseRef) {
      const ref = aliases?.get(item.courseRef) ?? item.courseRef
      bySlug.set(ref, stronger(item, bySlug.get(ref) ?? null))
    }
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
/**
 * Jornada única (J7): o estado da conversão do histórico para as leituras do adulto. Depois dela,
 * `aliases` leva o slug da cópia antiga `-adulto` ao slug do canônico.
 */
export interface AdultJourneyReading {
  converted: boolean
  aliases: ReadonlyMap<string, string>
}
export const NO_ADULT_JOURNEY_READING: AdultJourneyReading = {
  converted: false,
  aliases: new Map(),
}

/**
 * Jornada única (J7): o que dá ao adulto o curso canônico da Jornada compartilhada. Só depois da
 * conversão do histórico, e só a compra da cópia `-adulto` (pelo apelido) ou a chave-mestra do
 * adulto (`all_courses`). A compra pelo slug do próprio canônico é a do Kids, para a criança, e não
 * vale para o adulto (os produtos são vendidos à parte).
 */
export function adultSharedJourneyEntitlement(
  slug: string,
  active: readonly EntitlementAggregate[],
  reading: AdultJourneyReading,
): EntitlementAggregate | null {
  if (!reading.converted) return null
  let best: EntitlementAggregate | null = null
  for (const item of active) {
    if (item.accessType === 'all_courses') best = stronger(item, best)
    else if (
      item.accessType === 'course' &&
      item.courseRef &&
      reading.aliases.get(item.courseRef) === slug
    )
      best = stronger(item, best)
  }
  return best
}

/** As cópias `-adulto` que levam a este canônico (a compra avulsa delas vale nele). */
export function adultJourneyCopySlugs(slug: string, reading: AdultJourneyReading): string[] {
  return [...reading.aliases].filter(([, canonical]) => canonical === slug).map(([copy]) => copy)
}

function stronger(a: EntitlementAggregate, b: EntitlementAggregate | null): EntitlementAggregate {
  if (!b || a.expiresAt === null) return a
  if (b.expiresAt === null) return b
  return a.expiresAt.getTime() > b.expiresAt.getTime() ? a : b
}
