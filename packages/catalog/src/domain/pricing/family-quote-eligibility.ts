import {
  contractDaysBetween,
  FAMILY_ANNUAL_RENEWAL_MONTHS,
  FAMILY_COVERAGE_CLOCK_SKEW_SECONDS,
  type FamilyQuoteCoverage,
  familyAnnualRenewal,
  familyBaseIsAnnual,
  familyBaseOfferMode,
} from '@sistemazero/core/family-commerce'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { type FamilyDraftOffer, familyPricingSource } from './pricing-table'

/** Recusa de compra redundante, igual em catálogo, funil e Conta (proposta Família). */
export const FAMILY_INCLUDED_IN_SUBSCRIPTION = 'Incluído na sua assinatura.'

let maxExtraProfiles: number | undefined
/** Teto de crianças extras por família, da fonte comercial (proposta: até 3). */
function extraProfileLimit() {
  maxExtraProfiles ??= familyPricingSource().prices.extra_profile.max_per_family
  return maxExtraProfiles
}

export type EligibilityItem = Readonly<{ draft: FamilyDraftOffer; quantity: number }>
type Term = FamilyDraftOffer['accessPolicy']

function sameTerm(a: Term, b: Term) {
  return a.mode === b.mode && (a.mode !== 'fixed' || (b.mode === 'fixed' && a.months === b.months))
}

/** Recurso coberto por um item avulso; mensal e anual do mesmo recurso somam juntos. */
function resourceOf(draft: FamilyDraftOffer) {
  switch (draft.schedule.unit) {
    case 'game_profile':
      return { key: 'game', label: 'O Arquipélago Vagalume', profilesPerUnit: 1 }
    case 'free_tool_profile':
      return { key: 'free_tools', label: 'A criação livre', profilesPerUnit: 1 }
    case 'library_family_license':
      return {
        key: `library:${draft.benefits.library}`,
        label: 'Esta biblioteca',
        profilesPerUnit: Math.max(1, draft.benefits.libraryProfileCapacity),
      }
    default:
      return null
  }
}

/**
 * Plano no carrinho com plano vigente: só a renovação do plano de 12 meses, com novo aceite, na
 * janela da régua do Core (`familyAnnualRenewal`). Trocar de plano continua tendo fluxo próprio.
 */
function renewalIneligibility(
  draft: FamilyDraftOffer,
  planBase: NonNullable<FamilyQuoteCoverage['activeFamilyPlan']>['base'] | null,
  now: Date,
): string | null {
  if (!planBase || planBase.pricingMode !== 'one_time')
    return 'A família já tem um plano; a troca de plano tem fluxo próprio.'
  // O primeiro mês do mensal pago inteiro pelo crédito do curso não tem cobrança recorrente: a
  // mensalidade é contratada de novo quando ele termina (proposta Família, regularização).
  if (!familyBaseIsAnnual(planBase)) {
    const [year, month, day] = saoPauloDayKey(new Date(planBase.periodEnd)).split('-')
    return `O primeiro mês, pago com o crédito do curso, vai até ${day}/${month}/${year}. A mensalidade pode ser contratada a partir desse dia.`
  }
  if (
    draft.pricingMode !== 'one_time' ||
    draft.accessPolicy.mode !== 'fixed' ||
    draft.accessPolicy.months !== FAMILY_ANNUAL_RENEWAL_MONTHS
  )
    return 'O plano de 12 meses renova com outro plano de 12 meses; a troca de plano tem fluxo próprio.'
  const renewal = familyAnnualRenewal(planBase, now)
  switch (renewal.state) {
    case 'open':
      return null
    case 'not_yet': {
      const [year, month, day] = renewal.opensOn.split('-')
      return `A renovação do plano de 12 meses abre em ${day}/${month}/${year}, 30 dias antes do fim.`
    }
    case 'renewed':
      return 'O próximo período do plano já está contratado.'
    case 'ended':
      return 'O período do plano atual terminou; faça uma nova contratação.'
    default:
      return 'A família já tem um plano; a troca de plano tem fluxo próprio.'
  }
}

/**
 * Regras de cotação familiar (política `family-quote-eligibility-v1`). Devolve o motivo
 * da recusa, em linguagem de responsável, ou `null` quando a seleção pode ser cotada.
 * Continuidade/renovação explícita de licença e escolha tardia de perfis são da P1-05. As crianças
 * extras já ligadas à base contam no teto junto com as do carrinho.
 *
 * Perfis considerados: os admitidos (ou a capacidade do plano escolhido, se maior) mais os
 * perfis extras do mesmo carrinho. Família ainda sem perfis e sem plano no carrinho não tem
 * limite aqui; a alocação tardia (P1-05) recusa licença a mais. As unidades de um mesmo
 * recurso (jogo, criação livre, cada biblioteca) somam juntas, inclusive mensal com anual.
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
  const renewing = base !== null && plan !== null
  if (renewing) {
    const refusal = renewalIneligibility(base, plan.base ?? null, options.now)
    if (refusal) return refusal
  }
  for (const { draft } of items) {
    if (draft.schedule.unit !== 'additional_profile') continue
    // Criança extra num plano vigente entra no contrato da base, com o mesmo término e o valor
    // proporcional aos dias que faltam (proposta Família). Só a compra direta tem base. Na
    // renovação, ela entra no período novo junto com a base do carrinho.
    if (plan && !renewing) {
      if (!plan.base)
        return 'O plano atual da família não recebe criança extra por aqui; fale com a equipe.'
      if (draft.pricingMode !== familyBaseOfferMode(plan.base))
        return 'A criança extra acompanha a forma de pagamento do plano atual.'
      if (contractDaysBetween(options.now.toISOString(), plan.base.periodEnd) === 0)
        return 'O período do plano atual já terminou; renove o plano antes de incluir uma criança.'
      continue
    }
    if (!base) return 'O perfil extra amplia um plano familiar; escolha o plano junto com ele.'
    if (!sameTerm(base.accessPolicy, draft.accessPolicy))
      return 'O perfil extra acompanha a forma de pagamento e o prazo do plano escolhido.'
  }
  const cartExtras = items.reduce(
    (sum, item) => sum + item.draft.benefits.additionalProfileCapacity * item.quantity,
    0,
  )
  // As extras do período atual terminam com ele; na renovação só contam as do carrinho.
  if ((renewing ? 0 : (plan?.base?.extraProfiles ?? 0)) + cartExtras > extraProfileLimit())
    return `A assinatura aceita até ${extraProfileLimit()} crianças extras.`
  const profiles =
    Math.max(coverage.admittedProfiles, base?.benefits.familyProfileCapacity ?? 0) + cartExtras
  const requested = new Map<
    string,
    { label: string; profilesPerUnit: number; units: number; covered: number }
  >()
  for (const { draft, quantity } of items) {
    const resource = resourceOf(draft)
    if (!resource) continue
    if (resource.key === 'game' && (base?.benefits.game || plan?.includesGame))
      return 'O Arquipélago Vagalume já está incluído no plano da família.'
    if (resource.key === 'free_tools' && (base?.benefits.freeTools || plan?.includesFreeTools))
      return 'A criação livre já está incluída no plano da família.'
    // O pacote familiar já inclui todas as bibliotecas: assinante não compra de novo.
    if (draft.benefits.library && (base?.benefits.digitalCatalog || plan?.includesDigitalCatalog))
      return FAMILY_INCLUDED_IN_SUBSCRIPTION
    if (
      draft.benefits.library &&
      !coverage.libraries.some((entry) => entry.library === draft.benefits.library)
    )
      return 'Confira a cobertura desta biblioteca antes de cotar ou reservar a compra.'
    const covered =
      resource.key === 'game'
        ? coverage.gameCoveredProfiles
        : resource.key === 'free_tools'
          ? coverage.freeToolsCoveredProfiles
          : (coverage.libraries.find((entry) => entry.library === draft.benefits.library)
              ?.coveredProfiles ?? 0)
    const entry = requested.get(resource.key) ?? { ...resource, units: 0, covered }
    if (entry.profilesPerUnit !== resource.profilesPerUnit)
      return `${resource.label}: escolha uma única forma de licença por cotação.`
    entry.units += quantity
    requested.set(resource.key, entry)
  }
  if (profiles === 0) return null
  for (const entry of requested.values()) {
    const uncovered = Math.max(0, profiles - entry.covered)
    if (uncovered === 0) return `${entry.label} já cobre todos os perfis da família.`
    if (entry.units > Math.ceil(uncovered / entry.profilesPerUnit))
      return `${entry.label}: a quantidade passa dos perfis que ainda não têm acesso.`
  }
  return null
}
