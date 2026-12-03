import type {
  AdultRemovalRecoveryFacts,
  ReadAdultRemovalRecoveryRequest,
} from '@sistemazero/core/account-removal/admin'

/** Current own administrator reads existing records. No effect or approval is created. */
export interface AdultRemovalRecoveryRepository {
  read(request: ReadAdultRemovalRecoveryRequest): Promise<AdultRemovalRecoveryFacts>
}
