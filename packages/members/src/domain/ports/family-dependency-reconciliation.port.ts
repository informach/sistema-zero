import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { PreparedFamilyDependency } from '../access-rights/prepared-family-dependency'
import type { FamilyDependencySource } from './family-dependency-facts.port'

export interface FamilyDependencyReconciliationRepository {
  dueSources(
    window: AuthorityWindowClock,
    limit: number,
  ): Promise<readonly FamilyDependencySource[]>
  reconcile(source: FamilyDependencySource, dependency: PreparedFamilyDependency): Promise<number>
}
