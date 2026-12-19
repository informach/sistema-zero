/** Autoria e importação. O player recebe somente as cenas. */
import { arquitetoIssue, realizadorGames, realizadorSolution } from './arquiteto-financas'
import keys from './realizador-gabarito.json'
export const realizadorCatalogue = realizadorGames.map((game, i) => {
  const source = keys[i]
  if (source?.rounds.length !== 3 || game.rounds.length !== 3) throw Error('Atividade incompleta.')
  return {
    key: source.key,
    source: source.source,
    number: i + 1,
    title: game.title,
    rounds: game.rounds.map((s, j) => {
      const config = {
        mechanic: 'fin_realizador' as const,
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
