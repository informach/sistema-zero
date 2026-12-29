import {
  ScholarshipLibraryPageSchema,
  type ScholarshipLibraryQuery,
  type ScholarshipScope,
} from '@sistemazero/core/scholarships'
import { and, asc, eq, gt } from 'drizzle-orm'
import { scholarshipErrors } from '../../../domain/scholarships/scholarship-program'
import { lockPublishableActivityLibraries, publishableLibrary } from './activity-library.repository'
import type { Database } from './db'
import { activityLibraries } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Trava a referência canônica; título/slug não substituem publicação nem correspondência do ID. */
export async function assertScholarshipLibrary(tx: Transaction, scope: ScholarshipScope) {
  if (scope.libraryId === null && scope.benefits.library === null) return
  if (scope.libraryId === null || scope.benefits.library === null)
    throw scholarshipErrors.scope('Selecione uma biblioteca publicada.')
  const published = await lockPublishableActivityLibraries(tx, [scope.libraryId])
  const [library] = await tx
    .select({ slug: activityLibraries.slug })
    .from(activityLibraries)
    .where(eq(activityLibraries.id, scope.libraryId))
    .limit(1)
  if (!published.has(scope.libraryId.toLowerCase()) || library?.slug !== scope.benefits.library)
    throw scholarshipErrors.scope(
      'A biblioteca e o identificador precisam corresponder a um acervo publicado com atividade vigente.',
    )
}

/** Paginação por identidade estável, sem limitar o catálogo a temas ou aos primeiros cem itens. */
export async function readScholarshipLibraries(db: Database, query: ScholarshipLibraryQuery) {
  const rows = await db
    .select({
      id: activityLibraries.id,
      slug: activityLibraries.slug,
      title: activityLibraries.title,
    })
    .from(activityLibraries)
    .where(
      and(publishableLibrary, query.afterId ? gt(activityLibraries.id, query.afterId) : undefined),
    )
    .orderBy(asc(activityLibraries.id))
    .limit(query.limit + 1)
  const items = rows.slice(0, query.limit)
  return ScholarshipLibraryPageSchema.parse({
    items,
    nextCursor: rows.length > query.limit ? (items.at(-1)?.id ?? null) : null,
  })
}
