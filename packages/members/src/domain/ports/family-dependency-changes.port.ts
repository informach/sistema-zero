import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type {
  FamilyDependencyChangeClaim,
  FamilyDependencyChangesAckRequest,
  FamilyDependencyChangesAckResponse,
  FamilyDependencyChangesClaimRequest,
  FamilyDependencyChangesClaimResponse,
} from '@sistemazero/core/family-continuity'
import type { FamilyDependencySource } from './family-dependency-facts.port'

export interface FamilyDependencyChangesSource {
  claim(
    request: FamilyDependencyChangesClaimRequest,
    signal?: AbortSignal,
  ): Promise<FamilyDependencyChangesClaimResponse>
  ack(
    request: FamilyDependencyChangesAckRequest,
    signal?: AbortSignal,
  ): Promise<FamilyDependencyChangesAckResponse>
}
export type FamilyDependencyPriority = Readonly<{
  source: FamilyDependencySource
  profileIds: readonly string[]
}>
export interface FamilyDependencyChangesInbox {
  record(
    claims: readonly FamilyDependencyChangeClaim[],
    window: AuthorityWindowClock,
  ): Promise<void>
  priorities(
    window: AuthorityWindowClock,
    limit: number,
  ): Promise<readonly FamilyDependencyPriority[]>
  settle(window: AuthorityWindowClock, limit: number): Promise<number>
}
