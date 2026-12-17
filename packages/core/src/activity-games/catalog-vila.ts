/** Material de autoria. Somente Admin, testes e gerador importam as soluções. */
import { VILA_INTERMEDIARIO, VILA_MISSOES, vilaSolution } from './vila'
import intermediateAnswers from './vila-intermediario-solucoes.json'
import answers from './vila-solucoes.json'

function catalogue(intermediate: boolean) {
  const games = intermediate ? VILA_INTERMEDIARIO : VILA_MISSOES
  return games.map((g, i) => {
    const privateGame = (intermediate ? intermediateAnswers : answers)[i]
    if (!privateGame || g.id !== i + 1 || g.rounds.length !== 3)
      throw new Error('Confira a ordem das missões.')
    return {
      title: g.title,
      number: g.id,
      key: privateGame.key,
      rounds: g.rounds.map((r, index) => ({
        prompt: r.ask,
        hints: [r.hint],
        config: {
          mechanic: 'vila' as const,
          ...(intermediate ? { tier: 'intermediario' as const } : {}),
          game: g.id,
          round: index + 1,
        },
        solution: vilaSolution.parse(privateGame.rounds[index]),
      })),
    }
  })
}
export const VILA_JOGOS = catalogue(false)
export const VILA_JOGOS_INTERMEDIARIO = catalogue(true)
