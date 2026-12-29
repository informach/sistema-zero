import { ScholarshipLibraryPageSchema } from '@sistemazero/core/scholarships'
import type { ScholarshipLibrary } from './scholarship-model'

/** Só oferece escolhas após conferir todas as páginas, sem catálogo parcial em caso de erro. */
export async function loadScholarshipLibraries(
  read: (path: string) => Promise<unknown>,
  signal: AbortSignal,
): Promise<readonly ScholarshipLibrary[]> {
  const items: ScholarshipLibrary[] = []
  const ids = new Set<string>()
  const slugs = new Set<string>()
  let afterId: string | null = null
  do {
    signal.throwIfAborted()
    const query = new URLSearchParams({ limit: '100' })
    if (afterId) query.set('afterId', afterId)
    const page = ScholarshipLibraryPageSchema.parse(
      await read(`/api/scholarships/libraries?${query}`),
    )
    signal.throwIfAborted()
    for (const item of page.items) {
      if (ids.has(item.id) || slugs.has(item.slug) || (afterId !== null && item.id <= afterId))
        throw new Error('Paginação de bibliotecas inconsistente.')
      ids.add(item.id)
      slugs.add(item.slug)
      items.push(item)
    }
    if (page.nextCursor !== null && page.nextCursor !== page.items.at(-1)?.id)
      throw new Error('Cursor de bibliotecas inconsistente.')
    afterId = page.nextCursor
  } while (afterId !== null)
  return items
}
