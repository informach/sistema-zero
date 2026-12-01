import type {
  AdultRemovalOperationReceipt,
  ConfirmAdultRemovalRequest,
  ReadAdultRemovalOperationRequest,
} from '@sistemazero/core/account-removal/confirmation'

/** Prepared only: runtime composition waits for native consumers and actual peer purposes. */
export interface AdultRemovalOperationRepository {
  confirm(request: ConfirmAdultRemovalRequest): Promise<AdultRemovalOperationReceipt>
  read(request: ReadAdultRemovalOperationRequest): Promise<AdultRemovalOperationReceipt>
}
