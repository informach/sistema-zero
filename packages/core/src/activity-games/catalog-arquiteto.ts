/** Só autoria e importação. Não exportar pelo módulo público dos jogos. */

import {
  arquitetoGames,
  arquitetoIntermediateGames,
  arquitetoIssue,
  arquitetoSolution,
} from './arquiteto-financas'
import keys from './arquiteto-gabarito.json'
import midKeys from './arquiteto-intermediario-gabarito.json'

function catalogue(tier?: 'intermediario') {
  const games = tier ? arquitetoIntermediateGames : arquitetoGames
  const solutions = tier ? midKeys : keys
  return games.map((game, i) => {
    const source = solutions[i]
    if (source?.rounds.length !== 3 || game.rounds.length !== 3)
      throw Error('Atividade incompleta.')
    return {
      tier,
      key: source.key,
      source: source.source,
      number: i + 1,
      title: game.title,
      rounds: game.rounds.map((s, j) => {
        const config = {
          mechanic: 'fin_arquiteto' as const,

          ...(tier ? { tier } : {}),
          game: i + 1,
          round: j + 1,
        }
        const solution = arquitetoSolution.parse(source.rounds[j])
        const issue = arquitetoIssue(config, solution)
        if (issue) throw Error(source.key + ' ' + (j + 1) + ' ' + issue)
        return { config, solution, prompt: s.q, hints: [s.h] }
      }),
    }
  })
}
export const arquitetoCatalogue = catalogue()
export const arquitetoIntermediateCatalogue = catalogue('intermediario')
