import type { SchoolProvisionalWorkBatchReader } from '../../src/domain/ports/school-provisional-work.port'

/** Boundary double only; real gateway tests assert one HTTP call for a correlated batch. */
export function schoolProvisionalWorkFixture(
  hasWork: (profileId: string) => Promise<boolean>,
): SchoolProvisionalWorkBatchReader {
  return {
    hasWork,
    async hasWorkBatch(ids) {
      return new Map(await Promise.all(ids.map(async (id) => [id, await hasWork(id)] as const)))
    },
  }
}
