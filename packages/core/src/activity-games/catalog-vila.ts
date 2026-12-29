/** Material de autoria. Somente Admin, testes e gerador importam as soluções. */

import {
  VILA_AVANCADO,
  VILA_INTERMEDIARIO,
  VILA_MISSOES,
  type VilaTier,
  vilaSolution,
} from './vila'
import advancedAnswers from './vila-avancado-solucoes.json'
import intermediateAnswers from './vila-intermediario-solucoes.json'
import answers from './vila-solucoes.json'

function catalogue(tier: VilaTier) {
  const games =
    tier === 'avancado'
      ? VILA_AVANCADO
      : tier === 'intermediario'
        ? VILA_INTERMEDIARIO
        : VILA_MISSOES
  return games.map((g, i) => {
    const privateGame = (
      tier === 'avancado'
        ? advancedAnswers
        : tier === 'intermediario'
          ? intermediateAnswers
          : answers
    )[i]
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
          ...(tier === 'basico' ? {} : { tier }),
          game: g.id,
          round: index + 1,
        },
        solution: vilaSolution.parse(privateGame.rounds[index]),
      })),
    }
  })
}
export const VILA_JOGOS = catalogue('basico')
export const VILA_JOGOS_INTERMEDIARIO = catalogue('intermediario')
export const VILA_JOGOS_AVANCADO = catalogue('avancado')
