import { z } from 'zod'
import { AGE_BANDS, AgeBandSchema } from '../age-bands'
import { IdentityUuidSchema } from '../identity'
import { CreatorCapabilitySetSchema } from './capabilities'

export const CreatorToolPolicyUpdateSchema = z.strictObject({
  capabilities: CreatorCapabilitySetSchema,
  expectedRevision: z.iso.datetime().nullable(),
})
export const CreatorToolPolicyHistorySchema = z
  .array(
    z.strictObject({
      capabilities: CreatorCapabilitySetSchema,
      actorId: IdentityUuidSchema,
      revision: z.iso.datetime(),
    }),
  )
  .max(20)
export const CreatorToolPoliciesSchema = z.strictObject({
  bands: z
    .array(
      z.strictObject({
        band: AgeBandSchema,
        capabilities: CreatorCapabilitySetSchema,
        revision: z.iso.datetime().nullable(),
      }),
    )
    .length(AGE_BANDS.length)
    .refine((bands) => new Set(bands.map((band) => band.band)).size === AGE_BANDS.length),
})
