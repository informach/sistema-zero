import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'

/**
 * Identidade atual da operação; resolver fora dos locks e conservar a janela até o efeito. Só
 * sessões autenticadas por conta (estudo e adulto): o crachá da escola é outro principal.
 */
export interface LearningStorageProvider {
  resolve(): Promise<AccountSessionLearningStorageContext>
}
