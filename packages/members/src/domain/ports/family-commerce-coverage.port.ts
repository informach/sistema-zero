import type { ActivityLibrarySlug } from '@sistemazero/core/activity-library'
import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { FamilyQuoteCoverage } from '@sistemazero/core/family-commerce'
import type { AccessEvidenceContext } from './access-rights-repository.port'
import type { FamilyCheckoutScope } from './family-commerce-authority.port'

export interface FamilyCommerceCoverageReader {
  financialProfiles(
    scope: NonNullable<FamilyCheckoutScope['family']>,
    window: AuthorityWindowClock,
  ): Promise<readonly string[]>
  read(
    scope: NonNullable<FamilyCheckoutScope['family']>,
    now: Date,
    assertCurrent: () => void,
    libraries?: readonly ActivityLibrarySlug[],
    context?: AccessEvidenceContext,
  ): Promise<FamilyQuoteCoverage>
}
