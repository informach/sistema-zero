import type {
  AdultRemovalPurpose,
  AdultRemovalPurposeRequest,
} from '@sistemazero/core/account-removal/purpose'

/** Auth's actual immutable confirmed adult purpose. Consumer still owns its namespace/job/effects. */
export interface AdultRemovalPurposeSource {
  read(request: AdultRemovalPurposeRequest): Promise<AdultRemovalPurpose>
}
