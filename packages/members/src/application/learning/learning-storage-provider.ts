import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'

/** Request-scoped current identity; resolve outside persistence locks, near each effect. */
export interface LearningStorageProvider {
  resolve(): Promise<AccountSessionLearningStorageContext>
}
