import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { GuardedProfileSummarySchema } from './index'

/** Private legacy owner view. These fields are not inferred or copied into a guardian summary. */
export const LegacyParentProfileViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    admissionState: z.enum(['pending', 'ready']),
    name: z.string().min(1),
    fullName: z.string().optional(),
    publicNickname: z.string().nullable(),
    identityConfirmed: z.boolean(),
    avatarUrl: z.string().nullable(),
    whatsapp: z.string().nullable(),
    birthDate: z.string().nullable(),
    publicProfileEnabled: z.boolean(),
    voiceInputEnabled: z.boolean(),
    sortOrder: z.number().int(),
  })
  .readonly()
export type LegacyParentProfileView = z.infer<typeof LegacyParentProfileViewSchema>

/** Directory visibility is not admission, license, financial authority or permission to act. */
export const ParentLearnerDirectoryEntrySchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('legacy_profile'), profile: LegacyParentProfileViewSchema }),
    z.strictObject({ kind: z.literal('guarded_profile'), profile: GuardedProfileSummarySchema }),
  ])
  .readonly()
export type ParentLearnerDirectoryEntry = z.infer<typeof ParentLearnerDirectoryEntrySchema>

export function parentDirectoryProfileId(entry: ParentLearnerDirectoryEntry): string {
  return entry.kind === 'legacy_profile' ? entry.profile.id : entry.profile.profileId
}

export const ParentLearnerDirectoryPageSchema = z
  .strictObject({
    profiles: z.array(ParentLearnerDirectoryEntrySchema).max(100).readonly(),
    nextCursor: IdentityUuidSchema.nullable(),
  })
  .superRefine((page, ctx) => {
    const ids = page.profiles.map(parentDirectoryProfileId)
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: 'custom', path: ['profiles'], message: 'Perfil repetido no diretório.' })
    if (ids.some((id, index) => index > 0 && id <= (ids[index - 1] ?? '')))
      ctx.addIssue({ code: 'custom', path: ['profiles'], message: 'Ordem de perfis inválida.' })
    if (page.nextCursor !== null && page.nextCursor !== ids.at(-1))
      ctx.addIssue({
        code: 'custom',
        path: ['nextCursor'],
        message: 'Cursor não corresponde à página.',
      })
  })
  .readonly()
export type ParentLearnerDirectoryPage = z.infer<typeof ParentLearnerDirectoryPageSchema>
