import { z } from 'zod'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export const FamilyProfileCreationDirectoryQuerySchema = z
  .strictObject({
    cursor: IdentityUuidSchema.nullable().default(null),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .readonly()
export type FamilyProfileCreationDirectoryQuery = z.infer<
  typeof FamilyProfileCreationDirectoryQuerySchema
>
export const FamilyProfileCreationFamilySchema = z
  .strictObject({
    familyId: IdentityUuidSchema,
    version: VersionSchema,
    label: z.string().trim().min(1).max(300),
    createdAt: InstantSchema,
  })
  .readonly()
export type FamilyProfileCreationFamily = z.infer<typeof FamilyProfileCreationFamilySchema>
export const FamilyProfileCreationDirectorySchema = z
  .strictObject({
    families: z.array(FamilyProfileCreationFamilySchema).max(50),
    page: z.strictObject({
      limit: z.number().int().min(1).max(50),
      nextCursor: IdentityUuidSchema.nullable(),
    }),
  })
  .superRefine((value, ctx) => {
    if (
      value.families.length > value.page.limit ||
      new Set(value.families.map((item) => item.familyId)).size !== value.families.length ||
      (value.page.nextCursor !== null && value.page.nextCursor !== value.families.at(-1)?.familyId)
    )
      ctx.addIssue({ code: 'custom', message: 'Diretório de famílias inconsistente.' })
  })
  .readonly()
export type FamilyProfileCreationDirectory = z.infer<typeof FamilyProfileCreationDirectorySchema>
