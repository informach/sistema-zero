import type { AgeBand } from '@sistemazero/core/age-bands'
import type {
  BandTrackAudience,
  BandTrackItemInput,
  BandTrackItemKind,
  BandTrackMatrixView,
  BandTrackStatus,
  BandTrackSummary,
  BandTrackView,
} from '@sistemazero/core/band-tracks'
import type { CourseOrigin } from '@sistemazero/core/course/distribution'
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

export interface BandTrackBrief {
  readonly id: string
  readonly audience: BandTrackAudience
  readonly areaSlug: string | null
  readonly ageBand: AgeBand | null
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
}

export interface BandTrackRepository {
  summaries(): Promise<BandTrackSummary[]>
  itemsWithoutTrack(limit: number): Promise<BandTrackMatrixView['itemsWithoutTrack']>
  get(id: string): Promise<BandTrackView | null>
  brief(id: string): Promise<BandTrackBrief | null>
  /** As trilhas que apontam para esta como trilha seguinte. */
  pointingTo(id: string): Promise<BandTrackBrief[]>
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
