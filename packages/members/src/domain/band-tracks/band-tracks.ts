import type { AgeBand } from '@sistemazero/core/age-bands'
import type { BandCoverageFact } from '@sistemazero/core/band-authoring'
import type {
  BandTrackAudience,
  BandTrackChest,
  BandTrackItemInput,
  BandTrackItemKind,
  BandTrackLooseActivity,
  BandTrackMatrixView,
  BandTrackStartCounts,
  BandTrackStatus,
  BandTrackSummary,
  BandTrackUnitInput,
  BandTrackView,
} from '@sistemazero/core/band-tracks'
import type { CourseDestination, CourseOrigin } from '@sistemazero/core/course/distribution'
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import type { PedagogicalClassifications } from '@sistemazero/core/learning-difficulty'
import { DomainError } from '../shared/errors'

/** Trilhas por faixa (T6): a autoria das trilhas por área e faixa. */
export type BandTrackErrorCode =
  | 'BAND_TRACK_INVALID'
  | 'BAND_TRACK_NOT_FOUND'
  | 'BAND_TRACK_CONFLICT'

export const BAND_TRACK_ERROR_STATUS: Readonly<Record<BandTrackErrorCode, number>> = {
  BAND_TRACK_INVALID: 400,
  BAND_TRACK_NOT_FOUND: 404,
  BAND_TRACK_CONFLICT: 409,
}

export class BandTrackError extends DomainError {
  constructor(
    readonly code: BandTrackErrorCode,
    message: string,
  ) {
    super(message)
  }
}

export const bandTrackInvalid = (message: string) =>
  new BandTrackError('BAND_TRACK_INVALID', message)

/** O que a autoria precisa saber de um item para aceitá-lo numa trilha. */
export type BandTrackItemRef =
  | {
      readonly kind: 'course'
      readonly id: string
      readonly audience: 'kids' | 'adult'
      readonly learner: 'child' | 'parents'
      readonly modality: 'recorded' | 'live'
      readonly origin: CourseOrigin
      readonly ageBand: AgeBand | null
      readonly allAges: boolean
    }
  | {
      readonly kind: 'activity'
      readonly id: string
      /** A faixa da revisão no ar; `null` sem revisão no ar ou sem faixa na ficha. */
      readonly ageBand: AgeBand | null
    }
  | {
      /** A biblioteca inteira como etapa (Marco B). */
      readonly kind: 'library'
      readonly id: string
      readonly published: boolean
      /** As faixas das atividades no ar da biblioteca (`null` = atividade no ar sem faixa). */
      readonly liveBands: readonly (AgeBand | null)[]
    }

export interface BandTrackBrief {
  readonly id: string
  readonly audience: BandTrackAudience
  readonly areaSlug: string | null
  readonly ageBand: AgeBand | null
  readonly status: BandTrackStatus
  readonly archived: boolean
}

/** A trilha inteira que o repositório grava (os itens na ordem). */
export interface BandTrackRecord {
  readonly name: string
  readonly objective: string
  readonly areaSlug: string | null
  readonly ageBand: AgeBand | null
  readonly nextTrackId: string | null
  readonly goals: readonly string[]
  readonly items: readonly BandTrackItemInput[]
  readonly status: BandTrackStatus
  readonly featured: boolean
  readonly archived: boolean
  /**
   * As unidades em ordem (Marco B, B5), gravadas junto com os itens; ausente = nenhuma (a "Unidade
   * 1" implícita). Os itens apontam para elas por `unit`.
   */
  readonly units?: readonly BandTrackUnitInput[]
}

export interface BandTrackRepository {
  summaries(): Promise<BandTrackSummary[]>
  itemsWithoutTrack(limit: number): Promise<BandTrackMatrixView['itemsWithoutTrack']>
  /** As atividades no ar e as bibliotecas publicadas que não estão em trilha nenhuma (Marco B). */
  activitiesWithoutTrack(limit: number): Promise<BandTrackLooseActivity[]>
  get(id: string): Promise<BandTrackView | null>
  brief(id: string): Promise<BandTrackBrief | null>
  /** As trilhas que apontam para esta como trilha seguinte. */
  pointingTo(id: string): Promise<BandTrackBrief[]>
  /**
   * Os itens das trilhas publicadas da faixa com as habilidades que trabalham (curso: as do curso e
   * as das aulas no ar; atividade: as da revisão no ar) e as competências socioemocionais.
   */
  coverageFacts(band: AgeBand): Promise<BandCoverageFact[]>
  /**
   * Quem começou cada curso pedido (abriu ou concluiu alguma aula) e quem começou dois ou mais,
   * por aluno (conta adulta ou criança), sem o piso de privacidade (o serviço aplica).
   */
  startCounts(courseIds: readonly string[]): Promise<BandTrackStartCounts>
  /** Só os que existem, na ordem pedida. */
  itemRefs(items: readonly { kind: BandTrackItemKind; id: string }[]): Promise<BandTrackItemRef[]>
  create(
    audience: BandTrackAudience,
    record: BandTrackRecord,
    actorId: string,
    now: Date,
  ): Promise<BandTrackView>
  /** Aplica se `version` ainda for a atual; `null` quando outra pessoa mudou antes. */
  update(
    id: string,
    version: number,
    record: BandTrackRecord,
    now: Date,
  ): Promise<BandTrackView | null>
}

// ── O que quem aprende vê (T6b) ─────────────────────────────────────────────────────────────────

/** Um item que o público pode abrir (curso no ar e do app; atividade no ar, só no Kids). */
export interface OpenableTrackItem {
  readonly kind: BandTrackItemKind
  readonly pedagogicalClassifications?: PedagogicalClassifications
  readonly id: string
  /**
   * A distribuição do curso, para a regra de quem a sessão serve (`courseServesSession`: o app,
   * a cópia da Jornada, o destino Escola). `null` na atividade.
   */
  readonly distribution: {
    readonly origin: CourseOrigin
    readonly destination: CourseDestination | null
    readonly audience: 'kids' | 'adult'
    readonly learner: 'child' | 'parents'
  } | null
  readonly slug: string | null
  readonly title: string
  readonly subtitle: string | null
  readonly coverImageUrl: string | null
  readonly trailBadge?: string | null
  /** Quem apresenta o curso (Mesa da família, lote 4); só o adulto o vê. Opcional nos fakes. */
  readonly presenterName?: string | null
  readonly ageBand: AgeBand | null
  readonly challenge: boolean
  /** De onde a atividade abre (a biblioteca e a revisão no ar); `null` no curso. */
  readonly activity: { readonly libraryId: string; readonly revisionId: string } | null
  /**
   * A etapa biblioteca inteira (Marco B): as atividades no ar dela, na ordem da biblioteca (na
   * trilha com faixa, só as da faixa da trilha). Ausente ou `null` nas outras etapas.
   */
  /** A unidade do item (Marco B, B5); `null` ou ausente = a primeira. */
  readonly unitId?: string | null
  readonly library?: {
    readonly libraryId: string
    readonly activities: readonly {
      readonly id: string
      readonly title: string
      readonly revisionId: string
    }[]
  } | null
}

/** Uma unidade da trilha publicada (Marco B, B5). */
export interface PublishedTrackUnit {
  readonly id: string
  readonly title: string
  readonly position: number
  /** O prêmio próprio do baú; `null` = o padrão. */
  readonly chest: BandTrackChest | null
  /** O resumo e a animação da unidade (Marco B, B6). */
  readonly summary?: string | null
  readonly animation?: ModuleAnimation | null
}

export interface PublishedBandTrack {
  /** As unidades em ordem (Marco B, B5); vazia ou ausente = a "Unidade 1" implícita. */
  readonly units?: readonly PublishedTrackUnit[]
  readonly id: string
  readonly name: string
  readonly objective: string
  readonly areaSlug: string | null
  readonly ageBand: AgeBand | null
  readonly nextTrackId: string | null
  readonly goals: readonly string[]
  readonly items: readonly OpenableTrackItem[]
}

export interface LearnerTrackReader {
  /** Candidatos privados do arquivo. O serviço ainda precisa conferir cada matrícula. */
  archivedJourney?(audience: BandTrackAudience, trackId?: string): Promise<PublishedBandTrack[]>
  /** As trilhas publicadas e fora do arquivo do público, na ordem da autoria. */
  published(
    audience: BandTrackAudience,
    selection?: { band: AgeBand | null; trackId?: string },
  ): Promise<PublishedBandTrack[]>
  /** As trilhas pedidas (de qualquer público), só com os itens que `viewer` pode abrir. */
  byIds(
    ids: readonly string[],
    viewer: BandTrackAudience,
    challengeBand?: AgeBand,
  ): Promise<PublishedBandTrack[]>
  /** Os cursos "para todas as idades" que o público pode abrir. */
  allAgesCourses(audience: BandTrackAudience): Promise<OpenableTrackItem[]>
  /**
   * Dos cursos pedidos, os que a pessoa concluiu no público dela: o evento de curso concluído (o
   * perfil antigo pode ter o mesmo UUID da conta); no curso para pais, que não gera XP, todas as
   * aulas no ar concluídas.
   */
  completedCourses(
    userId: string,
    audience: BandTrackAudience,
    courseIds: readonly string[],
  ): Promise<Set<string>>
  /**
   * Marco B (B5): de cada curso pedido, quantas unidades têm baú (módulo no ar com aula no ar) e
   * quantos desses baús a pessoa já abriu (o `unit_complete` no ledger do público dela).
   */
  courseUnitChests?(
    userId: string,
    audience: BandTrackAudience,
    courseIds: readonly string[],
  ): Promise<Map<string, { units: number; opened: number }>>
  /**
   * Marco B (B5): dos baús pedidos (as unidades; na "Unidade 1" implícita, a trilha), os que a
   * pessoa já abriu (o `track_chest` no ledger do público dela).
   */
  openedTrackChests?(
    userId: string,
    audience: BandTrackAudience,
    trackIds: readonly string[],
  ): Promise<Set<string>>
  /** Das atividades pedidas, as que a criança concluiu (uma tentativa concluída). */
  completedActivities(profileId: string, activityIds: readonly string[]): Promise<Set<string>>
  /** As aulas no ar de cada curso pedido e quantas a pessoa concluiu no público dela. */
  courseLessons(
    userId: string,
    audience: BandTrackAudience,
    courseIds: readonly string[],
  ): Promise<Map<string, { done: number; total: number }>>
}
