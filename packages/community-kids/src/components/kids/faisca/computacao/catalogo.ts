import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'

export const titulos = [
  'Acenda o farol',
  'Prepare a mesa',
  'Onde guardar?',
  'Está ligado?',
  'Posso mostrar?',
  'A festa do farol',
] as const
export type Item = ActivityCataloguePage['items'][number]
export function ordemDosJogos(items: readonly Item[]) {
  if (
    items.length !== titulos.length ||
    new Set(items.map((item) => item.activityId)).size !== titulos.length
  )
    return null
  const result: Item[] = []
  for (const title of titulos) {
    const item = items.find((i) => i.title === title)
    if (
      item?.ageBand !== 'faisca' ||
      item.learningArea !== 'computacao' ||
      item.variants.length !== 1 ||
      item.variants[0]?.title !== 'Brincar nas ilhas'
    )
      return null
    result.push(item)
  }
  return result
}
