import type { FamilyQuoteCoverage } from '@sistemazero/core/family-commerce'
import type { FamilyCheckoutScope } from './family-commerce-authority.port'

export interface FamilyCommerceCoverageReader {
  read(
    scope: NonNullable<FamilyCheckoutScope['family']>,
    now: Date,
    assertCurrent: () => void,
  ): Promise<FamilyQuoteCoverage>
}
