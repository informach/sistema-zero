import { type FamilyPageRequest, FamilyPageRequestSchema } from '@sistemazero/core/family-identity'
import {
  type ParentLearnerDirectoryEntry,
  ParentLearnerDirectoryPageSchema,
  parentDirectoryProfileId,
} from '@sistemazero/core/family-identity/parent-directory'

export class ParentDirectoryReadError extends Error {
  constructor() {
    super('Não conseguimos conferir o diretório das crianças agora.')
  }
}

/** All pages or failure. No global cache, financial count, implicit truncation or partial success. */
export async function collectParentLearnerDirectory(
  load: (page: FamilyPageRequest, signal?: AbortSignal) => Promise<unknown>,
  options: { signal?: AbortSignal; limit?: number } = {},
): Promise<readonly ParentLearnerDirectoryEntry[]> {
  const profiles: ParentLearnerDirectoryEntry[] = []
  let after: string | null = null
  for (;;) {
    options.signal?.throwIfAborted()
    const request = FamilyPageRequestSchema.parse({ limit: options.limit ?? 100, after })
    const parsed = ParentLearnerDirectoryPageSchema.safeParse(await load(request, options.signal))
    options.signal?.throwIfAborted()
    if (!parsed.success || parsed.data.profiles.length > request.limit)
      throw new ParentDirectoryReadError()
    const previous = after
    if (
      previous &&
      parsed.data.profiles.some((entry) => parentDirectoryProfileId(entry) <= previous)
    )
      throw new ParentDirectoryReadError()
    profiles.push(...parsed.data.profiles)
    if (parsed.data.nextCursor === null) return Object.freeze(profiles)
    after = parsed.data.nextCursor
  }
}
