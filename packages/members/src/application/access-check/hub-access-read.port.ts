import type { ParentControls } from '@sistemazero/core/parent-controls'
import type { GrantEvidence } from '../../domain/access-rights/access-facts'
import type { Course } from '../../domain/course/course'
import type { AccessCheckService } from './access-check.service'

export type HubAccessReadSession = Readonly<{
  access: Pick<AccessCheckService, 'executeQualified'>
  controls: { forChild(profileId: string): Promise<ParentControls> }
  learnerCommunityUntil?(familyId: string, profileId: string): Promise<number | null>
  adultCommunityUntil?(familyIds: readonly string[]): Promise<number | null>
  positive?: {
    profileEvidence(profileId: string): Promise<readonly GrantEvidence[]>
    coursesBySlugs(slugs: readonly string[]): Promise<readonly Course[]>
  }
}>
/** The reader enforces the original authority budget before every SQL statement and after commit. */
export interface HubAccessReadPort {
  read<T>(
    window: { validUntil: string; assertCurrent(): number },
    work: (session: HubAccessReadSession) => Promise<T>,
  ): Promise<T>
}
