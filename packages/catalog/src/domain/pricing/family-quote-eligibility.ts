import {
  FAMILY_COVERAGE_CLOCK_SKEW_SECONDS,
  type FamilyQuoteCoverage,
} from '@sistemazero/core/family-commerce'
import type { FamilyDraftOffer } from './pricing-table'

export type EligibilityItem = Readonly<{ draft: FamilyDraftOffer; quantity: number }>
type Term = FamilyDraftOffer['accessPolicy']

function sameTerm(a: Term, b: Term) {
  return a.mode === b.mode && (a.mode !== 'fixed' || (b.mode === 'fixed' && a.months === b.months))
}

/**
 * Regras de cotação familiar (política `family-quote-eligibility-v1`). Devolve o motivo
 * da recusa, em linguagem de responsável, ou `null` quando a seleção pode ser cotada.
 * Continuidade/renovação explícita de licença e escolha tardia de perfis são da P1-05.
 *
 * Perfis considerados: os admitidos (ou a capacidade do plano escolhido, se maior) mais os
 * perfis extras do mesmo carrinho. Família ainda sem perfis e sem plano no carrinho não tem
 * limite aqui; a alocação tardia (P1-05) recusa licença a mais.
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
  const cartExtras = items.reduce(
    (sum, item) => sum + item.draft.benefits.additionalProfileCapacity * item.quantity,
    0,
  )
  const profiles =
    Math.max(coverage.admittedProfiles, base?.benefits.familyProfileCapacity ?? 0) + cartExtras
  /** Recusa quando já está tudo coberto ou quando a compra passa dos perfis sem cobertura. */
  function overCoverage(covered: number, units: number, profilesPerUnit: number, what: string) {
    if (profiles === 0) return null
    const uncovered = Math.max(0, profiles - covered)
    if (uncovered === 0) return `${what} já cobre todos os perfis da família.`
    if (units > Math.ceil(uncovered / profilesPerUnit))
      return `${what}: a quantidade passa dos perfis que ainda não têm acesso.`
    return null
  }
  for (const { draft, quantity } of items) {
    let refusal: string | null = null
    switch (draft.schedule.unit) {
      case 'additional_profile':
        if (!base && !plan)
          refusal = 'O perfil extra amplia um plano familiar; escolha o plano junto com ele.'
        else if (
          !sameTerm(base?.accessPolicy ?? plan?.term ?? draft.accessPolicy, draft.accessPolicy)
        )
          refusal = 'O perfil extra acompanha a forma de pagamento e o prazo do plano da família.'
        break
      case 'game_profile':
        refusal =
          base?.benefits.game || plan?.includesGame
            ? 'O Arquipélago Vagalume já está incluído no plano da família.'
            : overCoverage(coverage.gameCoveredProfiles, quantity, 1, 'O Arquipélago Vagalume')
        break
      case 'free_tool_profile':
        refusal =
          base?.benefits.freeTools || plan?.includesFreeTools
            ? 'A criação livre já está incluída no plano da família.'
            : overCoverage(coverage.freeToolsCoveredProfiles, quantity, 1, 'A criação livre')
        break
      case 'library_family_license': {
        const covered =
          coverage.libraries.find((item) => item.library === draft.benefits.library)
            ?.coveredProfiles ?? 0
        refusal = overCoverage(
          covered,
          quantity,
          Math.max(1, draft.benefits.libraryProfileCapacity),
          'Esta biblioteca',
        )
        break
      }
      default:
        break
    }
    if (refusal) return refusal
  }
  return null
}
