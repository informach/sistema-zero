import advancedData from './construtor-avancado-cenas.json'
import data from './construtor-cenas.json'
import intermediateData from './construtor-intermediario-cenas.json'
import type { ConstructorConfig } from './construtor-regras'

export { default as advancedDemos } from './construtor-avancado-demonstracoes.json'
export { default as constructorDemos } from './construtor-demonstracoes.json'
export { default as intermediateDemos } from './construtor-intermediario-demonstracoes.json'
export * from './construtor-regras'
export { constructorTitle } from './titulos-financas'

export const advancedGames = advancedData
export const constructorGames = data
export const intermediateGames = intermediateData
export type FinanceTier = 'basico' | 'intermediario' | 'avancado'
export function constructorScene(c: ConstructorConfig) {
  const scene = (c.tier === 'avancado' ? advancedData : c.tier ? intermediateData : data)[
    c.game - 1
  ]?.rounds[c.round - 1]
  if (!scene) throw Error('Rodada desconhecida.')
  return scene
}
