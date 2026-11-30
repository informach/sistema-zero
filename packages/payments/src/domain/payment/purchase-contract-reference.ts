import {
  type PurchaseContractReference,
  PurchaseContractReferenceSchema,
} from '@sistemazero/core/commerce'
import { ValidationError } from '../shared/errors'

/** Metadata is persisted by Payments. Only an exact, bounded reference enters outgoing events. */
export function readPurchaseContractReference(
  metadata: Record<string, unknown> | undefined,
): PurchaseContractReference | undefined {
  const id = metadata?.purchaseContractId,
    hash = metadata?.purchaseContractHash
  if (id === undefined && hash === undefined) return undefined
  const result = PurchaseContractReferenceSchema.safeParse({ version: 1, id, hash })
  if (!result.success) throw new ValidationError('Referência do contrato de compra inválida')
  return result.data
}
