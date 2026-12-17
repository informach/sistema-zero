/** Material de autoria. Somente Admin, testes e gerador importam as soluções. */
import { VILA_MISSOES, vilaSolution } from './vila'
import answers from './vila-solucoes.json'
export const VILA_JOGOS = VILA_MISSOES.map((g, i) => {
  const privateGame = answers[i]
  if (!privateGame || g.id !== i + 1 || g.rounds.length !== 3)
    throw new Error('Confira a ordem das missões.')
  return {
    title: g.title,
    number: g.id,
    key: privateGame.key,
    rounds: g.rounds.map((r, index) => ({
      prompt: r.ask,
      hints: [r.hint],
      config: { mechanic: 'vila' as const, game: g.id, round: index + 1 },
      solution: vilaSolution.parse(privateGame.rounds[index]),
    })),
  }
})
