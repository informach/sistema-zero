// A escala do dinheiro do laboratório aberto (revisão de 22/12/2026). O Visionário usa as calculadoras
// do Arquiteto com cada R$ multiplicado pela escala do jogo (`ESCALA_DOS_LABORATORIOS` do core); os
// controles guardam os mesmos valores, então o gabarito não muda. O `M` das duas calculadoras lê daqui.
// Quem abre um jogo define a escala (o Arquiteto sempre 1; o Visionário e o Realizador só no laboratório,
// cada um pela sua tabela no core).
import {
  escalaDoLaboratorioDoRealizador,
  nivelDoRealizador,
} from '@sistemazero/core/activity-games/realizador-laboratorios'
import {
  escalaDoLaboratorio,
  nivelDoVisionario,
} from '@sistemazero/core/activity-games/visionario-laboratorios'

let escala = 1
// O Realizador também escreve na escala os números das contas que a calculadora mostra sem R$ (a fração
// "40 ÷ 160" do jogo 7 do básico). O Arquiteto e o Visionário não mudam: para eles fica 1.
let contaNaEscala = false

export const escalaDoDinheiro = () => escala

/** A escala dos números das contas escritas sem R$: só no laboratório do Realizador sai de 1. */
export const escalaDaConta = () => (contaNaEscala ? escala : 1)

/** @type {AbortSignal | undefined} */
let jogoAtual

function aoFecharJogo() {
  jogoAtual = undefined
  escala = 1
  contaNaEscala = false
}

/** A escala do jogo `n` aberto: só o laboratório do Visionário e o do Realizador saem de 1.
 * @param {AbortSignal} [sinal]
 */
export function usarEscalaDoJogo(tier, kind, n, sinal) {
  if (sinal?.aborted) return escala
  // Há uma escala por tela, mesmo trocando de rodada. Fechar a tela anterior não afeta a nova.
  if (sinal !== jogoAtual) {
    jogoAtual?.removeEventListener('abort', aoFecharJogo)
    jogoAtual = sinal
    sinal?.addEventListener('abort', aoFecharJogo, { once: true })
  }
  escala =
    kind !== 'lab' || typeof tier !== 'string'
      ? 1
      : tier.startsWith('visionario')
        ? escalaDoLaboratorio(nivelDoVisionario(tier), n)
        : tier.startsWith('realizador')
          ? escalaDoLaboratorioDoRealizador(nivelDoRealizador(tier), n)
          : 1
  contaNaEscala = typeof tier === 'string' && tier.startsWith('realizador')
  return escala
}

/** Roda `fn` com a escala `k` e devolve a anterior no fim (para as contas fora da tela). Com `conta`, os
 * números das contas sem R$ também seguem a escala (o que o Realizador mostra).
 * @template T
 * @param {number} k
 * @param {() => T} fn
 * @param {boolean} [conta]
 * @returns {T}
 */
export function comEscala(k, fn, conta = false) {
  const antes = escala,
    contaAntes = contaNaEscala
  escala = k
  contaNaEscala = conta
  try {
    return fn()
  } finally {
    escala = antes
    contaNaEscala = contaAntes
  }
}
