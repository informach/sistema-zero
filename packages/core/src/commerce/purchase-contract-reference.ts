import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/** Correlation from the financial service's persisted metadata, never a proof of payment alone. */
export const PurchaseContractReferenceSchema = z.strictObject({
  version: z.literal(1),
  id: IdentityUuidSchema,
  hash: z.string().regex(/^[a-f0-9]{64}$/),
})
export type PurchaseContractReference = z.infer<typeof PurchaseContractReferenceSchema>
