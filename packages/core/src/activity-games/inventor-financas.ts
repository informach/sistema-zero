import advanced from './inventor-avancado-cenas.json'
import data from './inventor-cenas.json'
import middle from './inventor-intermediario-cenas.json'
import type { InventorConfig } from './inventor-regras'

export { default as inventorDemos } from './inventor-demonstracoes.json'
export * from './inventor-regras'
export { inventorTitle } from './titulos-financas'

// Evita propagar a união de todos os cenários JSON pelos consumidores do jogo.
type InventorActivity = {
  title: string
  skill: string
  img: string
  words: string[]
  rounds: {
    kind: string
    q: string
    goal: string
    h: string
    init: number[]
    bounds: number[][]
    visual: Record<string, unknown> & {
      arr?: (string | number)[][]
      div?: number
      readings?: string[][]
    }
    speech: string[]
    example?: (string | number)[][]
    demoInit?: number[]
    lines?: string[]
    rows?: string[][]
    facts?: string[]
    ask?: string
    proof?: string[]
    evidence?: string
    cue?: string
    forecast?: string[]
  }[]
}
export const inventorAdvancedGames: InventorActivity[] = advanced
export const inventorIntermediateGames: InventorActivity[] = middle
export const inventorGames: InventorActivity[] = data
export function inventorCollection(tier: InventorConfig['tier']) {
  return tier === 'avancado'
    ? inventorAdvancedGames
    : tier
      ? inventorIntermediateGames
      : inventorGames
}
export function inventorScene(c: InventorConfig) {
  const scene = inventorCollection(c.tier)[c.game - 1]?.rounds[c.round - 1]
  if (!scene) throw Error('Rodada desconhecida.')
  return scene
}
