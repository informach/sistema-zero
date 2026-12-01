import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type {
  FamilyProfileCreationDirectory,
  FamilyProfileCreationDirectoryQuery,
} from '@sistemazero/core/profile-admission/families'
export interface FamilyProfileDirectory {
  list(
    actor: VerifiedActor,
    query: FamilyProfileCreationDirectoryQuery,
  ): Promise<FamilyProfileCreationDirectory>
}
