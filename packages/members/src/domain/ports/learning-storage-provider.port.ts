import type { LearningStorageContext } from '@sistemazero/core/learning-identity'

/** Identidade atual da operação; resolver fora dos locks e conservar a janela até o efeito. */
export interface LearningStorageProvider {
  resolve(): Promise<LearningStorageContext>
}
