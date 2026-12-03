import { apiGet } from './api'
import type { HubReportView } from './hub-types'
import type { Paginated } from './types'

export type LegacyReportsPage =
  | { state: 'available'; page: Paginated<HubReportView> }
  | { state: 'protected_hold' }

/** Somente o hold tipado isola a aba; falha genérica continua sendo falha de leitura. */
export async function readLegacyReports(path: string): Promise<LegacyReportsPage> {
  try {
    return { state: 'available', page: await apiGet<Paginated<HubReportView>>(path) }
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      error.status === 503 &&
      'code' in error &&
      error.code === 'HUB_LEGACY_REPORT_HISTORY_HELD'
    )
      return { state: 'protected_hold' }
    throw error
  }
}
