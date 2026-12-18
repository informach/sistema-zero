/** Só autoria e importação. Não exportar pelo módulo público dos jogos. */

import topKeys from './inventor-avancado-gabarito.json'
import { inventorCollection, inventorIssue, inventorSolution } from './inventor-financas'
import keys from './inventor-gabarito.json'
import midKeys from './inventor-intermediario-gabarito.json'

function catalogue(tier?: 'intermediario' | 'avancado') {
  const games = inventorCollection(tier)
  return games.map((game, i) => {
    const source = (tier === 'avancado' ? topKeys : tier ? midKeys : keys)[i]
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
          mechanic: 'fin_inventor' as const,
          ...(tier ? { tier } : {}),
          game: i + 1,
          round: j + 1,
        }
        const solution = inventorSolution.parse(source.rounds[j])
        const issue = inventorIssue(config, solution)
        if (issue) throw Error(source.key + ' ' + (j + 1) + ' ' + issue)
        return { config, solution, prompt: s.q, hints: [s.h] }
      }),
    }
  })
}
export const inventorCatalogue = catalogue()
export const inventorAdvancedCatalogue = catalogue('avancado')
export const inventorIntermediateCatalogue = catalogue('intermediario')
