import { z } from 'zod'
import { InstantSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { ActivityLibrarySlugSchema } from './materials'

/** Limite de transporte de uma seleção explícita; não limita o inventário ou a cotação. */
export const ACTIVITY_LIBRARY_COMMERCIAL_SELECTION_LIMIT = 100
const selection = <T extends z.ZodType<string>>(item: T) =>
  z
    .array(item)
    .min(1)
    .max(ACTIVITY_LIBRARY_COMMERCIAL_SELECTION_LIMIT)
    .refine((values) => new Set(values).size === values.length, 'Seleção repetida.')
    .transform((values) => [...values].sort())
    .readonly()
export const ActivityLibraryCommercialQuerySchema = z
  .discriminatedUnion('by', [
    z.strictObject({ by: z.literal('id'), values: selection(IdentityUuidSchema) }),
    z.strictObject({ by: z.literal('slug'), values: selection(ActivityLibrarySlugSchema) }),
  ])
  .readonly()
const identityFields = {
  libraryId: IdentityUuidSchema,
  slug: ActivityLibrarySlugSchema,
  title: z.string().min(3).max(120),
  metadataVersion: VersionSchema,
}
export type ActivityLibraryCommercialIdentityInput = {
  libraryId: string
  slug: string
  title: string
  metadataVersion: number
}
/** Acervo, vendabilidade e instante de consulta não alteram a identidade comercial congelada. */
export function activityLibraryCommercialIdentityText(
  value: ActivityLibraryCommercialIdentityInput,
) {
  return JSON.stringify({
    libraryId: value.libraryId.toLowerCase(),
    slug: value.slug,
    title: value.title,
    metadataVersion: value.metadataVersion,
  })
}
/** O produtor e o consumidor S2S conferem o SHA256 do texto canônico; o DTO é portátil no navegador. */
export const ActivityLibraryCommercialIdentitySchema = z
  .strictObject({ ...identityFields, fingerprint: Sha256Schema })
  .readonly()
export const ActivityLibraryCommercialEntrySchema = z
  .strictObject({
    lookupKey: z.string().min(2).max(60),
    library: ActivityLibraryCommercialIdentitySchema.nullable(),
    sellable: z.boolean(),
  })
  .refine(
    (value) => value.library !== null || !value.sellable,
    'Biblioteca inexistente não é vendável.',
  )
  .readonly()
export const ActivityLibraryCommercialAnswerSchema = z
  .strictObject({
    request: ActivityLibraryCommercialQuerySchema,
    entries: z
      .array(ActivityLibraryCommercialEntrySchema)
      .min(1)
      .max(ACTIVITY_LIBRARY_COMMERCIAL_SELECTION_LIMIT)
      .readonly(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    const start = Date.parse(value.checkedAt),
      end = Date.parse(value.validUntil)
    if (end <= start || end > start + 2000)
      ctx.addIssue({ code: 'custom', message: 'Janela comercial inválida.' })
    if (
      value.entries.length !== value.request.values.length ||
      value.entries.some((entry, index) => {
        const key = value.request.values[index]
        return (
          entry.lookupKey !== key ||
          (entry.library !== null &&
            (value.request.by === 'id' ? entry.library.libraryId : entry.library.slug) !== key)
        )
      })
    )
      ctx.addIssue({ code: 'custom', message: 'A resposta não corresponde à seleção completa.' })
    const identities = value.entries.flatMap((entry) => (entry.library ? [entry.library] : []))
    if (
      new Set(identities.map((library) => library.libraryId)).size !== identities.length ||
      new Set(identities.map((library) => library.slug)).size !== identities.length
    )
      ctx.addIssue({ code: 'custom', message: 'Identidade de biblioteca repetida na fonte.' })
  })
  .readonly()
export type ActivityLibraryCommercialQuery = z.infer<typeof ActivityLibraryCommercialQuerySchema>
export type ActivityLibraryCommercialIdentity = z.infer<
  typeof ActivityLibraryCommercialIdentitySchema
>
export type ActivityLibraryCommercialAnswer = z.infer<typeof ActivityLibraryCommercialAnswerSchema>

/** Pesquisa de metadados para a seleção administrativa, sem conceder direito nem fixar preço. */
export const ActivityLibraryCommercialSearchSchema = z
  .strictObject({
    query: z.string().trim().max(120).default(''),
    limit: z.number().int().min(1).max(100).default(20),
    afterLibraryId: IdentityUuidSchema.optional(),
  })
  .readonly()
export const ActivityLibraryCommercialSearchPageSchema = z
  .strictObject({
    request: ActivityLibraryCommercialSearchSchema,
    libraries: z.array(z.strictObject(identityFields).readonly()).max(100).readonly(),
    nextLibraryId: IdentityUuidSchema.nullable(),
  })
  .superRefine((page, ctx) => {
    if (
      page.libraries.length > page.request.limit ||
      page.libraries.some((item, index) => {
        const previous =
          index === 0 ? page.request.afterLibraryId : page.libraries[index - 1]?.libraryId
        return previous !== undefined && item.libraryId <= previous
      })
    )
      ctx.addIssue({ code: 'custom', message: 'Página de bibliotecas fora da seleção ou ordem.' })
    if (page.nextLibraryId !== null && page.nextLibraryId !== page.libraries.at(-1)?.libraryId)
      ctx.addIssue({ code: 'custom', message: 'Continuação de bibliotecas divergente.' })
  })
  .readonly()
export type ActivityLibraryCommercialSearch = z.infer<typeof ActivityLibraryCommercialSearchSchema>
export type ActivityLibraryCommercialSearchPage = z.infer<
  typeof ActivityLibraryCommercialSearchPageSchema
>
