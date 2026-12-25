/**
 * Toque nos motores 3D da partida (MP-36 a MP-38): o contrato entre a superfície de toque de quem
 * hospeda (`preview/engineTouchControls.ts`) e a ponte de cada motor. Mesmo desenho do Jogo 2D
 * (`preview/game2dTouchControls.ts`): só intenções limitadas de controle saem da superfície, nunca
 * eventos de teclado sintéticos. A ponte diz o que o jogador tem (direcional, pular e os botões das
 * ações sem argumento das regras) e traduz cada toque no mesmo caminho do teclado.
 */

/** Um botão de ação na superfície: o texto curto e o nome para o leitor de tela. */
export interface EngineTouchButton {
  readonly text: string
  readonly label: string
}

/** O que a superfície desenha para este jogador. */
export interface EngineTouchLayout {
  /** Direcional de quatro setas (andar no chão: esquerda, direita, frente e trás). */
  readonly movement: boolean
  /** Botão de pular (as regras pedem o pulo junto com o andar). */
  readonly jump: boolean
  readonly buttons: readonly EngineTouchButton[]
}

export type EngineTouchControl = 'left' | 'right' | 'up' | 'down' | 'jump' | 'button'

export interface EngineTouchEvent {
  readonly control: EngineTouchControl
  /** Só nos botões: a posição na lista do `EngineTouchLayout`. */
  readonly index: number
  readonly pressed: boolean
}

/** O lado de quem hospeda: a ponte assina uma vez, com o desenho que ela quer. */
export interface EngineTouchSource {
  subscribeControls?(
    layout: EngineTouchLayout,
    listener: (event: EngineTouchEvent) => void,
  ): () => void
}

/** O máximo de botões de ação no toque: a mão da criança alcança sem cobrir o jogo. */
export const ENGINE_TOUCH_MAX_BUTTONS = 5
const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const

/** Os botões de ação, na ordem das regras, com letras grandes e o nome para o leitor de tela. */
export function engineTouchButtons(count: number): EngineTouchButton[] {
  return LETTERS.slice(0, Math.max(0, Math.min(count, ENGINE_TOUCH_MAX_BUTTONS))).map((letter) => ({
    text: letter,
    label: `Ação ${letter}`,
  }))
}

/** As setas do direcional no código de tecla que a ponte já entende. */
export const ENGINE_TOUCH_MOVE_CODES: Readonly<Record<'left' | 'right' | 'up' | 'down', string>> =
  Object.freeze({
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
  })
