/**
 * Jogo de Treino: o aviso `sz:round-played` que a prévia do Estúdio manda a cada rodada jogada
 * (`window.__szReportRound`, em `studio/src/preview/inputBridge.ts`). Só serve para o player
 * saber que a criança JOGOU; nunca concede acesso, conclusão ou certificado.
 */

/** O teto de rodadas do Jogo de Treino (`rodadas` no runtime da extensão: 1 a 50). */
export const TRAINING_ROUNDS_MAX = 50

export type TrainingRound = Readonly<{
  round: number
  total: number
  correct: boolean
  firstTry: boolean
}>

function roundNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 ? value : null
}

/** Lê o aviso: inteiros finitos, `1 <= round <= total <= 50` e booleanos estritos. */
export function readTrainingRound(data: unknown): TrainingRound | null {
  if (typeof data !== 'object' || data === null) return null
  const message = data as Record<string, unknown>
  if (message.type !== 'sz:round-played') return null
  const round = roundNumber(message.round)
  const total = roundNumber(message.total)
  if (round === null || total === null || total > TRAINING_ROUNDS_MAX || round > total) return null
  if (typeof message.correct !== 'boolean' || typeof message.firstTry !== 'boolean') return null
  if (message.firstTry && !message.correct) return null
  return { round, total, correct: message.correct, firstTry: message.firstTry }
}

/**
 * Uma execução do jogo conta as rodadas de 1 em diante. Devolve `true` só para a rodada nova da
 * execução atual: a repetida e a de uma execução anterior (número menor, outro total) ficam de
 * fora. A rodada 1 começa uma execução nova (o jogo recomeçou).
 */
export function createTrainingRoundTracker(): (round: TrainingRound) => boolean {
  let run: { total: number; last: number } | null = null
  return (next) => {
    if (next.round === 1) {
      if (run && run.total === next.total && run.last === 1) return false
      run = { total: next.total, last: 1 }
      return true
    }
    if (!run || run.total !== next.total || next.round <= run.last) return false
    run = { total: run.total, last: next.round }
    return true
  }
}
