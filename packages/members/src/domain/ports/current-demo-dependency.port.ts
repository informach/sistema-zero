import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { FamilyDependencySnapshot } from '../access-rights/family-dependency-snapshot'

/** Native demo inventory first, then batched Auth facts, before any business transaction. */
export interface CurrentDemoDependencyReader {
  prepare(
    demoId: string,
    window: AuthorityWindowClock,
    context?: Readonly<{ accountId: string; profileId: string }>,
  ): Promise<FamilyDependencySnapshot>
}
