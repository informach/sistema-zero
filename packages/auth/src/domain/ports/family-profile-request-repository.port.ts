import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type {
  FamilyProfileRequestAcknowledgement,
  FamilyProfileRequestListQuery,
  FamilyProfileRequestPage,
  FamilyProfileRequestReference,
  FamilyProfileRequestResolution,
} from '@sistemazero/core/profile-admission/requests'

export interface FamilyProfileRequestRepository {
  read(
    actor: VerifiedActor,
    ref: FamilyProfileRequestReference,
  ): Promise<FamilyProfileRequestResolution>
  list(
    actor: VerifiedActor,
    query: FamilyProfileRequestListQuery,
  ): Promise<FamilyProfileRequestPage>
  closeIfUncommitted(
    actor: VerifiedActor,
    ref: FamilyProfileRequestReference,
  ): Promise<FamilyProfileRequestResolution>
  acknowledge(
    actor: VerifiedActor,
    ref: FamilyProfileRequestReference,
  ): Promise<FamilyProfileRequestAcknowledgement>
}
