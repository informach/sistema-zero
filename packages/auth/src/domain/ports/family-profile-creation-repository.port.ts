import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type {
  FamilyProfilePreparation,
  PrepareFamilyProfileCommand,
} from '@sistemazero/core/profile-admission'

export interface FamilyProfileCreationRepository {
  /** Atomically creates custody, literal responsibility evidence and one durable admission intent. */
  prepare(
    actor: VerifiedActor,
    command: PrepareFamilyProfileCommand,
  ): Promise<FamilyProfilePreparation>
}
