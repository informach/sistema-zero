import type {
  ActivityCatalogueLibraryPage,
  ActivityCataloguePage,
  ActivityCatalogueQuery,
} from '@sistemazero/core/activity-attempts'
import type { CurrentActivityGuardian } from '../activity-attempts/activity-guardian-context'
import type { CurrentActivityLearner } from '../activity-attempts/activity-operation-context'

export type ActivityCatalogueAuthority = CurrentActivityLearner | CurrentActivityGuardian
/** Candidate pages are metadata, not a positive license. The caller qualifies each bounded page. */
export interface ActivityCatalogueReader {
  libraries(
    current: ActivityCatalogueAuthority,
    query: ActivityCatalogueQuery,
  ): Promise<ActivityCatalogueLibraryPage>
  activities(
    current: ActivityCatalogueAuthority,
    libraryId: string,
    query: ActivityCatalogueQuery,
  ): Promise<ActivityCataloguePage>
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
