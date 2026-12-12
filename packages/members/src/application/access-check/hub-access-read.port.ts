import type { ParentControls } from '@sistemazero/core/parent-controls'
import type { GrantEvidence } from '../../domain/access-rights/access-facts'
import type {
  CurrentAccountFamilyMembership,
  FamilyAdultLicenseSnapshot,
} from '../../domain/access-rights/family-adult-license'
import type { FamilyDependencySnapshot } from '../../domain/access-rights/family-dependency-snapshot'
import type { Course } from '../../domain/course/course'
import type { AccessCheckService } from './access-check.service'

export type HubAccessReadSession = Readonly<{
  access: Pick<AccessCheckService, 'executeQualified'>
  controls: { forChild(profileId: string): Promise<ParentControls> }
  positive?: {
    family?(membership: CurrentAccountFamilyMembership): Promise<FamilyAdultLicenseSnapshot>
    profileEvidence(profileId: string): Promise<readonly GrantEvidence[]>
    coursesBySlugs(slugs: readonly string[]): Promise<readonly Course[]>
  }
}>
/** The reader enforces the original authority budget before every SQL statement and after commit. */
export interface HubAccessReadPort {
  read<T>(
    window: { validUntil: string; assertCurrent(): number; dependency?: FamilyDependencySnapshot },
    work: (session: HubAccessReadSession) => Promise<T>,
  ): Promise<T>
}
