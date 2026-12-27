import { PRIMEIRO_JOGO_DO_ANO_NO_CONSTRUTOR as PRIMEIRO_JOGO_DO_ANO } from '@sistemazero/core/activity-games/construtor-biblioteca'
import identidades from './jogos-do-ano.json'

/**
 * Os 14 jogos do conteúdo do 4º e do 5º ano que cada biblioteca do Construtor ganhou depois dos 25 do
 * quadro. Cada um é uma atividade própria, com a tela dos jogos da trilha, e entra no mapa a partir da
 * parada 26. As identidades vêm do gerador (`gerar-jogos-do-ano.ts`, na pasta da biblioteca).
 */
export { PRIMEIRO_JOGO_DO_ANO }

type Item = { activityId: string }
const NUMEROS: Readonly<Record<string, ReadonlyMap<string, number>>> = Object.fromEntries(
  Object.entries(identidades).map(([nivel, ids]) => [
    nivel,
    new Map(ids.map((id, i) => [id, PRIMEIRO_JOGO_DO_ANO + i])),
  ]),
)

export const NIVEIS_COM_JOGOS_DO_ANO = Object.keys(NUMEROS)
export const quantosDoAno = (nivel: string) => NUMEROS[nivel]?.size ?? 0
export const ehJogoDoAno = (nivel: string, { activityId }: Item) =>
  NUMEROS[nivel]?.has(activityId) ?? false

/** Os jogos do ano desta biblioteca, na ordem do mapa (o primeiro é o 26); sem eles, nenhum. */
export function jogosDoAno<T extends Item>(nivel: string, items: readonly T[]): readonly T[] {
  const numeros = NUMEROS[nivel]
  if (!numeros) return []
  const numero = ({ activityId }: Item) => numeros.get(activityId) ?? 0
  return items.filter(numero).sort((a, b) => numero(a) - numero(b))
}

/**
 * As atividades do quadro, sem as do ano. `null` quando só uma parte delas chegou: a biblioteca está
 * pela metade, e o mapa não abre assim.
 */
export function semOsJogosDoAno<T extends Item>(
  nivel: string,
  items: readonly T[],
): readonly T[] | null {
  const doAno = new Set(jogosDoAno(nivel, items).map((item) => item.activityId))
  if (doAno.size && doAno.size !== quantosDoAno(nivel)) return null
  return items.filter((item) => !doAno.has(item.activityId))
}
