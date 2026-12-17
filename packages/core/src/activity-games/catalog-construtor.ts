/** Autoria e importação apenas. O mapa público nunca importa as soluções. */
import { constructorGames, constructorIssue, constructorSolution } from './construtor-financas'
import solutions from './construtor-gabarito.json'
export const constructorCatalogue = constructorGames.map((game, i) => {
  const source = solutions[i]
  if (source?.rounds.length !== 3 || game.rounds.length !== 3) throw Error('Atividade incompleta.')
  return {
    key: source.key,
    source: source.source,
    number: i + 1,
    title: game.title,
    rounds: game.rounds.map((s, j) => {
      const config = { mechanic: 'fin_construtor' as const, game: i + 1, round: j + 1 }
      const solution = constructorSolution.parse(source.rounds[j])
      const issue = constructorIssue(config, solution)
      if (issue) throw Error(source.key + ' ' + (j + 1) + ' ' + issue)
      return { config, solution, prompt: s.q, hints: [s.h] }
    }),
  }
})
