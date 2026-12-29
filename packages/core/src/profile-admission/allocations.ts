import { z } from 'zod'
import { GrantSourceSchema } from '../access-rights'
import { InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export const FamilyProfileAllocationChoiceSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  source: GrantSourceSchema,
})
export type FamilyProfileAllocationChoice = z.infer<typeof FamilyProfileAllocationChoiceSchema>
export const FamilyProfileAllocationReleaseSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  allocationId: IdentityUuidSchema,
  expectedVersion: VersionSchema.refine((value) => value < 2147483647),
})
export type FamilyProfileAllocationRelease = z.infer<typeof FamilyProfileAllocationReleaseSchema>
export const FamilyProfileAllocationReceiptSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  allocationId: IdentityUuidSchema,
  version: VersionSchema,
  state: z.enum(['active', 'ended']),
})
export const FamilyProfileAllocationQuerySchema = z.strictObject({
  profileId: IdentityUuidSchema,
  cursor: IdentityUuidSchema.nullable().default(null),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})
export type FamilyProfileAllocationQuery = z.infer<typeof FamilyProfileAllocationQuerySchema>
export const FamilyProfileAllocationPageSchema = z
  .strictObject({
    familyId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    allocations: z
      .array(
        z.strictObject({
          id: IdentityUuidSchema,
          version: VersionSchema,
          source: GrantSourceSchema,
          /** "Desde" (Mesa da família, lote 6): início da vaga. OPCIONAL: o members antigo não manda. */
          startsAt: InstantSchema.optional(),
        }),
      )
      .max(50),
    page: z.strictObject({
      limit: z.number().int().min(1).max(50),
      nextCursor: IdentityUuidSchema.nullable(),
    }),
  })
  .refine(
    (page) =>
      page.allocations.length <= page.page.limit &&
      new Set(page.allocations.map((row) => row.id)).size === page.allocations.length &&
      (page.page.nextCursor === null || page.page.nextCursor === page.allocations.at(-1)?.id),
    'Página de vagas inconsistente.',
  )
