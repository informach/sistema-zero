/** Apenas autoria e importação. Os gabaritos ficam fora do player. */

import {
  arquitetoIssue,
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
  visionarioSolution,
} from './arquiteto-financas'
import advKeys from './visionario-avancado-gabarito.json'
import keys from './visionario-gabarito.json'
import midKeys from './visionario-intermediario-gabarito.json'

const catalogue = (tier?: 'intermediario' | 'avancado') =>
  (tier === 'avancado'
    ? visionarioAdvancedGames
    : tier
      ? visionarioIntermediateGames
      : visionarioGames
  ).map((game, i) => {
    const source = (tier === 'avancado' ? advKeys : tier ? midKeys : keys)[i]
    if (source?.rounds.length !== 3 || game.rounds.length !== 3)
      throw Error('Atividade incompleta.')
    return {
      key: source.key,
      source: source.source,
      number: i + 1,
      title: game.title,
      rounds: game.rounds.map((s, j) => {
        const config = {
          mechanic: 'fin_visionario' as const,
          ...(tier ? { tier } : {}),

          game: i + 1,
          round: j + 1,
        }
        const solution = visionarioSolution.parse(source.rounds[j])
        const issue = arquitetoIssue(config, solution)
        if (issue) throw Error(source.key + ' ' + (j + 1) + ' ' + issue)
        return { config, solution, prompt: s.q, hints: [s.h] }
      }),
    }
  })
export const visionarioCatalogue = catalogue()
export const visionarioAdvancedCatalogue = catalogue('avancado')
export const visionarioIntermediateCatalogue = catalogue('intermediario')
