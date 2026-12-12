import {
  FAMILY_DEPENDENCY_CHANGES_ACK_PATH,
  FAMILY_DEPENDENCY_CHANGES_CLAIM_PATH,
  FamilyDependencyChangesAckRequestSchema,
  FamilyDependencyChangesAckResponseSchema,
  FamilyDependencyChangesClaimRequestSchema,
  FamilyDependencyChangesClaimResponseSchema,
} from '@sistemazero/core/family-continuity'
import type { FamilyDependencyChangesSource } from '../../domain/ports/family-dependency-changes.port'
import {
  type FamilyDependencyGatewayOptions,
  postFamilyDependencyFrame,
} from './family-dependency-http'

export function createFamilyDependencyChangesHttpGateway(
  options: FamilyDependencyGatewayOptions,
): FamilyDependencyChangesSource {
  return {
    claim: (input, signal) =>
      postFamilyDependencyFrame(
        options,
        FAMILY_DEPENDENCY_CHANGES_CLAIM_PATH,
        input,
        FamilyDependencyChangesClaimRequestSchema,
        FamilyDependencyChangesClaimResponseSchema,
        signal,
      ),
    ack: (input, signal) =>
      postFamilyDependencyFrame(
        options,
        FAMILY_DEPENDENCY_CHANGES_ACK_PATH,
        input,
        FamilyDependencyChangesAckRequestSchema,
        FamilyDependencyChangesAckResponseSchema,
        signal,
      ),
  }
}
