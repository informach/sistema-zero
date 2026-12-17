import { evaluateActivityInteraction } from '../activity-interactions/evaluate'
import { ActivityInteractionDefinitionSchema } from '../activity-interactions/schemas'
import { type FaiscaRodadaEvaluator, isFaiscaGameActivity } from './faisca-game-activity'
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

/**
 * A régua completa, para publicar: além da forma (`isFaiscaGameActivity`), cada rodada passa no
 * schema do motor, com a configuração e a solução da sua mecânica.
 */
export function isFaiscaGameActivityCompleta(value: unknown): boolean {
  if (!isFaiscaGameActivity(value)) return false
  return value.momentos.every((momento) => {
    const parsed = ActivityInteractionDefinitionSchema.safeParse(momento.interaction)
    return parsed.success && parsed.data.kind === 'faisca_game'
  })
}
