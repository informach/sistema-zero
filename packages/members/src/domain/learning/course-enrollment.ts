import type { CourseAudience } from '../course/course'
import { EntitlementAccessUnavailableError } from '../entitlement/entitlement-access-definition'
import type { EntitlementReadModel } from '../entitlement/entitlement-read-model'

/** Mesma escolha V1 por matrícula específica/chave real; nunca cria uma matrícula para equipe. */
export function courseEnrollments(
  active: readonly EntitlementReadModel[],
  audience: CourseAudience,
  /**
   * Jornada única (J7): slug da cópia antiga `-adulto` → slug do canônico, depois da conversão do
   * histórico. A matrícula da cópia vale no canônico (a compra continua a mesma).
   */
  aliases?: ReadonlyMap<string, string>,
) {
  let master: EntitlementReadModel | null = null
  const bySlug = new Map<string, EntitlementReadModel>(),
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
 * vale para o adulto (os produtos são vendidos à parte). Recebe só leituras com acesso atual
 * comprovado (`listActiveByUser`); a janela vem da resolução de cada uma.
 */
export function adultSharedJourneyEntitlement(
  slug: string,
  active: readonly EntitlementReadModel[],
  reading: AdultJourneyReading,
): EntitlementReadModel | null {
  if (!reading.converted) return null
  let best: EntitlementReadModel | null = null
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
