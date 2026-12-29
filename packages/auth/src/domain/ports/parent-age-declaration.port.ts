import type {
  DeclareExistingProfileAgeCommand,
  ParentAgeDeclarationReceipt,
  ParentAgeRegularizationView,
} from '@sistemazero/core/assurance/parent-age-declaration'
import type { VerifiedActor } from '@sistemazero/core/family-identity'

/** Current principal authority; independent of paid family management and initial profile creation. */
export interface ParentAgeDeclarationRepository {
  review(actor: VerifiedActor, profileId: string): Promise<ParentAgeRegularizationView | null>
  declare(
    actor: VerifiedActor,
    profileId: string,
    command: DeclareExistingProfileAgeCommand,
    requestHash: string,
  ): Promise<ParentAgeDeclarationReceipt | null>
}
