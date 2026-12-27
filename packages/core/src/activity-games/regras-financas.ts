import type { EdicaoDeFinancas } from './edicoes-financas'
import indice from './regras-financas.generated.json'

type Regra = {
  kind: string
  init: number[]
  bounds: number[][]
  proof?: boolean
  testLimit?: number
  visual?: { total: number }
  forecast?: string[]
}
type Jogo = readonly [string, readonly number[]]
const edicoes: Record<EdicaoDeFinancas, readonly Jogo[]> = indice.edicoes as unknown as Record<
  EdicaoDeFinancas,
  Jogo[]
>
export function titulosDeFinancas(tier: EdicaoDeFinancas) {
  return edicoes[tier].map(([title]) => title)
}
export function quantidadeDeJogos(tier: EdicaoDeFinancas) {
  return edicoes[tier].length
}
export function regraDaRodada(tier: EdicaoDeFinancas, game: number, round: number): Regra {
  const id = edicoes[tier][game - 1]?.[1][round - 1]
  const regra = id === undefined ? undefined : indice.regras[id]
  if (!regra) throw Error('Rodada desconhecida.')
  return regra
}
