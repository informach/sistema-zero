import {
  type CreatorJourneyCurriculum,
  CreatorJourneyCurriculumSchema,
  creatorJourneyCourseIds,
} from '@sistemazero/core/journey'

/**
 * Jornada única (J3): o currículo da fonte única cita os cursos canônicos (Kids). Até a
 * distribuição (J4) e a conversão do histórico (J5), o adulto estuda as cópias `-adulto` e tem as
 * conquistas gravadas com os IDs delas; a Jornada adulta recebe a revisão traduzida pelas
 * equivalências provadas (J1). Tradução parcial não existe: o currículo tem forma fixa, e um curso
 * sem prova deixaria uma fase ou maestria sem curso. Faltando prova, a Jornada adulta não muda.
 */
export type CurriculumTranslation =
  | { ok: true; curriculum: CreatorJourneyCurriculum }
  | { ok: false; missingCourseIds: string[] }

/** Todos os cursos citados no currículo, inclusive o das liberações "depois do curso". */
export function curriculumCourseIds(curriculum: CreatorJourneyCurriculum): string[] {
  const ids = new Set(creatorJourneyCourseIds(curriculum).map((id) => id.toLowerCase()))
  for (const stage of curriculum.stages)
    for (const grant of stage.grants)
      if (grant.after === 'course') ids.add(grant.courseId.toLowerCase())
  return [...ids].sort()
}

/**
 * Canônico → cópia adulta, a partir das equivalências gravadas (cópia → canônico). Canônico com
 * mais de uma cópia é ambíguo e fica fora: não há como escolher qual o adulto estuda.
 */
export function adultCopiesByCanonical(
  equivalences: readonly { legacyCourseId: string; canonicalCourseId: string }[],
): Map<string, string> {
  const byCanonical = new Map<string, Set<string>>()
  for (const row of equivalences) {
    const canonical = row.canonicalCourseId.toLowerCase()
    const copies = byCanonical.get(canonical) ?? new Set<string>()
    copies.add(row.legacyCourseId.toLowerCase())
    byCanonical.set(canonical, copies)
  }
  const out = new Map<string, string>()
  for (const [canonical, copies] of byCanonical)
    if (copies.size === 1) out.set(canonical, [...copies][0]!)
  return out
}

export function translateCreatorCurriculum(
  curriculum: CreatorJourneyCurriculum,
  copies: ReadonlyMap<string, string>,
): CurriculumTranslation {
  const ids = curriculumCourseIds(curriculum)
  const missingCourseIds = ids.filter((id) => !copies.has(id))
  if (missingCourseIds.length) return { ok: false, missingCourseIds }
  const cited = new Set(ids)
  const replace = (value: unknown): unknown => {
    if (typeof value === 'string') {
      const key = value.toLowerCase()
      return cited.has(key) ? copies.get(key) : value
    }
    if (Array.isArray(value)) return value.map(replace)
    if (value && typeof value === 'object')
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replace(v)]))
    return value
  }
  // O esquema confere de novo a forma (cursos repetidos, dependências das liberações).
  return { ok: true, curriculum: CreatorJourneyCurriculumSchema.parse(replace(curriculum)) }
}
