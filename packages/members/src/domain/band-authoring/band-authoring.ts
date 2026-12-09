import type { AgeBand } from '@sistemazero/core/age-bands'
import type {
  AgeBandSettingsOverride,
  AgeBandSettingsPatch,
  CourseBandMarkings,
  LearningAreaAudience,
  LearningAreaSlug,
  LearningAreaView,
} from '@sistemazero/core/band-authoring'
import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { PedagogicalClassifications } from '@sistemazero/core/learning-difficulty'
import type { SocioemotionalSkill } from '@sistemazero/core/socioemotional'
import { DomainError } from '../shared/errors'

/** Trilhas por faixa (T5): a autoria das faixas, das áreas e das marcações dos cursos. */
export type BandAuthoringErrorCode =
  | 'BAND_AUTHORING_INVALID'
  | 'BAND_AUTHORING_NOT_FOUND'
  | 'BAND_AUTHORING_CONFLICT'

export const BAND_AUTHORING_ERROR_STATUS: Readonly<Record<BandAuthoringErrorCode, number>> = {
  BAND_AUTHORING_INVALID: 400,
  BAND_AUTHORING_NOT_FOUND: 404,
  BAND_AUTHORING_CONFLICT: 409,
}

export class BandAuthoringError extends DomainError {
  constructor(
    readonly code: BandAuthoringErrorCode,
    message: string,
  ) {
    super(message)
  }
}

export const bandAuthoringInvalid = (message: string) =>
  new BandAuthoringError('BAND_AUTHORING_INVALID', message)
export const bandAuthoringNotFound = (message: string) =>
  new BandAuthoringError('BAND_AUTHORING_NOT_FOUND', message)

/** O curso como a autoria das faixas precisa dele. */
export interface BandCourseBrief {
  readonly id: string
  readonly title: string
  readonly ageBand: AgeBand | null
  readonly learner: CourseLearner
  readonly audience: 'kids' | 'adult'
  readonly modality: 'recorded' | 'live'
  readonly primaryArea: LearningAreaSlug | null
}

export interface StoredCourseBandMarkings {
  readonly course: BandCourseBrief
  readonly pedagogicalClassifications?: PedagogicalClassifications
  readonly allAges: boolean
  readonly primaryArea: LearningAreaSlug | null
  readonly supportCourseId: string | null
  readonly courseCodes: readonly string[]
  readonly socioSkills: readonly SocioemotionalSkill[]
  /** As habilidades das aulas, com a posição da aula no curso (1 em diante, na ordem do curso). */
  readonly lessonRefs: readonly { code: string; text: string; lessonPosition: number }[]
}

export interface LearningAreaRecord {
  readonly slug: LearningAreaSlug
  readonly name: string
  readonly fromBand: AgeBand
  readonly toBand: AgeBand
  readonly audience: LearningAreaAudience
  readonly sortOrder: number
  readonly archived: boolean
}

export interface BandAuthoringRepository {
  listAreas(): Promise<LearningAreaView[]>
  findArea(slug: string): Promise<LearningAreaView | null>
  /** `false` quando o slug já existe. */
  createArea(area: LearningAreaRecord, actorId: string): Promise<boolean>
  updateArea(area: LearningAreaRecord, actorId: string): Promise<void>
  bandOverrides(): Promise<Map<AgeBand, AgeBandSettingsOverride>>
  /**
   * Muda só os campos enviados, numa gravação só (duas pessoas mudando campos diferentes não se
   * desfazem). `null` = volta ao padrão. `'missing-course'` quando o guia sumiu antes de gravar.
   */
  patchBandOverride(
    band: AgeBand,
    patch: AgeBandSettingsPatch,
    actorId: string,
  ): Promise<'ok' | 'missing-course'>
  courseBrief(courseId: string): Promise<BandCourseBrief | null>
  /** Os cursos que usam este como curso de apoio. */
  coursesSupportedBy(courseId: string): Promise<BandCourseBrief[]>
  /**
   * Quantos cursos com esta área principal ficariam fora dela (com a área arquivada, todos; senão,
   * os de faixa fora de `fromBand`..`toBand`).
   */
  coursesOutsideArea(
    slug: string,
    span: { fromBand: AgeBand; toBand: AgeBand; archived: boolean },
  ): Promise<number>
  /** As faixas das trilhas do Kids (com faixa, fora do arquivo) em que o curso está (T6). */
  kidsTrackBandsOfCourse(courseId: string): Promise<AgeBand[]>
  /** O mesmo para as trilhas (T6) que usam a área (as arquivadas não contam). */
  tracksOutsideArea(
    slug: string,
    span: { fromBand: AgeBand; toBand: AgeBand; archived: boolean },
  ): Promise<number>
  courseMarkings(courseId: string): Promise<StoredCourseBandMarkings | null>
  /**
   * Troca as marcações inteiras do curso numa transação. `'missing-reference'` quando o curso de
   * apoio ou a área sumiram entre a conferência e a gravação.
   */
  saveCourseMarkings(
    courseId: string,
    markings: CourseBandMarkings,
  ): Promise<'ok' | 'missing-reference'>
}
