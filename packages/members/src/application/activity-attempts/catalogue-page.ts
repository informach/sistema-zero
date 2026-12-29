import {
  ActivityCatalogueQuerySchema,
  ActivityLibraryItemsQuerySchema,
} from '@sistemazero/core/activity-attempts'
import { ValidationError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

const learnerLibraryQuerySchema = ActivityCatalogueQuerySchema.extend({
  relatedTo: IdentityUuidSchema.optional(),
})
export function learnerLibraryQuery(input: unknown) {
  const parsed = learnerLibraryQuerySchema.safeParse(input)
  if (!parsed.success) throw new ValidationError('Página inválida. Abra a lista novamente.')
  return parsed.data
}

export function activityCatalogueQuery(input: unknown) {
  const parsed = ActivityCatalogueQuerySchema.safeParse(input)
  if (!parsed.success) throw new ValidationError('Página inválida. Abra a lista novamente.')
  return parsed.data
}
// Só o HTML inicial avulso precisa saber se deve mostrar o atalho de simulados.
const mapItemsQuery = ActivityLibraryItemsQuerySchema.extend({
  withAssessmentHint: z.literal('true').optional(),
})
/** As atividades de uma biblioteca: o mapa precisa do acervo inteiro, então a página é maior. */
export function activityLibraryItemsQuery(input: unknown) {
  const parsed = mapItemsQuery.safeParse(input)
  if (
    !parsed.success ||
    (parsed.data.after && parsed.data.withProgress) ||
    (parsed.data.withAssessmentHint && !parsed.data.withProgress)
  )
    throw new ValidationError('Página inválida. Abra a lista novamente.')
  return parsed.data
}
/** Bounded concurrency within one page. A denied/empty page still retains its scan cursor. */
export async function qualifyCataloguePage<T, R>(
  items: readonly T[],
  qualify: (item: T) => Promise<R>,
) {
  const result: R[] = []
  for (let offset = 0; offset < items.length; offset += 4)
    result.push(...(await Promise.all(items.slice(offset, offset + 4).map(qualify))))
  return result
}
