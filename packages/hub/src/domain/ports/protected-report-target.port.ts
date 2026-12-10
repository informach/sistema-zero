import type { ProtectedHubTargetEvidence } from '@sistemazero/helpdesk-contracts/protected-reports'
import type { HubActorIdentityContext } from '../identity/hub-actor-identity'
import type { Channel, Space } from '../space/space'

export interface ProtectedReportTargetReader {
  read(
    context: HubActorIdentityContext,
    target: ProtectedHubTargetEvidence['target'],
  ): Promise<{
    evidence: ProtectedHubTargetEvidence
    space: Space
    channel: Channel
    parentPublication?: { publishedKidsBand?: import('@sistemazero/core/age-bands').AgeBand | null }
    visibleAuthors: readonly string[]
  }>
}
