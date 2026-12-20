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
export const avancado = [
  'A ponte muda',
  'Saídas do jardim',
  'O sino da porta',
  'Sinal de saída',
  'Aviso à turma',
  'Meu nome fica comigo',
] as const
export const vila = [
  'O carteiro da praça',
  'O mapa sem enfeites',
  'Duas máquinas na oficina',
  'O que dá para tocar?',
  'A escola e a praça',
  'O número sem legenda',
] as const
export const estacao = [
  'O trem dos carimbos',
  'O passo da dança',
  'A caixa e a bola',
  'A mesa dos sons',
  'Um convite para todos',
  'O tablet da turma',
] as const
export const festas = { ride: 'Passeio de trem', dance: 'Dança do robô' } as const
export const parque = [
  'Pare no sino',
  'Dupla em ação',
  'A história do tucano',
  'Busca acompanhada',
  'Antes de compartilhar',
  'O show das luzes',
] as const
export const feira = [
  'A planta da feira',
  'A lista muda',
  'Por dentro da cabine',
  'Cabine em teste',
  'Quem publicou?',
  'Manual da feira',
] as const
const niveis = {
  'construtor-basico': feira,
  'explorador-avancado': parque,
  basico: titulos,
  intermediario,
  avancado,
  'explorador-basico': vila,
  'explorador-intermediario': estacao,
}
export type Nivel = keyof typeof niveis

export function mapaDeComputacao(items: readonly { title: string }[]): Nivel | null {
  for (const nivel of Object.keys(niveis) as Nivel[]) {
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
  const nivel = mapaDeComputacao(items)
  if (!nivel || new Set(items.map((i) => i.activityId)).size !== items.length) return null
  const explorador = nivel.startsWith('explorador-')
  const construtor = nivel === 'construtor-basico'
  const result: Item[] = []
  for (const title of niveis[nivel]) {
    const item = items.find((i) => i.title === title)
    if (
      item?.ageBand !== (construtor ? 'construtor' : explorador ? 'explorador' : 'faisca') ||
      item.learningArea !== 'computacao'
    )
      return null
    const variants = construtor
      ? ['Explorar a feira']
      : title === intermediario[5]
        ? Object.values(convites)
        : title === estacao[4]
          ? Object.values(festas)
          : nivel === 'explorador-avancado'
            ? ['Explorar o parque']
            : nivel === 'explorador-intermediario'
              ? ['Explorar a estação']
              : [explorador ? 'Explorar a vila' : 'Brincar nas ilhas']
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
