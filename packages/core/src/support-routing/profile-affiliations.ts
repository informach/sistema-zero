import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export const ProfileAffiliationsRequestSchema = z
  .strictObject({
    purpose: z.literal('profile_help_affiliations'),
    profileId: IdentityUuidSchema,
  })
  .readonly()
export const ProfileAffiliationsSnapshotSchema = z
  .strictObject({
    request: ProfileAffiliationsRequestSchema,
    activeInstitutionIds: z.array(IdentityUuidSchema).max(100).readonly(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    const start = Date.parse(value.checkedAt),
      end = Date.parse(value.validUntil)
    if (
      end <= start ||
      end > start + 2_000 ||
      new Set(value.activeInstitutionIds).size !== value.activeInstitutionIds.length ||
      value.activeInstitutionIds.some(
        (id, index) => index > 0 && id <= value.activeInstitutionIds[index - 1]!,
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Seleção ou janela de vínculos inconsistente.' })
  })
  .readonly()
export type ProfileAffiliationsRequest = z.infer<typeof ProfileAffiliationsRequestSchema>
export type ProfileAffiliationsSnapshot = z.infer<typeof ProfileAffiliationsSnapshotSchema>
