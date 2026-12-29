import { z } from 'zod'
import { ActivityLevelRangeSchema, ActivitySuggestedAgesSchema } from '../activity-library/record'
import { AgeBandSchema } from '../age-bands'
import { LearningAreaSlugSchema } from '../band-authoring/area-slug'
import { IdentityUuidSchema } from '../identity'
import { LearnerPedagogicalClassificationsSchema } from '../learning-difficulty'

export const ACTIVITY_CATALOGUE_PAGE_LIMIT = 20
/** Exact PG timestamp, never rounded through JavaScript Date for keyset pagination. */
export const ActivityCatalogueCursorSchema = z
  .strictObject({
    kind: z.enum(['libraries', 'activities']),
    libraryId: IdentityUuidSchema.nullable(),
    createdAt: z.iso.datetime({ precision: 6 }),
    id: IdentityUuidSchema,
  })
  .refine(
    (cursor) => (cursor.kind === 'libraries') === (cursor.libraryId === null),
    'Cursor inconsistente.',
  )
export type ActivityCatalogueCursor = z.infer<typeof ActivityCatalogueCursorSchema>
export const ActivityCatalogueQuerySchema = z.strictObject({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(ACTIVITY_CATALOGUE_PAGE_LIMIT)
    .default(ACTIVITY_CATALOGUE_PAGE_LIMIT),
  after: z.string().min(1).max(600).optional(),
})
export type ActivityCatalogueQuery = z.infer<typeof ActivityCatalogueQuerySchema>

/**
 * As atividades de UMA biblioteca, na visão da criança: o mapa só abre com o acervo inteiro (até
 * 287 atividades), e cada pedido custa uma ida ao servidor. De 20 em 20 eram 15 pedidos em fila.
 */
export const ACTIVITY_LIBRARY_ITEMS_PAGE_LIMIT = 100
export const ActivityLibraryItemsQuerySchema = ActivityCatalogueQuerySchema.extend({
  /** O mapa pede o andamento apenas com a primeira página, sob a mesma leitura da biblioteca. */
  withProgress: z.literal('true').optional(),
  /** Só a primeira página combinada pode indicar se há simulados, sem listar as provas. */
  withAssessmentHint: z.literal('true').optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(ACTIVITY_LIBRARY_ITEMS_PAGE_LIMIT)
    .default(ACTIVITY_CATALOGUE_PAGE_LIMIT),
}).refine((q) => !(q.after && q.withProgress) && (!q.withAssessmentHint || !!q.withProgress))

export function activityCataloguePageSchema<T extends z.ZodType>(
  item: T,
  limit = ACTIVITY_CATALOGUE_PAGE_LIMIT,
) {
  return z
    .strictObject({
      items: z.array(item).max(limit),
      nextCursor: ActivityCatalogueCursorSchema.nullable(),
      hasMore: z.boolean(),
    })
    .refine((page) => page.hasMore === (page.nextCursor !== null), 'Continuação inconsistente.')
}

export const ActivityCatalogueLibrarySchema = z.strictObject({
  libraryId: IdentityUuidSchema,
  /** O endereço fixo da biblioteca. É por ele, e nunca pelo nome, que o código a reconhece. */
  slug: z.string().min(2).max(60).optional(),
  /** O nome e o convite da criança; sem eles, o nome e a descrição internos. */
  title: z.string().min(1).max(120),
  description: z.string().max(2000),
  /** A matéria e a ordem ("Matemática · 1 de 3"). Ausente quando a biblioteca não tem. */
  label: z.string().min(1).max(60).optional(),
})
export const ActivityCatalogueLibraryPageSchema = activityCataloguePageSchema(
  ActivityCatalogueLibrarySchema,
)
export const LearnerLibraryAccessSchema = ActivityCatalogueLibrarySchema.extend({
  libraryLicenseId: IdentityUuidSchema,
})
export const LearnerLibraryPageSchema = activityCataloguePageSchema(LearnerLibraryAccessSchema)

export const ActivityCatalogueItemSchema = z.strictObject({
  activityId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  number: z.number().int().min(1),
  title: z.string().min(1).max(160),
  publishedAt: z.iso.datetime(),
  variants: z
    .array(z.strictObject({ id: IdentityUuidSchema, title: z.string().min(1).max(200) }))
    .max(100),
  /** Referência curricular histórica; `null` na revisão sem ficha. Não é dificuldade nem trava. */
  levels: ActivityLevelRangeSchema.nullable(),
  /**
   * Trilhas por faixa (U2, "Sugerir atividade pela faixa"): a faixa e a área da trilha, da ficha;
   * `null` na revisão que ainda não as tem (ausente com members anterior). Só mostram e filtram:
   * nunca travam.
   */
  ageBand: AgeBandSchema.nullable().optional(),
  learningArea: LearningAreaSlugSchema.nullable().optional(),
  pedagogicalClassifications: LearnerPedagogicalClassificationsSchema.optional(),
})
export const ActivityCataloguePageSchema = activityCataloguePageSchema(
  ActivityCatalogueItemSchema,
  ACTIVITY_LIBRARY_ITEMS_PAGE_LIMIT,
)

/**
 * Como a família tem a biblioteca (Mesa da família, lote 4): `included` = pela assinatura (alguma
 * concessão que cobre é o catálogo digital da família); `standalone` = só pela compra avulsa (ou
 * outra concessão da própria biblioteca). Sai da mesma cobertura de licença que decide o acesso.
 */
export const GUARDIAN_LIBRARY_ACCESS = ['included', 'standalone'] as const
export type GuardianLibraryAccess = (typeof GUARDIAN_LIBRARY_ACCESS)[number]
/**
 * "Ele já fez / ainda não" (Mesa da família, lote 4): o andamento da criança escolhida numa
 * atividade, em QUALQUER revisão (a régua das sugestões e da trilha): `completed` = alguma
 * tentativa concluída; `in_progress` = uma aberta; `not_started` = nenhuma.
 */
export const GUARDIAN_LEARNER_ACTIVITY_PROGRESS = [
  'completed',
  'in_progress',
  'not_started',
] as const
export type GuardianLearnerActivityProgress = (typeof GUARDIAN_LEARNER_ACTIVITY_PROGRESS)[number]

/** A biblioteca na visão do responsável. `access` ausente = o members anterior ou sem a fonte. */
export const GuardianCatalogueLibrarySchema = ActivityCatalogueLibrarySchema.extend({
  access: z.enum(GUARDIAN_LIBRARY_ACCESS).optional(),
})
export const GuardianCatalogueLibraryPageSchema = activityCataloguePageSchema(
  GuardianCatalogueLibrarySchema,
)
/**
 * A atividade na visão do responsável (nunca na da criança: a página dela continua
 * `ActivityCataloguePageSchema`, estrita). `suggestedAges` = a idade sugerida da ficha (`null` na
 * revisão sem ela); `learnerProgress` só com UMA criança pedida. Ausentes com o members anterior.
 */
export const GuardianActivityCatalogueItemSchema = ActivityCatalogueItemSchema.extend({
  suggestedAges: ActivitySuggestedAgesSchema.nullable().optional(),
  learnerProgress: z.enum(GUARDIAN_LEARNER_ACTIVITY_PROGRESS).optional(),
})
export const GuardianActivityCataloguePageSchema = activityCataloguePageSchema(
  GuardianActivityCatalogueItemSchema,
)
export const GuardianCataloguePageSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('libraries'), page: GuardianCatalogueLibraryPageSchema }),
  z.strictObject({
    kind: z.literal('activities'),
    libraryId: IdentityUuidSchema,
    /** Como a família tem esta biblioteca (ver `GUARDIAN_LIBRARY_ACCESS`). */
    access: z.enum(GUARDIAN_LIBRARY_ACCESS).optional(),
    page: GuardianActivityCataloguePageSchema,
  }),
])
export type LearnerLibraryPage = z.infer<typeof LearnerLibraryPageSchema>
export type ActivityCataloguePage = z.infer<typeof ActivityCataloguePageSchema>
export type ActivityCatalogueLibraryPage = z.infer<typeof ActivityCatalogueLibraryPageSchema>
export type GuardianCatalogueLibraryPage = z.infer<typeof GuardianCatalogueLibraryPageSchema>
export type GuardianActivityCataloguePage = z.infer<typeof GuardianActivityCataloguePageSchema>
export type GuardianCataloguePage = z.infer<typeof GuardianCataloguePageSchema>

/**
 * O filtro das atividades de uma biblioteca pela faixa (trilhas por faixa, U2: prancha Fam-Sugerir),
 * feito no servidor para a paginação valer: `faixa` = as atividades da faixa e as livres (sem faixa
 * na ficha); `desafio` = só as da faixa pedida (a seguinte à da criança).
 */
export const ACTIVITY_BAND_FILTER_MODES = ['faixa', 'desafio'] as const
export type ActivityBandFilterMode = (typeof ACTIVITY_BAND_FILTER_MODES)[number]
export interface ActivityBandFilter {
  band: z.infer<typeof AgeBandSchema>
  mode: ActivityBandFilterMode
}

export const GuardianCatalogueQuerySchema = ActivityCatalogueQuerySchema.extend({
  libraryId: IdentityUuidSchema.optional(),
  band: AgeBandSchema.optional(),
  bandMode: z.enum(ACTIVITY_BAND_FILTER_MODES).optional(),
})
  .refine(
    (query) => (query.band === undefined) === (query.bandMode === undefined),
    'A faixa e o modo do filtro vêm juntos.',
  )
  .refine(
    (query) => query.band === undefined || query.libraryId !== undefined,
    'O filtro pela faixa vale só dentro de uma biblioteca.',
  )

/** O filtro pedido na página do responsável (`null` = todas as atividades). */
export function activityBandFilterOf(query: {
  band?: ActivityBandFilter['band']
  bandMode?: ActivityBandFilterMode
}): ActivityBandFilter | null {
  return query.band && query.bandMode ? { band: query.band, mode: query.bandMode } : null
}
