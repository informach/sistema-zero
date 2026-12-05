import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/** Fato privado de classificação comercial. Não autoriza sessão, custódia ou recurso. */
export const ProfileCommercialOriginRequestSchema = z.strictObject({
  purpose: z.literal('profile_commercial_origin'),
  profileId: IdentityUuidSchema,
})
export const ProfileCommercialOriginSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    model: z.enum(['legacy_account', 'profile_allocation', 'unavailable_profile']),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .refine((value) => {
    const elapsed = Date.parse(value.validUntil) - Date.parse(value.checkedAt)
    return elapsed > 0 && elapsed <= 2000
  }, 'Janela da origem comercial inválida.')
export type ProfileCommercialOrigin = z.infer<typeof ProfileCommercialOriginSchema>
