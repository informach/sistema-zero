import {
  FamilyProfileSourcesSchema,
  type FamilyProfileSourceView,
} from '@sistemazero/core/profile-admission'

/** Every page is private to this family; a partial or non-progressing inventory is not complete. */
export async function collectFamilyProfileSources(
  familyId: string,
  readPage: (cursor: string | null) => Promise<unknown>,
  signal: AbortSignal,
) {
  const sources = new Map<string, FamilyProfileSourceView>()
  const cursors = new Set<string>()
  let cursor: string | null = null
  do {
    signal.throwIfAborted()
    const page = FamilyProfileSourcesSchema.parse(await readPage(cursor))
    signal.throwIfAborted()
    if (page.familyId !== familyId) throw new Error('Resposta de outra família.')
    for (const item of page.sources) sources.set(`${item.source.kind}:${item.source.id}`, item)
    cursor = page.page.nextCursor
    if (cursor !== null) {
      if (cursors.has(cursor)) throw new Error('A consulta de fontes não avançou.')
      cursors.add(cursor)
    }
  } while (cursor !== null)
  return [...sources.values()]
}
