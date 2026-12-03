import type { FamilyPageRequest, VerifiedActor } from '@sistemazero/core/family-identity'
import type {
  ParentLearnerDirectoryEntry,
  ParentLearnerDirectoryPage,
} from '@sistemazero/core/family-identity/parent-directory'

/** Visibility from current guardianship or an explicitly legacy owner; never a financial selector. */
export interface ParentLearnerDirectoryRepository {
  list(actor: VerifiedActor, page: FamilyPageRequest): Promise<ParentLearnerDirectoryPage>
  read(actor: VerifiedActor, profileId: string): Promise<ParentLearnerDirectoryEntry | null>
}
