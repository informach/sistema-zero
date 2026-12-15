import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import { FAISCA_BASICO_STOPS, type FaiscaBasicoStop } from '@sistemazero/core/activity-games'
export type Item = Pick<
  ActivityCataloguePage['items'][number],
  'activityId' | 'revisionId' | 'title'
> & { done?: boolean }
export type FaiscaParada = FaiscaBasicoStop & { item: Item }

/**
 * As paradas da trilha, quando TODAS as atividades listadas são jogos do Básico (reconhecidos pelo
 * título, na ordem da trilha); senão `null` e a biblioteca usa a lista comum.
 */
export function faiscaTrilhaDaBiblioteca(items: readonly Item[]): FaiscaParada[] | null {
  if (!items.length) return null
  const porTitulo = new Map(FAISCA_BASICO_STOPS.map((stop) => [stop.title, stop]))
  const paradas: FaiscaParada[] = []
  for (const item of items) {
    const stop = porTitulo.get(item.title)
    if (!stop) return null
    porTitulo.delete(item.title)
    paradas.push({ ...stop, item })
  }
  return paradas.sort((a, b) => a.number - b.number)
}
