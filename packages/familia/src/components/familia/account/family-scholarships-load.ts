import { FamilyProfileCreationDirectorySchema } from '@sistemazero/core/profile-admission/families'
import {
  FamilyScholarshipsResponseSchema,
  type FamilyScholarshipView,
} from '@sistemazero/core/scholarships'

/** Família gerenciável vem do Auth; associação financeira não autoriza ler a bolsa. */
export async function loadFamilyScholarships(
  read: (path: string, signal: AbortSignal) => Promise<unknown>,
  signal: AbortSignal,
): Promise<FamilyScholarshipView[]> {
  const items: FamilyScholarshipView[] = []
  const seen = new Set<string>()
  let cursor: string | null = null
  do {
    signal.throwIfAborted()
    const query = new URLSearchParams({ limit: '50' })
    if (cursor) query.set('cursor', cursor)
    const page = FamilyProfileCreationDirectorySchema.parse(
      await read(`/api/familia/familias/criacao?${query}`, signal),
    )
    signal.throwIfAborted()
    if (page.page.limit !== 50) throw new Error('Página de famílias fora do contrato.')
    for (const family of page.families) {
      if (seen.has(family.familyId) || (cursor !== null && family.familyId <= cursor))
        throw new Error('Paginação de famílias inconsistente.')
      seen.add(family.familyId)
    }
    // Limita concorrência, sem limitar quantas famílias podem aparecer.
    for (let offset = 0; offset < page.families.length; offset += 10) {
      signal.throwIfAborted()
      const results = await Promise.all(
        page.families.slice(offset, offset + 10).map(async (family) => {
          try {
            return FamilyScholarshipsResponseSchema.parse(
              await read(`/api/familia/familias/${family.familyId}/bolsas`, signal),
            ).items
          } catch (error) {
            signal.throwIfAborted()
            // A gestão pode ter sido revogada desde a leitura do diretório.
            if (error && typeof error === 'object' && 'status' in error && error.status === 403)
              return []
            throw error
          }
        }),
      )
      signal.throwIfAborted()
      items.push(...results.flat())
    }
    cursor = page.page.nextCursor
  } while (cursor !== null)
  return items
}
