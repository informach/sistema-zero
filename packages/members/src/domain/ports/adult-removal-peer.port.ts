import type {
  AdultRemovalPeerReceipt,
  AdultRemovalPeerRequest,
} from '@sistemazero/core/account-removal/peer'

/** Apaga o namespace adulto e grava o recibo na mesma transação; replay devolve o original. */
export interface AdultRemovalPeerRepository {
  purge(
    request: AdultRemovalPeerRequest,
    assertPurposeCurrent: () => number,
  ): Promise<AdultRemovalPeerReceipt>
}
