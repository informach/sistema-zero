import type { ParentControls } from '@sistemazero/core/parent-controls'
import type { AccessCheckService } from './access-check.service'

export type HubAccessReadSession = Readonly<{
  access: Pick<AccessCheckService, 'executeQualified'>
  controls: { forChild(profileId: string): Promise<ParentControls> }
}>
/** The reader enforces the original authority budget before every SQL statement and after commit. */
export interface HubAccessReadPort {
  read<T>(
    window: { validUntil: string; assertCurrent(): number },
    work: (session: HubAccessReadSession) => Promise<T>,
  ): Promise<T>
}
