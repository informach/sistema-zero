import type { LearningStorageContext } from '@sistemazero/core/learning-identity'

/** Request-scoped current identity; resolve outside persistence locks, near each effect. */
export interface LearningStorageProvider {
  resolve(): Promise<LearningStorageContext>
}
