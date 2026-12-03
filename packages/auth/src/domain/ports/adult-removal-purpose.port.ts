import type {
  AdultRemovalPurpose,
  AdultRemovalPurposeRequest,
} from '@sistemazero/core/account-removal/purpose'

export interface AdultRemovalPurposeRepository {
  read(request: AdultRemovalPurposeRequest): Promise<AdultRemovalPurpose>
}
