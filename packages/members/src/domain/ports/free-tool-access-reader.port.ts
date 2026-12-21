import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import type { FamilyTierView } from '@sistemazero/core/family-tier'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import type { AdultCommunityScope } from './family-commerce-authority.port'

/** Fatos V1 mínimos, sem transportar agregado de matrícula ou corpo privado para o browser. */
export interface FreeToolAccessFacts {
  mode: 'editor' | 'own_library'
  /** Somente no servidor, para revalidar o pacote da família na reserva. */
  adultScope?: AdultCommunityScope
  licenseOwned: boolean
  /**
   * A pessoa tem a ferramenta. Adulto (lote FA): a faixa Realizador ∪ o que a Jornada adulta já
   * tinha dado (`learnerToolCapabilitiesOn`). O nome antigo fica: é a chave da observação.
   */
  journeyAllowed: boolean
  dailyLimitReached: boolean
  nextChangeAt: string | null
  familyTier: FamilyTierView | null
  observationHash: string
}
export interface FreeToolAccessReadWindow {
  readonly validUntil: string
  assertCurrent(): number
}
export interface FreeToolAccessReader {
  read(
    context: CurrentLearningActorContext,
    selection: FreeToolSelection,
    window: FreeToolAccessReadWindow,
  ): Promise<FreeToolAccessFacts>
}
export interface FreeToolSubjectReader {
  assertSubject(
    context: CurrentLearningActorContext,
    window: FreeToolAccessReadWindow,
  ): Promise<void>
}
