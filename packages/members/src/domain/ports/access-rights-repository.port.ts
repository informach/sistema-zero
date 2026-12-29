import type { AccessDecision } from '@sistemazero/core/access-rights'
import type { AccessSelection, GrantEvidence } from '../access-rights/access-facts'
import type {
  AccessSourceCommand,
  AllocateAccessProfile,
  ReleaseAccessProfile,
} from '../access-rights/source-command'

export type AccessWriteReceipt = Readonly<{ operationId: string; version: number }>

export interface AccessRightsRepository {
  applySource(command: AccessSourceCommand, now: Date): Promise<AccessWriteReceipt>
  allocate(command: AllocateAccessProfile, now: Date): Promise<AccessWriteReceipt>
  release(command: ReleaseAccessProfile, now: Date): Promise<AccessWriteReceipt>
  evidence(selection: AccessSelection): Promise<readonly GrantEvidence[]>
  recordDecision(input: {
    id: string
    actorUserId: string
    selection: AccessSelection
    decision: AccessDecision
    at: Date
    /** Uma leitura combinada sem uma segunda decisão para aguardar. Só sinalização interna. */
    dispatch?: 'map_read'
  }): Promise<void>
}
