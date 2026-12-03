import type { LearningStorageContext } from '@sistemazero/core/learning-identity'

/** Produced by current OwnParent identity, never from a browser body or the job's recipient list. */
export interface ParentReportOwnPreferenceScope {
  context: LearningStorageContext
  assertCurrent: () => number
}
export interface ParentReportOwnPreferencesRepository {
  readOwn(scope: ParentReportOwnPreferenceScope): Promise<boolean>
  writeOwn(scope: ParentReportOwnPreferenceScope, disabled: boolean): Promise<void>
}
