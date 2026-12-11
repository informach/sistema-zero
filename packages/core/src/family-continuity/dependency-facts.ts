import { z } from 'zod'
import { AuthorityWindowSchema, InstantSchema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

export const FAMILY_DEPENDENCY_FACTS_PATH = '/auth/internal/family-dependency-facts'
export const FAMILY_DEPENDENCY_FACTS_MAX = 100

/** Fonte privada do corte financeiro. Não contém nome, nascimento ou permissão de acompanhamento. */
export const FamilyDependencyFactsRequestSchema = z.strictObject({
  purpose: z.literal('family_dependency_facts_v1'),
  profileIds: z
    .array(IdentityUuidSchema)
    .min(1)
    .max(FAMILY_DEPENDENCY_FACTS_MAX)
    .refine((ids) => new Set(ids).size === ids.length, 'Perfil repetido.')
    .readonly(),
  window: AuthorityWindowSchema,
})
export type FamilyDependencyFactsRequest = z.infer<typeof FamilyDependencyFactsRequestSchema>

export const KnownFamilyDependencyFactSchema = z.strictObject({
  state: z.literal('known'),
  profileId: IdentityUuidSchema,
  familyId: IdentityUuidSchema,
  profileAgeVersion: VersionSchema,
  /** Marco civil exclusivo; pode estar no passado. O fato não concede licença ou guarda. */
  dependentUntil: InstantSchema,
})
export const FamilyDependencyFactSchema = z.discriminatedUnion('state', [
  KnownFamilyDependencyFactSchema,
  z.strictObject({ state: z.literal('unknown'), profileId: IdentityUuidSchema }),
])
export type FamilyDependencyFact = z.infer<typeof FamilyDependencyFactSchema>

export const FamilyDependencyFactsSchema = z
  .strictObject({
    source: z.literal('auth-family-dependency-facts-v1'),
    request: FamilyDependencyFactsRequestSchema,
    records: z.array(FamilyDependencyFactSchema).min(1).max(FAMILY_DEPENDENCY_FACTS_MAX),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((frame, ctx) => {
    const start = Date.parse(frame.checkedAt),
      end = Date.parse(frame.validUntil)
    if (
      frame.checkedAt !== frame.request.window.checkedAt ||
      end <= start ||
      end > Date.parse(frame.request.window.validUntil) ||
      frame.records.length !== frame.request.profileIds.length ||
      frame.records.some((record, index) => record.profileId !== frame.request.profileIds[index])
    )
      ctx.addIssue({ code: 'custom', message: 'Fatos financeiros fora do pedido ou da janela.' })
  })
export type FamilyDependencyFacts = z.infer<typeof FamilyDependencyFactsSchema>
