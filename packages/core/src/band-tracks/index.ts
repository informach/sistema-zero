/**
 * Trilhas por faixa (lote T6): a trilha é área × faixa, com itens em ordem (curso ou atividade da
 * biblioteca). Cada item pode valer como desafio para a faixa ANTERIOR; a trilha aponta para a
 * trilha seguinte (mesma área, faixa seguinte), de onde saem os desafios da faixa dela.
 *
 * - Faixa nula = trilha livre ("Para todas as idades"): aparece em qualquer faixa.
 * - O público (`kids`/`adult`) diz em que aplicativo a trilha aparece. A faixa Realizador é dos
 *   adultos; as outras, das crianças; a livre existe nos dois.
 * - A trilha guarda só a referência dos itens: um curso, um progresso, em todas as trilhas em que
 *   aparecer.
 */
import { z } from 'zod'
import { type AgeBand, AgeBandSchema, previousAgeBand } from '../age-bands'
import { LearningAreaSlugSchema } from '../band-authoring/area-slug'
import { IdentityUuidSchema } from '../identity'

export const BAND_TRACK_AUDIENCES = ['kids', 'adult'] as const
export type BandTrackAudience = (typeof BAND_TRACK_AUDIENCES)[number]
export const BAND_TRACK_STATUSES = ['draft', 'published'] as const
export type BandTrackStatus = (typeof BAND_TRACK_STATUSES)[number]
export const BAND_TRACK_ITEM_KINDS = ['course', 'activity'] as const
export type BandTrackItemKind = (typeof BAND_TRACK_ITEM_KINDS)[number]

/** O teto de itens (a trilha livre da Jornada passa de 30 cursos). */
export const BAND_TRACK_MAX_ITEMS = 80
export const BAND_TRACK_MAX_GOALS = 8

const TrackNameSchema = z.string().trim().min(3, 'Dê um nome com pelo menos 3 letras.').max(120)
const TrackObjectiveSchema = z.string().trim().min(10, 'Escreva o objetivo em uma frase.').max(500)
/** "Nesta trilha você vai": uma linha por meta, a criança vê esta lista. */
export const BandTrackGoalsSchema = z
  .array(z.string().trim().min(3, 'Escreva cada meta em poucas palavras.').max(120))
  .max(BAND_TRACK_MAX_GOALS, `No máximo ${BAND_TRACK_MAX_GOALS} metas.`)

export const BandTrackItemInputSchema = z.strictObject({
  kind: z.enum(BAND_TRACK_ITEM_KINDS),
  id: IdentityUuidSchema,
  /** Vale como desafio para a faixa anterior à da trilha. */
  challenge: z.boolean(),
})
export type BandTrackItemInput = z.infer<typeof BandTrackItemInputSchema>

export const BandTrackItemsSchema = z
  .array(BandTrackItemInputSchema)
  .max(BAND_TRACK_MAX_ITEMS, `Uma trilha tem no máximo ${BAND_TRACK_MAX_ITEMS} itens.`)
  .refine(
    (items) => new Set(items.map((item) => `${item.kind}:${item.id}`)).size === items.length,
    'O mesmo item aparece duas vezes na trilha.',
  )

/** A faixa combina com o público: Realizador só nos adultos; as das crianças, só no Kids. */
export function bandTrackAudienceIssue(
  audience: BandTrackAudience,
  band: AgeBand | null,
): string | null {
  if (band === null) return null
  if (audience === 'adult' && band !== 'realizador')
    return 'As trilhas dos adultos ficam na faixa Realizador (ou são livres).'
  if (audience === 'kids' && band === 'realizador')
    return 'A faixa Realizador é dos adultos: escolha uma faixa das crianças.'
  return null
}

/** Desafio só existe onde há faixa anterior (nem na Faísca, nem na trilha livre). */
export function bandTrackChallengeIssue(
  band: AgeBand | null,
  items: readonly Pick<BandTrackItemInput, 'challenge'>[],
): string | null {
  if (!items.some((item) => item.challenge)) return null
  if (band === null || previousAgeBand(band) === null)
    return 'Só a trilha de uma faixa com faixa anterior tem itens de desafio.'
  return null
}

export const BandTrackCreateSchema = z
  .strictObject({
    name: TrackNameSchema,
    objective: TrackObjectiveSchema,
    audience: z.enum(BAND_TRACK_AUDIENCES),
    areaSlug: LearningAreaSlugSchema.nullable(),
    ageBand: AgeBandSchema.nullable(),
    nextTrackId: IdentityUuidSchema.nullable().default(null),
    goals: BandTrackGoalsSchema.default([]),
    items: BandTrackItemsSchema.default([]),
  })
  .superRefine((track, ctx) => {
    const audience = bandTrackAudienceIssue(track.audience, track.ageBand)
    if (audience) ctx.addIssue({ code: 'custom', path: ['ageBand'], message: audience })
    const challenge = bandTrackChallengeIssue(track.ageBand, track.items)
    if (challenge) ctx.addIssue({ code: 'custom', path: ['items'], message: challenge })
  })
export type BandTrackCreate = z.infer<typeof BandTrackCreateSchema>

/** Só os campos enviados mudam; o público não muda. `version` evita trocar o que outra pessoa mudou. */
export const BandTrackPatchSchema = z.strictObject({
  version: z.number().int().positive(),
  name: TrackNameSchema.optional(),
  objective: TrackObjectiveSchema.optional(),
  areaSlug: LearningAreaSlugSchema.nullable().optional(),
  ageBand: AgeBandSchema.nullable().optional(),
  nextTrackId: IdentityUuidSchema.nullable().optional(),
  goals: BandTrackGoalsSchema.optional(),
  items: BandTrackItemsSchema.optional(),
  status: z.enum(BAND_TRACK_STATUSES).optional(),
  featured: z.boolean().optional(),
  archived: z.boolean().optional(),
})
export type BandTrackPatch = z.infer<typeof BandTrackPatchSchema>

/** Como um item está agora (o curso pode estar em rascunho; a atividade, sem revisão no ar). */
export const BAND_TRACK_ITEM_STATES = ['live', 'draft', 'archived'] as const
export type BandTrackItemState = (typeof BAND_TRACK_ITEM_STATES)[number]

export interface BandTrackItemView {
  readonly kind: BandTrackItemKind
  readonly id: string
  readonly title: string
  readonly state: BandTrackItemState
  readonly ageBand: AgeBand | null
  readonly allAges: boolean
  readonly challenge: boolean
  readonly position: number
}

export interface BandTrackView {
  readonly id: string
  readonly name: string
  readonly objective: string
  readonly audience: BandTrackAudience
  readonly areaSlug: string | null
  readonly ageBand: AgeBand | null
  readonly nextTrackId: string | null
  readonly goals: readonly string[]
  readonly status: BandTrackStatus
  readonly featured: boolean
  readonly archived: boolean
  readonly sortOrder: number
  readonly version: number
  readonly updatedAt: string
  readonly items: readonly BandTrackItemView[]
}

/** Uma trilha na matriz: quantos itens e quantos valem como desafio para a faixa anterior. */
export interface BandTrackSummary {
  readonly id: string
  readonly name: string
  readonly audience: BandTrackAudience
  readonly areaSlug: string | null
  readonly ageBand: AgeBand | null
  readonly status: BandTrackStatus
  readonly archived: boolean
  readonly items: number
  readonly challenges: number
}

export interface BandTrackMatrixView {
  readonly tracks: readonly BandTrackSummary[]
  /** Cursos e atividades no ar que ainda não estão em nenhuma trilha (até 50). */
  readonly itemsWithoutTrack: readonly {
    readonly kind: BandTrackItemKind
    readonly id: string
    readonly title: string
    readonly ageBand: AgeBand | null
  }[]
}
