import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'

/** Private captured source and physical clock; this envelope is never serialized to the BFF. */
export interface CapturedLearningStorage {
  readonly context: AccountSessionLearningStorageContext
  readonly currentActor?: CurrentLearningActorContext
  assertCurrent(): number
  remainingMs(): number
}

/**
 * Identidade atual da operação; resolver fora dos locks e conservar a janela até o efeito. Só
 * sessões autenticadas por conta (estudo e adulto): o crachá da escola é outro principal.
 */
export interface LearningStorageProvider {
  resolve(): Promise<AccountSessionLearningStorageContext>
  capture?(): Promise<CapturedLearningStorage>
}
