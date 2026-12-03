import type {
  AdultRemovalPeerReceipt,
  AdultRemovalPeerRequest,
} from '@sistemazero/core/account-removal/peer'
import type { AdultRemovalPurposeRequest } from '@sistemazero/core/account-removal/purpose'

/** Apaga o namespace adulto e grava o recibo na mesma transação; replay devolve o original. */
export type AdultRemovalPeerPurposeWindow = Readonly<{
  request: AdultRemovalPurposeRequest
  purposeHash: string
  checkedAt: string
  validUntil: string
  assertCurrent: () => number
}>
export interface AdultRemovalPeerRepository {
  purge(
    request: AdultRemovalPeerRequest,
    purpose: AdultRemovalPeerPurposeWindow,
  ): Promise<AdultRemovalPeerReceipt>
}
