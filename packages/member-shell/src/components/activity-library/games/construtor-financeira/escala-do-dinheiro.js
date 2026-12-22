// A escala do dinheiro do laboratório aberto (revisão de 22/12/2026). O Visionário usa as calculadoras
// do Arquiteto com cada R$ multiplicado pela escala do jogo (`ESCALA_DOS_LABORATORIOS` do core); os
// controles guardam os mesmos valores, então o gabarito não muda. O `M` das duas calculadoras lê daqui.
// Quem abre um jogo define a escala (o Arquiteto e o Realizador sempre 1; o Visionário só no laboratório).
import {
  escalaDoLaboratorio,
  nivelDoVisionario,
} from '@sistemazero/core/activity-games/visionario-laboratorios'

let escala = 1

export const escalaDoDinheiro = () => escala

/** A escala do jogo `n` aberto: só o laboratório do Visionário sai de 1. */
export function usarEscalaDoJogo(tier, kind, n) {
  escala =
    kind === 'lab' && typeof tier === 'string' && tier.startsWith('visionario')
      ? escalaDoLaboratorio(nivelDoVisionario(tier), n)
      : 1
  return escala
}

/** Roda `fn` com a escala `k` e devolve a anterior no fim (para as contas fora da tela). */
export function comEscala(k, fn) {
  const antes = escala
  escala = k
  try {
    return fn()
  } finally {
    escala = antes
  }
}
