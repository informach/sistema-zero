import type { FreeToolSelection } from '@sistemazero/core/creations/free-tool-access'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import type { FamilyTierView } from '@sistemazero/core/family-tier'

/** Fatos V1 mínimos, sem transportar agregado de matrícula ou corpo privado para o browser. */
export interface FreeToolAccessFacts {
  licenseOwned: boolean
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
  read(context: CurrentLearningActorContext, selection: FreeToolSelection,
    window: FreeToolAccessReadWindow): Promise<FreeToolAccessFacts>
}
