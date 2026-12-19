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
export const intermediario = [
  'A batida que volta',
  'Luzes da festa',
  'A campainha',
  'Um som de dois jeitos',
  'Pausa combinada',
  'O recado viajou',
] as const
export const convites = { ball: 'Convite para jogar bola', cake: 'Convite para o lanche' } as const
export type Convite = keyof typeof convites
const niveis = { basico: titulos, intermediario }
export type Nivel = keyof typeof niveis

export function nivelDasIlhas(items: readonly { title: string }[]): Nivel | null {
  for (const nivel of ['basico', 'intermediario'] as const) {
    const titles = niveis[nivel]
    if (
      items.length === titles.length &&
      titles.every((title) => items.some((i) => i.title === title))
    )
      return nivel
  }
  return null
}

export function ordemDosJogos(items: readonly Item[]) {
  const nivel = nivelDasIlhas(items)
  if (!nivel || new Set(items.map((i) => i.activityId)).size !== items.length) return null
  const result: Item[] = []
  for (const title of niveis[nivel]) {
    const item = items.find((i) => i.title === title)
    if (item?.ageBand !== 'faisca' || item.learningArea !== 'computacao') return null
    const variants = title === intermediario[5] ? Object.values(convites) : ['Brincar nas ilhas']
    if (
      item.variants.length !== variants.length ||
      !variants.every((name) => item.variants.some((v) => v.title === name)) ||
      new Set(item.variants.map((v) => v.id)).size !== variants.length
    )
      return null
    result.push(item)
  }
  return result
}
