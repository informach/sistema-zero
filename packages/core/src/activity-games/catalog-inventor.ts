/** Só autoria e importação. Não exportar pelo módulo público dos jogos. */
import { inventorGames, inventorIssue, inventorSolution } from './inventor-financas'
import keys from './inventor-gabarito.json'
export const inventorCatalogue = inventorGames.map((game, i) => {
  const source = keys[i]
  if (source?.rounds.length !== 3 || game.rounds.length !== 3) throw Error('Atividade incompleta.')
  return {
    key: source.key,
    source: source.source,
    number: i + 1,
    title: game.title,
    rounds: game.rounds.map((s, j) => {
      const config = { mechanic: 'fin_inventor' as const, game: i + 1, round: j + 1 }
      const solution = inventorSolution.parse(source.rounds[j])
      const issue = inventorIssue(config, solution)
      if (issue) throw Error(source.key + ' ' + (j + 1) + ' ' + issue)
      return { config, solution, prompt: s.q, hints: [s.h] }
    }),
  }
})
