import advanced from './vila-avancado.json'
import games from './vila-cenas.json'
import intermediate from './vila-intermediario.json'
import type { VilaConfig } from './vila-regras'

export * from './vila-regras'

/** Dados imutáveis da edição 3. Somente a cena pública viaja com o player. */
export const VILA_MISSOES = games
export const VILA_INTERMEDIARIO = intermediate
export const VILA_AVANCADO = advanced
export function vilaScene(c: VilaConfig) {
  const catalogue =
    c.tier === 'avancado' ? advanced : c.tier === 'intermediario' ? intermediate : games
  const scene = catalogue[c.game - 1]?.rounds[c.round - 1]
  if (!scene) throw new Error('Missão desconhecida.')
  return scene
}
