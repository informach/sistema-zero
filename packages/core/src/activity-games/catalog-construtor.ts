/** Autoria e importação apenas. O mapa público nunca importa as soluções. */

import advancedSolutions from './construtor-avancado-gabarito.json'
import {
  advancedGames,
  constructorGames,
  constructorIssue,
  constructorSolution,
  intermediateGames,
} from './construtor-financas'
import solutions from './construtor-gabarito.json'
import intermediateSolutions from './construtor-intermediario-gabarito.json'

function catalogue(
  games: typeof advancedGames | typeof constructorGames | typeof intermediateGames,
  answers: typeof solutions,
  tier?: 'intermediario' | 'avancado',
) {
  return games.map((game, i) => {
    const source = answers[i]
    if (source?.rounds.length !== 3 || game.rounds.length !== 3)
      throw Error('Atividade incompleta.')
    return {
      key: source.key,
      source: source.source,
      number: i + 1,
      title: game.title,
      rounds: game.rounds.map((s, j) => {
        const config = {
          mechanic: 'fin_construtor' as const,
          game: i + 1,
          round: j + 1,
          ...(tier ? { tier } : {}),
        }
        const solution = constructorSolution.parse(source.rounds[j])
        const issue = constructorIssue(config, solution)
        if (issue) throw Error(source.key + ' ' + (j + 1) + ' ' + issue)
        return { config, solution, prompt: s.q, hints: [s.h] }
      }),
    }
  })
}
export const advancedCatalogue = catalogue(advancedGames, advancedSolutions, 'avancado')
export const constructorCatalogue = catalogue(constructorGames, solutions)
export const intermediateCatalogue = catalogue(
  intermediateGames,
  intermediateSolutions,
  'intermediario',
)
