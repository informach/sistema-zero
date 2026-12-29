import type { VerifiedActor } from '@sistemazero/core/family-identity'
import {
  FamilyProfileRequestListQuerySchema,
  type FamilyProfileRequestReference,
  FamilyProfileRequestReferenceSchema,
} from '@sistemazero/core/profile-admission/requests'
import type { FamilyProfileRequestRepository } from '../../domain/ports/family-profile-request-repository.port'

/** Observation/acknowledgement only. These operations never nudge admission or reserve a source. */
export class FamilyProfileRequestService {
  constructor(private readonly repository: FamilyProfileRequestRepository) {}
  read(actor: VerifiedActor, ref: FamilyProfileRequestReference) {
    return this.repository.read(actor, FamilyProfileRequestReferenceSchema.parse(ref))
  }
  list(actor: VerifiedActor, query: unknown) {
    return this.repository.list(actor, FamilyProfileRequestListQuerySchema.parse(query))
  }
  closeIfUncommitted(actor: VerifiedActor, ref: FamilyProfileRequestReference) {
    return this.repository.closeIfUncommitted(actor, FamilyProfileRequestReferenceSchema.parse(ref))
  }
  acknowledge(actor: VerifiedActor, ref: FamilyProfileRequestReference) {
    return this.repository.acknowledge(actor, FamilyProfileRequestReferenceSchema.parse(ref))
  }
}
