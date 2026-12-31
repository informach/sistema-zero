import { FamilyProfileAllocationPageSchema } from '@sistemazero/core/profile-admission'
import { apiGet } from '@/lib/api'

type Allocation = ReturnType<typeof FamilyProfileAllocationPageSchema.parse>['allocations'][number]
export async function readAllocations(familyId: string, profileId: string, signal: AbortSignal) {
  const rows = new Map<string, Allocation>(),
    cursors = new Set<string>()
  let cursor: string | null = null
  do {
    const query = new URLSearchParams({ profileId, ...(cursor ? { cursor } : {}) })
    const page = FamilyProfileAllocationPageSchema.parse(
      await apiGet<unknown>(`/api/familia/familias/${familyId}/vagas?${query}`, undefined, {
        signal,
      }),
    )
    signal.throwIfAborted()
    if (page.familyId !== familyId || page.profileId !== profileId)
      throw new Error('Resposta inconsistente.')
    for (const row of page.allocations) {
      if (rows.has(row.id)) throw new Error('Vaga repetida na consulta.')
      rows.set(row.id, row)
    }
    cursor = page.page.nextCursor
    if (cursor && cursors.has(cursor)) throw new Error('A consulta não avançou.')
    if (cursor) cursors.add(cursor)
  } while (cursor)
  return [...rows.values()]
}
