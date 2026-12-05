import { sha256Hex } from '../security'
import {
  type AdultRemovalPeerReceipt,
  AdultRemovalPeerReceiptSchema,
  AdultRemovalPeerRequestSchema,
  canonicalAdultRemovalPeerRecord,
  canonicalAdultRemovalPeerRequest,
} from './peer-contract'

// The browser consumes pure contracts; server consumers retain their existing API.
export * from './peer-contract'
export * from './peer-destination'

/** Recalcula o hash de um recibo de par a partir dele mesmo (o pedido é reconstruível). */
export function adultRemovalPeerReceiptHash(input: AdultRemovalPeerReceipt) {
  const receipt = AdultRemovalPeerReceiptSchema.parse(input),
    command = AdultRemovalPeerRequestSchema.parse({
      purpose: 'adult_removal_peer_v2',
      namespace: receipt.namespace,
      operationId: receipt.operationId,
      target: receipt.target,
      expectedPurposeHash: receipt.purposeHash,
    })
  return sha256Hex(
    canonicalAdultRemovalPeerRecord({
      command,
      requestHash: sha256Hex(canonicalAdultRemovalPeerRequest(command)),
      policy: receipt.policy,
      completedAt: receipt.completedAt,
      deleted: receipt.deleted,
      retained: receipt.retained,
      ...(receipt.privateCleanup ? { privateCleanup: receipt.privateCleanup } : {}),
    }),
  )
}
