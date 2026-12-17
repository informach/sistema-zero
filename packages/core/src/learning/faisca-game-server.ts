import { evaluateActivityInteraction } from '../activity-interactions/evaluate'
import type { FaiscaRodadaEvaluator } from './faisca-game-activity'
import { evaluateLearning, type InteractiveBlock, type LearningAnswers } from './index'

/**
 * SÓ NO SERVIDOR. O avaliador do motor das bibliotecas conhece as respostas das rodadas, então
 * fica fora de `@sistemazero/core/learning` (que vai para o navegador). Quem confere a tentativa
 * de uma aula importa daqui (`@sistemazero/core/learning/servidor`).
 */
export const conferirRodadaDaFaisca: FaiscaRodadaEvaluator = (interaction, state) =>
  evaluateActivityInteraction(interaction, state)

/** O `evaluateLearning` com a conferência do jogo da Faísca ligada. */
export function evaluateLearningNoServidor(block: InteractiveBlock, answers: LearningAnswers) {
  return evaluateLearning(block, answers, conferirRodadaDaFaisca)
}
