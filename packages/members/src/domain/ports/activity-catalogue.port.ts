import type {
  ActivityBandFilter,
  ActivityCatalogueLibraryPage,
  ActivityCatalogueQuery,
  GuardianActivityCataloguePage,
} from '@sistemazero/core/activity-attempts'
import type { CurrentActivityGuardian } from '../activity-attempts/activity-guardian-context'
import type { CurrentActivityLearner } from '../activity-attempts/activity-operation-context'

export type ActivityCatalogueAuthority = CurrentActivityLearner | CurrentActivityGuardian
/** Candidate pages are metadata, not a positive license. The caller qualifies each bounded page. */
export interface ActivityCatalogueReader {
  libraries(
    current: ActivityCatalogueAuthority,
    query: ActivityCatalogueQuery,
    relatedTo?: string,
  ): Promise<ActivityCatalogueLibraryPage>
  /**
   * As atividades de uma biblioteca; `band` filtra pela faixa da ficha (só o responsável pede). Ao
   * responsável vai também a idade sugerida da ficha (`suggestedAges`); à criança, nunca.
   */
  activities(
    current: ActivityCatalogueAuthority,
    libraryId: string,
    query: ActivityCatalogueQuery & { withAssessmentHint?: 'true' },
    band?: ActivityBandFilter | null,
  ): Promise<GuardianActivityCataloguePage & { hasAssessments?: boolean }>
  library(
    current: ActivityCatalogueAuthority,
    libraryId: string,
  ): Promise<ActivityCatalogueLibraryPage['items'][number] | null>
  currentRevision(
    current: ActivityCatalogueAuthority,
    libraryId: string,
    activityId: string,
  ): Promise<string | null>
}
