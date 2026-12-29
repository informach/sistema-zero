import { FAMILY_TIER_NEUTRAL_COMMUNITY_REFS } from '@sistemazero/core/family-tier'

/**
 * Inventário semântico dos direitos antigos (matrículas do Members) para a migração explícita
 * (P1-05/P1-20). Só classifica: não concede, não relê preço nem catálogo atual e nunca infere
 * o plano completo por ausência de classificação (proposta técnica, cap. 06 e cap. 04).
 */
export const LEGACY_TOOL_REFS = {
  'estudio-completo': 'studio',
  pinta: 'pinta',
  molda: 'molda',
  pensa: 'pensa',
} as const satisfies Record<string, 'studio' | 'pinta' | 'molda' | 'pensa'>

export type LegacyToolRef = keyof typeof LEGACY_TOOL_REFS

export function legacyToolOf(ref: string): (typeof LEGACY_TOOL_REFS)[LegacyToolRef] | null {
  return Object.hasOwn(LEGACY_TOOL_REFS, ref) ? LEGACY_TOOL_REFS[ref as LegacyToolRef] : null
}

export const LEGACY_RIGHT_CLASSES = [
  'kids_journey',
  'kids_course',
  'kids_free_tool',
  'adult_scope',
  'institution_origin',
  'visitor_neutral',
  'community_space',
  'not_access',
  'needs_review',
] as const
export type LegacyRightClass = (typeof LEGACY_RIGHT_CLASSES)[number]

export type LegacyRight = Readonly<{
  accessType: string
  courseRef: string | null
  sourceId: string
}>

/** Classe determinística de uma matrícula ativa; o que não se encaixa vai para revisão. */
export function classifyLegacyRight(right: LegacyRight): LegacyRightClass {
  if (right.sourceId.startsWith('institution:')) return 'institution_origin'
  switch (right.accessType) {
    case 'all_kids_courses':
      return 'kids_journey'
    case 'all_courses':
      return 'adult_scope'
    case 'course':
      return right.courseRef ? 'kids_course' : 'needs_review'
    case 'community': {
      const ref = right.courseRef
      if (!ref) return 'needs_review'
      if ((FAMILY_TIER_NEUTRAL_COMMUNITY_REFS as readonly string[]).includes(ref))
        return 'visitor_neutral'
      if (ref.startsWith('adult-')) return 'adult_scope'
      if (legacyToolOf(ref)) return 'kids_free_tool'
      return 'community_space'
    }
    case 'download':
    case 'external':
    case 'none':
      return 'not_access'
    default:
      return 'needs_review'
  }
}
