import {
  applicationBudget,
  journal,
  journalWrite,
  PRO_APPLICATION_LIMITS,
} from './projectStorageCoordinator'
import { applicationBudgetKey, projectApplicationsKey } from './projectStorageKeys'
import type { ProApplicationRecord } from './projectStorageRevision'

/** Old V4 writers preserve these keys while charging their numeric values.
 * Project IDs cannot contain ':', so deleting an old project cannot release a
 * retained project's charge. Both authorities share the same atomic profile cap.
 */
export const retainedApplicationBudgetId = (id: string) => `sz:v5:${id}`
export interface RetainedApplicationBudget {
  previous: unknown
  next: Record<string, number>
}
export function retainedApplications(
  id: string,
  before: unknown,
  previous: unknown,
  additions: ProApplicationRecord[],
  reset = false,
): { records: ProApplicationRecord[]; budget: RetainedApplicationBudget } {
  if (reset) {
    const next = { ...applicationBudget(previous) }
    delete next[retainedApplicationBudgetId(id)]
    return { records: [], budget: { previous, next } }
  }
  const write = journalWrite(
    id,
    before,
    previous,
    additions,
    undefined,
    retainedApplicationBudgetId(id),
  )
  const records = write.puts?.find(([key]) => key === projectApplicationsKey(id))?.[1]
  const totals = write.puts?.find(([key]) => key === applicationBudgetKey())?.[1]
  return {
    records: journal(records ?? before),
    budget: { previous, next: applicationBudget(totals ?? previous) },
  }
}

/** Apply only this native decision's captured budget delta; sibling decisions share the cap. */
export function mergeRetainedApplicationBudget(
  change: RetainedApplicationBudget,
  current: unknown,
): Record<string, number> {
  const before = applicationBudget(change.previous),
    after = applicationBudget(change.next)
  const merged = { ...applicationBudget(current) }
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (before[key] === after[key]) continue
    if (after[key] === undefined) delete merged[key]
    else merged[key] = after[key]!
  }
  if (
    Object.values(merged).reduce((sum, bytes) => sum + bytes, 0) >
    PRO_APPLICATION_LIMITS.profileBytes
  )
    throw new DOMException('O histórico local deste perfil está cheio.', 'QuotaExceededError')
  return merged
}
