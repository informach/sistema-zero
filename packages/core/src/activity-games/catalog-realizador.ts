/** Autoria e importação. O player recebe somente as cenas. */
import {
  arquitetoIssue,
  realizadorAdvancedGames,
  realizadorGames,
  realizadorIntermediateGames,
  realizadorSolution,
} from './arquiteto-financas'
import advKeys from './realizador-avancado-gabarito.json'
import keys from './realizador-gabarito.json'
import midKeys from './realizador-intermediario-gabarito.json'

function catalogue(tier?: 'intermediario' | 'avancado') {
  const advanced = tier === 'avancado'
  return (
    advanced ? realizadorAdvancedGames : tier ? realizadorIntermediateGames : realizadorGames
  ).map((game, i) => {
    const source = (advanced ? advKeys : tier ? midKeys : keys)[i]
    if (source?.rounds.length !== 3 || game.rounds.length !== 3)
      throw Error('Atividade incompleta.')
    return {
      key: source.key,
      source: source.source,
      number: i + 1,
      title: game.title,
      rounds: game.rounds.map((s, j) => {
        const config = {
          mechanic: 'fin_realizador' as const,
          ...(tier ? { tier } : {}),
          game: i + 1,
          round: j + 1,
        }
        const solution = realizadorSolution.parse(source.rounds[j])
        const issue = arquitetoIssue(config, solution)
        if (issue) throw Error(source.key + ' ' + (j + 1) + ' ' + issue)
        return { config, solution, prompt: s.q, hints: [s.h] }
      }),
    }
  })
}
export const realizadorCatalogue = catalogue()
export const realizadorIntermediateCatalogue = catalogue('intermediario')
export const realizadorAdvancedCatalogue = catalogue('avancado')
