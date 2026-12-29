import type {
  AdultAuthDetachmentReceipt,
  DetachAdultAuthRequest,
} from '@sistemazero/core/account-removal/auth-detachment'

/** Prepared local worker step. No browser authority, physical deletion or peer acknowledgement. */
export interface AdultAuthDetachmentRepository {
  detach(request: DetachAdultAuthRequest): Promise<AdultAuthDetachmentReceipt>
}
