import type { EditorialItemView } from '@sistemazero/core/editorial'

/**
 * O que espera pela professora na Publicação (melhoria do admin, Lote 16): o que ela faz (autora,
 * da pauta à produção) e o que ela revisa (na qualificação). Publicado não espera ninguém.
 */
export function myTeachingItems(
  items: readonly EditorialItemView[],
  userId: string,
): { item: EditorialItemView; why: string }[] {
  const result: { item: EditorialItemView; why: string }[] = []
  for (const item of items) {
    if (item.stage === 'publicado') continue
    if (item.author?.userId === userId && item.stage !== 'qualificacao')
      result.push({ item, why: 'Você faz.' })
    else if (item.reviewer?.userId === userId && item.stage === 'qualificacao')
      result.push({ item, why: 'Você revisa.' })
  }
  return result.sort((a, b) => (a.item.dueOn ?? '9999').localeCompare(b.item.dueOn ?? '9999'))
}
