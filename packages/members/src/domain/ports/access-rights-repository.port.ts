import type { AccessDecision } from '@sistemazero/core/access-rights'
import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import type { AccessSelection, GrantEvidence } from '../access-rights/access-facts'
import type { FamilyDependencySnapshot } from '../access-rights/family-dependency-snapshot'
import type { PreparedFamilyDependency } from '../access-rights/prepared-family-dependency'
import type {
  AccessSourceCommand,
  AllocateAccessProfile,
  ReleaseAccessProfile,
} from '../access-rights/source-command'

export type AccessWriteReceipt = Readonly<{ operationId: string; version: number }>
export type AccessEvidenceContext = Readonly<{
  window: AuthorityWindowClock
  dependency?: FamilyDependencySnapshot
}>

export interface AccessRightsRepository {
  applySource(command: AccessSourceCommand, now: Date): Promise<AccessWriteReceipt>
  allocate(
    command: AllocateAccessProfile,
    now: Date,
    dependency?: PreparedFamilyDependency,
  ): Promise<AccessWriteReceipt>
  release(command: ReleaseAccessProfile, now: Date): Promise<AccessWriteReceipt>
  evidence(
    selection: AccessSelection,
    context?: AccessEvidenceContext,
  ): Promise<readonly GrantEvidence[]>
  recordDecision(input: {
    id: string
    actorUserId: string
    selection: AccessSelection
    decision: AccessDecision
    at: Date
  }): Promise<void>
}
