import {
  FAMILY_COVERAGE_CLOCK_SKEW_SECONDS,
  type FamilyQuoteCoverage,
} from '@sistemazero/core/family-commerce'
import type { FamilyDraftOffer } from './pricing-table'

export type EligibilityItem = Readonly<{ draft: FamilyDraftOffer; quantity: number }>

function sameTerm(a: FamilyDraftOffer, b: FamilyDraftOffer) {
  return (
    a.pricingMode === b.pricingMode &&
    a.billingIntervalMonths === b.billingIntervalMonths &&
    a.accessPolicy.mode === b.accessPolicy.mode &&
    (a.accessPolicy.mode !== 'fixed' ||
      (b.accessPolicy.mode === 'fixed' && a.accessPolicy.months === b.accessPolicy.months))
  )
}

/** Perfis já admitidos e todos cobertos: comprar de novo não acrescenta direito. */
function fullyCovered(covered: number, admitted: number) {
  return admitted > 0 && covered >= admitted
}

/**
 * Regras de cotação familiar (política `family-quote-eligibility-v1`). Devolve o motivo
 * da recusa, em linguagem de responsável, ou `null` quando a seleção pode ser cotada.
 * Continuidade/renovação explícita de licença e escolha tardia de perfis são da P1-05.
 */
export function familyQuoteIneligibility(
  items: readonly EligibilityItem[],
  coverage: FamilyQuoteCoverage,
  options: Readonly<{ now: Date; maxCoverageAgeSeconds: number }>,
): string | null {
  const asOf = Date.parse(coverage.asOf)
  if (asOf > options.now.getTime() + FAMILY_COVERAGE_CLOCK_SKEW_SECONDS * 1_000)
    return 'A cobertura da família está com data futura.'
  if (options.now.getTime() - asOf > options.maxCoverageAgeSeconds * 1_000)
    return 'A cobertura da família está desatualizada; confira de novo antes de cotar.'
  // Quantidade e unicidade do plano base são validadas antes, na estrutura da cotação.
  const base = items.find((item) => item.draft.benefits.familyProfileCapacity > 0)?.draft ?? null
  const plan = coverage.activeFamilyPlan
  if (base && plan) return 'A família já tem um plano; a troca de plano tem fluxo próprio.'
  for (const { draft } of items) {
    switch (draft.schedule.unit) {
      case 'additional_profile':
        if (!base && !plan)
          return 'O perfil extra amplia um plano familiar; escolha o plano junto com ele.'
        if (base && !sameTerm(base, draft))
          return 'O perfil extra acompanha a forma de pagamento e o prazo do plano escolhido.'
        break
      case 'game_profile':
        if (base?.benefits.game || plan?.includesGame)
          return 'O Arquipélago Vagalume já está incluído no plano da família.'
        if (fullyCovered(coverage.gameCoveredProfiles, coverage.admittedProfiles))
          return 'O Arquipélago Vagalume já está liberado para todos os perfis da família.'
        break
      case 'free_tool_profile':
        if (base?.benefits.freeTools || plan?.includesFreeTools)
          return 'A criação livre já está incluída no plano da família.'
        if (fullyCovered(coverage.freeToolsCoveredProfiles, coverage.admittedProfiles))
          return 'A criação livre já está liberada para todos os perfis da família.'
        break
      case 'library_family_license': {
        const library = draft.benefits.library
        const covered =
          coverage.libraries.find((item) => item.library === library)?.coveredProfiles ?? 0
        if (fullyCovered(covered, coverage.admittedProfiles))
          return 'Esta biblioteca já cobre todos os perfis da família.'
        break
      }
      default:
        break
    }
  }
  return null
}
