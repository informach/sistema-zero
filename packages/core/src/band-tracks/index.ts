/**
 * Trilhas por faixa (lote T6): a trilha é área × faixa, com itens em ordem (curso, atividade da
 * biblioteca ou a biblioteca inteira, Marco B). Cada item pode valer como desafio para a faixa ANTERIOR; a trilha aponta para a
 * trilha seguinte (mesma área, faixa seguinte), de onde saem os desafios da faixa dela.
 *
 * - Faixa nula = trilha livre ("Para todas as idades"): aparece em qualquer faixa.
 * - O público (`kids`/`adult`) diz em que aplicativo a trilha aparece. Realizador também pode aparecer no Kids;
 *   o público permanece explícito, sem converter identidade ou dados; a livre existe nos dois.
 * - A trilha guarda só a referência dos itens: um curso, um progresso, em todas as trilhas em que
 *   aparecer.
 */
import { z } from 'zod'
import {
  type AgeBand,
  AgeBandSchema,
  compareAgeBands,
  type LearnerAgeBandView,
  LearnerAgeBandViewSchema,
  previousAgeBand,
} from '../age-bands'
import { LearningAreaSlugSchema } from '../band-authoring/area-slug'
import { type ModuleAnimation, ModuleAnimationSchema } from '../course/module-animation'
import { CoursePresenterNameSchema } from '../course/presenter'
import { IdentityUuidSchema } from '../identity'
import {
  type LearnerPedagogicalClassification,
  LearnerPedagogicalClassificationsSchema,
} from '../learning-difficulty'
import { TrailBadgeSchema } from '../trail-badge'

export const BAND_TRACK_AUDIENCES = ['kids', 'adult'] as const
export type BandTrackAudience = (typeof BAND_TRACK_AUDIENCES)[number]
export const BAND_TRACK_STATUSES = ['draft', 'published'] as const
export type BandTrackStatus = (typeof BAND_TRACK_STATUSES)[number]
/**
 * O tipo de cada etapa. `library` (Marco B, 12/12/2026) é a biblioteca inteira numa etapa só: a
 * criança abre a etapa e vê as atividades dela em ordem (as que estão no ar e, na trilha com faixa,
 * as da faixa da trilha). O `id` do item é o da biblioteca.
 */
export const BAND_TRACK_ITEM_KINDS = ['course', 'activity', 'library'] as const
export type BandTrackItemKind = (typeof BAND_TRACK_ITEM_KINDS)[number]

/** "12 atividades · 3 feitas" (a linha da etapa biblioteca, na trilha e no Admin). */
export function bandTrackLibraryProgress(done: number, total: number): string {
  const atividades = total === 1 ? '1 atividade' : `${total} atividades`
  if (done <= 0) return atividades
  return `${atividades} · ${done === 1 ? '1 feita' : `${done} feitas`}`
}

/** O teto de itens (a trilha livre da Jornada passa de 30 cursos). */
export const BAND_TRACK_MAX_ITEMS = 80
export const BAND_TRACK_MAX_GOALS = 8

/**
 * As mensagens próprias dos contratos (as que podem ir para a tela). Qualquer outra falha de forma
 * vira "Confira o campo X" em quem valida: a mensagem padrão do zod é em inglês.
 */
export const BAND_TRACK_MESSAGES = {
  name: 'Dê um nome de 3 a 120 letras.',
  objective: 'Escreva o objetivo em uma frase (até 500 letras).',
  goal: 'Escreva cada meta em poucas palavras (de 3 a 120 letras).',
  goals: `No máximo ${BAND_TRACK_MAX_GOALS} metas.`,
  items: `Uma trilha tem no máximo ${BAND_TRACK_MAX_ITEMS} itens.`,
  duplicate: 'O mesmo item aparece duas vezes na trilha.',
  unitTitle: 'Dê à unidade um nome de 3 a 80 letras.',
  units: 'Uma trilha tem no máximo 20 unidades.',
  unitDuplicate: 'A mesma unidade aparece duas vezes na trilha.',
  unitUnknown: 'Um dos itens está numa unidade que não existe nesta trilha.',
  unitSummary: 'Escreva o resumo da unidade em até 200 letras.',
} as const

const TrackNameSchema = z
  .string()
  .trim()
  .min(3, BAND_TRACK_MESSAGES.name)
  .max(120, BAND_TRACK_MESSAGES.name)
const TrackObjectiveSchema = z
  .string()
  .trim()
  .min(10, BAND_TRACK_MESSAGES.objective)
  .max(500, BAND_TRACK_MESSAGES.objective)
/** "Nesta trilha você vai": uma linha por meta, a criança vê esta lista. */
export const BandTrackGoalsSchema = z
  .array(z.string().trim().min(3, BAND_TRACK_MESSAGES.goal).max(120, BAND_TRACK_MESSAGES.goal))
  .max(BAND_TRACK_MAX_GOALS, BAND_TRACK_MESSAGES.goals)

export const BandTrackItemInputSchema = z.strictObject({
  kind: z.enum(BAND_TRACK_ITEM_KINDS),
  id: IdentityUuidSchema,
  /** Vale como desafio para a faixa anterior à da trilha. */
  challenge: z.boolean(),
  /**
   * A unidade do item (Marco B, B5): o id de uma das `units` da trilha. Ausente ou `null` = a
   * primeira unidade (a "Unidade 1" implícita na trilha sem unidades).
   */
  unit: IdentityUuidSchema.nullable().optional(),
})
export type BandTrackItemInput = z.infer<typeof BandTrackItemInputSchema>

export const BandTrackItemsSchema = z
  .array(BandTrackItemInputSchema)
  .max(BAND_TRACK_MAX_ITEMS, BAND_TRACK_MESSAGES.items)
  .refine(
    (items) => new Set(items.map((item) => `${item.kind}:${item.id}`)).size === items.length,
    BAND_TRACK_MESSAGES.duplicate,
  )

/** O público adulto conserva Realizador; Kids também acolhe Realizador. */
export function bandTrackAudienceIssue(
  audience: BandTrackAudience,
  band: AgeBand | null,
): string | null {
  if (band === null) return null
  if (audience === 'adult' && band !== 'realizador')
    return 'As trilhas dos adultos ficam na faixa Realizador (ou são livres).'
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

// ── As unidades da trilha e o baú no fim de cada uma (Marco B, B4 e B5) ────────────────────────

/** O teto de unidades de uma trilha. */
export const BAND_TRACK_MAX_UNITS = 20
/** O teto do resumo da unidade (Marco B, B6). */
export const BAND_TRACK_UNIT_SUMMARY_MAX = 200

/** O teto do prêmio que a equipe pode pôr no baú de uma unidade. */
export const BAND_TRACK_CHEST_MAX = { xp: 500, coins: 300 } as const

/** O prêmio do baú da unidade (XP e moedas), quando a equipe troca o padrão. */
export const BandTrackChestSchema = z.strictObject({
  xp: z.number().int().min(0).max(BAND_TRACK_CHEST_MAX.xp),
  coins: z.number().int().min(0).max(BAND_TRACK_CHEST_MAX.coins),
})
export type BandTrackChest = z.infer<typeof BandTrackChestSchema>

/**
 * O padrão por faixa do baú da unidade SEM curso (cresce com a faixa, como o resto da
 * gamificação). A unidade com curso dá a soma dos baús dos módulos dos cursos dela. A trilha livre
 * (sem faixa) usa `BAND_TRACK_FREE_CHEST`.
 */
export const BAND_TRACK_CHEST_DEFAULTS: Readonly<Record<AgeBand, BandTrackChest>> = {
  faisca: { xp: 40, coins: 25 },
  explorador: { xp: 50, coins: 30 },
  construtor: { xp: 60, coins: 35 },
  inventor: { xp: 70, coins: 40 },
  arquiteto: { xp: 80, coins: 45 },
  visionario: { xp: 90, coins: 50 },
  realizador: { xp: 100, coins: 55 },
}
export const BAND_TRACK_FREE_CHEST: BandTrackChest = { xp: 50, coins: 30 }

/** O prêmio padrão (ou o que a equipe pôs) do baú da unidade sem curso. */
export function bandTrackChestPrize(
  band: AgeBand | null,
  chest: BandTrackChest | null | undefined,
): BandTrackChest {
  if (chest) return chest
  return band ? BAND_TRACK_CHEST_DEFAULTS[band] : BAND_TRACK_FREE_CHEST
}

/** O baú como a criança vê: fechado (falta terminar), pronto para abrir ou já aberto. */
export const LEARNER_CHEST_STATES = ['fechado', 'pronto', 'aberto'] as const
export type LearnerChestState = (typeof LEARNER_CHEST_STATES)[number]

export interface LearnerTrackChestView {
  readonly state: LearnerChestState
  /** O que o baú dá (ou deu, quando aberto). */
  readonly xp: number
  readonly coins: number
}

const LearnerTrackChestViewSchema = z.strictObject({
  state: z.enum(LEARNER_CHEST_STATES),
  xp: z.number().int().min(0),
  coins: z.number().int().min(0),
})

/** A resposta de abrir o baú de uma unidade da trilha: o que entrou AGORA. */
export const TrackChestClaimSchema = z.strictObject({
  xpAwarded: z.number().int().min(0),
  coinsAwarded: z.number().int().min(0),
})
export type TrackChestClaim = z.infer<typeof TrackChestClaimSchema>

/**
 * Uma unidade como o editor manda (Marco B, B5). O id vem do editor e fica estável entre
 * gravações: é a chave do baú aberto. `chest` = o prêmio próprio (`null` = o padrão).
 */
export const BandTrackUnitInputSchema = z.strictObject({
  id: IdentityUuidSchema,
  title: z
    .string()
    .trim()
    .min(3, BAND_TRACK_MESSAGES.unitTitle)
    .max(80, BAND_TRACK_MESSAGES.unitTitle),
  chest: BandTrackChestSchema.nullable(),
  /** O resumo curto da unidade (Marco B, B6), como o do módulo do curso; opcional. */
  summary: z
    .string()
    .trim()
    .max(BAND_TRACK_UNIT_SUMMARY_MAX, BAND_TRACK_MESSAGES.unitSummary)
    .nullable()
    .optional(),
  /** A animação do ediSVG da unidade (Marco B, B6): o mesmo contrato da do módulo do curso. */
  animation: ModuleAnimationSchema.nullable().optional(),
})
export type BandTrackUnitInput = z.infer<typeof BandTrackUnitInputSchema>

export const BandTrackUnitsSchema = z
  .array(BandTrackUnitInputSchema)
  .max(BAND_TRACK_MAX_UNITS, BAND_TRACK_MESSAGES.units)
  .refine(
    (units) => new Set(units.map((unit) => unit.id.toLowerCase())).size === units.length,
    BAND_TRACK_MESSAGES.unitDuplicate,
  )

/** Os itens só apontam para unidades da própria trilha (sem unidade = a primeira). */
export function bandTrackUnitIssue(
  units: readonly Pick<BandTrackUnitInput, 'id'>[],
  items: readonly Pick<BandTrackItemInput, 'unit'>[],
): string | null {
  const ids = new Set(units.map((unit) => unit.id.toLowerCase()))
  return items.some((item) => item.unit && !ids.has(item.unit.toLowerCase()))
    ? BAND_TRACK_MESSAGES.unitUnknown
    : null
}

/** O nome da unidade implícita (a trilha sem unidades) e o padrão das novas no editor. */
export function bandTrackUnitDefaultTitle(index: number): string {
  return `Unidade ${index + 1}`
}

/** "Unidade 2 de 4" (o andamento da unidade na trilha). */
export function bandTrackUnitLine(index: number, total: number): string {
  return `Unidade ${index + 1} de ${total}`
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
    /**
     * As unidades em ordem (Marco B, B5); ausente ou vazia = uma "Unidade 1" implícita. Opcional
     * (sem padrão): quem cria sem unidades manda o corpo de sempre.
     */
    units: BandTrackUnitsSchema.optional(),
  })
  .superRefine((track, ctx) => {
    const unit = bandTrackUnitIssue(track.units ?? [], track.items)
    if (unit) ctx.addIssue({ code: 'custom', path: ['items'], message: unit })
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
  /** As unidades em ordem (Marco B, B5). Mandar as unidades exige mandar os itens junto. */
  units: BandTrackUnitsSchema.optional(),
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
  /** Na etapa biblioteca: quantas atividades dela estão no ar (as outras etapas não trazem). */
  readonly libraryActivities?: number
  /** A unidade do item (Marco B, B5); `null` ou ausente = a primeira. */
  readonly unitId?: string | null
}

/** Uma unidade da trilha como o editor lê (Marco B, B5). */
export interface BandTrackUnitView {
  readonly id: string
  readonly title: string
  readonly position: number
  /** O prêmio próprio do baú; `null` = o padrão. */
  readonly chest: BandTrackChest | null
  /** O resumo e a animação da unidade (Marco B, B6); ausentes ou `null` = sem. */
  readonly summary?: string | null
  readonly animation?: ModuleAnimation | null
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
  /** As unidades em ordem (Marco B, B5); vazia ou ausente = a "Unidade 1" implícita. */
  readonly units?: readonly BandTrackUnitView[]
}

/** Uma trilha na matriz: quantos itens e quantos valem como desafio para a faixa anterior. */
export interface BandTrackSummary {
  readonly id: string
  readonly name: string
  readonly audience: BandTrackAudience
  readonly areaSlug: string | null
  readonly ageBand: AgeBand | null
  /** A trilha seguinte (de onde saem os desafios desta faixa); `null` sem seguinte. */
  readonly nextTrackId: string | null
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
    /** Aplicativos em que o conteúdo pode entrar; a faixa Realizador não os determina. */
    readonly audiences?: readonly BandTrackAudience[]
  }[]
  /**
   * "Atividades fora de trilha" (Marco B): as atividades no ar que não estão em trilha nenhuma (nem
   * sozinhas, nem pela biblioteca inteira) e as bibliotecas publicadas que não são etapa de trilha
   * nenhuma. Até `BAND_TRACK_LOOSE_ACTIVITIES_LIMIT`, em ordem alfabética.
   */
  readonly activitiesWithoutTrack?: readonly BandTrackLooseActivity[]
}

/** O teto da lista "Atividades fora de trilha". */
export const BAND_TRACK_LOOSE_ACTIVITIES_LIMIT = 200

/** Uma atividade (ou biblioteca inteira) que a criança ainda não vê porque não está em trilha. */
export interface BandTrackLooseActivity {
  readonly kind: 'activity' | 'library'
  readonly id: string
  readonly title: string
  /** A biblioteca da atividade (na biblioteca inteira, ela mesma). */
  readonly libraryId: string
  readonly libraryTitle: string
  /** A faixa da revisão no ar; na biblioteca, a faixa quando as atividades no ar têm uma só. */
  readonly ageBand: AgeBand | null
  /** Quando foi publicada (a revisão no ar; na biblioteca, a publicação dela). */
  readonly publishedAt: string | null
  /** Na biblioteca inteira: quantas atividades dela estão no ar. */
  readonly activities?: number
}

// ── Quem já começou a trilha (lote FE, veio da tela antiga de trilhas) ─────────────────────────

/** Grupos com menos gente que isto não aparecem nos números da trilha. */
export const BAND_TRACK_PRIVACY_FLOOR = 10

/**
 * Quem começou os cursos da trilha e quem seguiu para outro curso dela. Conta cada aluno (uma
 * conta adulta ou uma criança) e só os itens que são curso: atividade da biblioteca não entra.
 * Abaixo do piso, o número vem `null` ("não exibido por privacidade"). Quando o número de algum
 * curso seria um grupo pequeno (ou deixaria um de fora), o total e "seguiram" somem junto. Os
 * números de cada curso NÃO saem (revisão do FE): com eles, quem fez dois cursos sairia pela
 * subtração (curso A + curso B − total), mesmo com "seguiram" escondido.
 */
export const BandTrackStartStatsSchema = z.strictObject({
  trackId: IdentityUuidSchema,
  started: z.number().int().min(0).nullable(),
  continued: z.number().int().min(0).nullable(),
})
export type BandTrackStartStats = z.infer<typeof BandTrackStartStatsSchema>

/** As contagens cruas (sem o piso): o total, quem fez dois cursos ou mais e cada curso. */
export interface BandTrackStartCounts {
  readonly started: number
  readonly continued: number
  readonly courses: readonly { readonly courseId: string; readonly started: number }[]
}

function bandTrackCount(value: number): number | null {
  return value >= BAND_TRACK_PRIVACY_FLOOR ? value : null
}

/** Um subconjunto do total: some também quando o que sobra dele é um grupo pequeno. */
function bandTrackSubsetCount(value: number, total: number): number | null {
  const complement = total - value
  return complement < 0 || (complement > 0 && bandTrackCount(complement) === null)
    ? null
    : bandTrackCount(value)
}

/** Aplica o piso de privacidade às contagens de quem começou a trilha. */
export function bandTrackStartStats(
  trackId: string,
  counts: BandTrackStartCounts,
): BandTrackStartStats {
  // Com o número de algum curso pequeno demais (ou o que sobra dele), o total e "seguiram" somem
  // junto: pela diferença daria para achar o grupo pequeno.
  const hidden = counts.courses.some(
    (course) => bandTrackSubsetCount(course.started, counts.started) === null,
  )
  return {
    trackId,
    started: hidden ? null : bandTrackCount(counts.started),
    continued: hidden ? null : bandTrackSubsetCount(counts.continued, counts.started),
  }
}

/**
 * O aplicativo da trilha em que um curso entra: o curso para pais está no cadastro do Kids, mas a
 * trilha dele é a dos adultos (o Família).
 */
export function bandTrackCourseAudience(course: {
  audience: 'kids' | 'adult'
  learner?: 'child' | 'parents'
}): BandTrackAudience {
  return course.learner === 'parents' ? 'adult' : course.audience
}

// ── O que quem aprende vê (T6b) ─────────────────────────────────────────────────────────────────

/** Um item como quem aprende o vê: só os que ela pode abrir (no ar, do app dela). */
export interface LearnerTrackItemView {
  readonly kind: BandTrackItemKind
  readonly pedagogicalClassifications?: readonly LearnerPedagogicalClassification[]
  readonly id: string
  /** O endereço do curso (`null` na atividade, que abre pelo id). */
  readonly slug: string | null
  readonly title: string
  /** A frase do item (o subtítulo do curso); `null` sem frase. */
  readonly subtitle: string | null
  readonly coverImageUrl: string | null
  readonly trailBadge?: string | null
  /**
   * Quem apresenta o curso ("com Helena", Mesa da família, lote 4). Só no adulto e só quando o
   * curso tem: ausente no Kids, na atividade e no members anterior.
   */
  readonly presenterName?: string | null
  readonly ageBand: AgeBand | null
  /** Concluído (um curso, um progresso: vale em todas as trilhas em que aparece). */
  readonly done: boolean
  /** As aulas no ar do curso e quantas a pessoa concluiu (`null` na atividade). */
  readonly lessons: { readonly done: number; readonly total: number } | null
  /** De onde a atividade abre: a biblioteca e a revisão no ar (`null` no curso). */
  readonly activity: { readonly libraryId: string; readonly revisionId: string } | null
  /**
   * A etapa biblioteca inteira (Marco B): as atividades dela em ordem, cada uma com o feito.
   * Ausente ou `null` nas outras etapas. A etapa está feita quando todas estão feitas.
   */
  readonly library?: LearnerTrackLibraryView | null
}

/**
 * Uma unidade da trilha como a criança vê (Marco B, B5): o título, os itens dela (`start` e
 * `count` em `items`, que vêm agrupados por unidade, na ordem) e o baú no fim. O `id` é o da
 * unidade ou, na "Unidade 1" implícita da trilha sem unidades, o da própria trilha.
 */
export interface LearnerTrackUnitView {
  readonly id: string
  readonly title: string
  readonly start: number
  readonly count: number
  readonly done: number
  readonly chest: LearnerTrackChestView
  /** O resumo e a animação da unidade (Marco B, B6), como no módulo do curso. */
  readonly summary?: string | null
  readonly animation?: ModuleAnimation | null
}

/** Uma atividade dentro da etapa biblioteca. */
export interface LearnerTrackLibraryActivityView {
  readonly id: string
  readonly title: string
  /** A revisão no ar (de onde a atividade abre). */
  readonly revisionId: string
  readonly done: boolean
}

export interface LearnerTrackLibraryView {
  readonly libraryId: string
  readonly activities: readonly LearnerTrackLibraryActivityView[]
  readonly done: number
  readonly total: number
}

export interface LearnerTrackView {
  readonly id: string
  readonly name: string
  readonly objective: string
  readonly areaSlug: string | null
  readonly ageBand: AgeBand | null
  readonly goals: readonly string[]
  readonly items: readonly LearnerTrackItemView[]
  readonly done: number
  readonly total: number
  /** As unidades com o baú no fim de cada uma (Marco B, B5, só no Kids). */
  readonly units?: readonly LearnerTrackUnitView[]
}

export interface LearnerChallengeItemView extends LearnerTrackItemView {
  /** A trilha da faixa seguinte de onde o desafio vem. */
  readonly trackId: string
  readonly trackName: string
  /** A área dessa trilha ("Desafio · Criação de Jogos"). */
  readonly trackAreaSlug: string | null
}

export interface LearnerTracksView {
  readonly band: LearnerAgeBandView
  /** As trilhas da faixa de quem aprende. */
  readonly official: readonly LearnerTrackView[]
  /** Os itens marcados como desafio nas trilhas seguintes às da faixa (a trilha desafio). */
  readonly challenges: {
    readonly band: AgeBand
    readonly items: readonly LearnerChallengeItemView[]
  } | null
  /** As trilhas livres e os cursos "para todas as idades". */
  readonly free: readonly LearnerTrackView[]
  readonly allAges: readonly LearnerTrackItemView[]
  /** As trilhas das faixas anteriores ("para relembrar"). As faixas à frente não aparecem. */
  readonly review: readonly LearnerTrackView[]
}

// ── Contratos das trilhas de quem aprende (as telas validam a resposta do members) ─────────────

const LearnerTrackItemViewSchema = z.strictObject({
  kind: z.enum(BAND_TRACK_ITEM_KINDS),
  pedagogicalClassifications: LearnerPedagogicalClassificationsSchema.optional(),
  id: z.string(),
  slug: z.string().nullable(),
  title: z.string(),
  subtitle: z.string().nullable(),
  coverImageUrl: z.string().nullable(),
  trailBadge: TrailBadgeSchema,
  presenterName: CoursePresenterNameSchema.nullable().optional(),
  ageBand: AgeBandSchema.nullable(),
  done: z.boolean(),
  lessons: z
    .strictObject({ done: z.number().int().min(0), total: z.number().int().min(0) })
    .nullable(),
  activity: z.strictObject({ libraryId: z.string(), revisionId: z.string() }).nullable(),
  library: z
    .strictObject({
      libraryId: z.string(),
      activities: z.array(
        z.strictObject({
          id: z.string(),
          title: z.string(),
          revisionId: z.string(),
          done: z.boolean(),
        }),
      ),
      done: z.number().int().min(0),
      total: z.number().int().min(0),
    })
    .nullable()
    .optional(),
})

export const LearnerTrackViewSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  objective: z.string(),
  areaSlug: z.string().nullable(),
  ageBand: AgeBandSchema.nullable(),
  goals: z.array(z.string()),
  items: z.array(LearnerTrackItemViewSchema),
  done: z.number().int().min(0),
  total: z.number().int().min(0),
  units: z
    .array(
      z.strictObject({
        id: z.string(),
        title: z.string(),
        start: z.number().int().min(0),
        count: z.number().int().min(0),
        done: z.number().int().min(0),
        chest: LearnerTrackChestViewSchema,
        summary: z.string().nullable().optional(),
        animation: ModuleAnimationSchema.nullable().optional(),
      }),
    )
    .optional(),
})

export const LearnerTracksViewSchema = z.strictObject({
  band: LearnerAgeBandViewSchema,
  official: z.array(LearnerTrackViewSchema),
  challenges: z
    .strictObject({
      band: AgeBandSchema,
      items: z.array(
        LearnerTrackItemViewSchema.extend({
          trackId: z.string(),
          trackName: z.string(),
          trackAreaSlug: z.string().nullable(),
        }),
      ),
    })
    .nullable(),
  free: z.array(LearnerTrackViewSchema),
  allAges: z.array(LearnerTrackItemViewSchema),
  review: z.array(LearnerTrackViewSchema),
})

/** O que a regra de visibilidade precisa de cada trilha publicada. */
export interface VisibleTrackInput {
  readonly id: string
  readonly ageBand: AgeBand | null
  readonly nextTrackId: string | null
}

export interface LearnerTrackSections {
  readonly official: readonly string[]
  readonly free: readonly string[]
  readonly review: readonly string[]
  /** As trilhas de onde saem os desafios (as seguintes das oficiais), na ordem das oficiais. */
  readonly challengeFrom: readonly string[]
}

/**
 * Quais trilhas publicadas aparecem, e onde, para quem está na faixa `band`.
 * - Oficial: a faixa da trilha é a da pessoa.
 * - Livre: a trilha não tem faixa (aparece para todos, também sem faixa).
 * - Para relembrar: faixas anteriores.
 * - Desafio: as trilhas apontadas como seguintes pelas oficiais (só os itens marcados, filtrados por
 *   quem chama). As faixas à frente nunca aparecem como trilha.
 * - Sem faixa (sem data e sem turma): só as livres.
 */
export function learnerTrackSections(
  band: AgeBand | null,
  tracks: readonly VisibleTrackInput[],
): LearnerTrackSections {
  const free = tracks.filter((track) => track.ageBand === null).map((track) => track.id)
  if (band === null) return { official: [], free, review: [], challengeFrom: [] }
  const official = tracks.filter((track) => track.ageBand === band)
  const review = tracks
    .filter((track) => track.ageBand !== null && compareAgeBands(track.ageBand, band) < 0)
    .sort((a, b) => compareAgeBands(b.ageBand as AgeBand, a.ageBand as AgeBand))
    .map((track) => track.id)
  const challengeFrom = [
    ...new Set(
      official.flatMap((track) => (track.nextTrackId === null ? [] : [track.nextTrackId])),
    ),
  ]
  return { official: official.map((track) => track.id), free, review, challengeFrom }
}
