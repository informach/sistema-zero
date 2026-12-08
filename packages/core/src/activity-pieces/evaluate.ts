import type { ActivityPiecesConfig, ActivityPiecesSolution } from './schemas'
import {
  isActivityPiecesAnswered,
  parseActivityPiecesArrangement,
  parseActivityPiecesState,
} from './schemas'
import { verificar } from './verificar'

/** Prévia editorial; a conferência infantil continua na resposta do servidor. */
export function isActivityPiecesSolved(config: ActivityPiecesConfig, raw: unknown): boolean {
  return verificar(config.challenge, parseActivityPiecesArrangement(config.challenge, raw)).montado
}

/** A revisão fixada é fornecida pelo servidor, não pelo navegador. */
export function evaluateActivityPieces(
  config: ActivityPiecesConfig,
  solution: ActivityPiecesSolution,
  raw: unknown,
) {
  const state = parseActivityPiecesState(config, raw)
  if (!isActivityPiecesAnswered(config, state))
    return {
      result: 'not_yet' as const,
      feedback: 'Experimente mover e encaixar as peças antes de conferir.',
      summary: 'Montagem ainda na posição inicial ou incompleta.',
    }
  const result = verificar(config.challenge, state.arrangement)
  return {
    result: result.montado ? ('passed' as const) : ('not_yet' as const),
    feedback: result.montado
      ? solution.explanation
      : 'Confira as peças que ficaram para fora ou se sobrepuseram. Você pode continuar desta montagem.',
    summary: `${result.encaixadas} de ${config.challenge.pecas.length} peças dentro do alvo; ${result.montado ? 'montagem conferida' : 'ainda precisa de ajustes'}.`,
  }
}
