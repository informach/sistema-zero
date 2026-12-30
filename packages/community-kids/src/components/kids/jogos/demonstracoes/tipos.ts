import type {
  FaiscaGameConfig,
  FaiscaGameConfigOf,
  FaiscaGameMechanic,
} from '@sistemazero/core/activity-games'

/**
 * Uma jogada da demonstração. A mãozinha vai até a peça de nome `alvo` (o nome acessível do botão,
 * o mesmo que o leitor de tela diz) e toca nela de verdade; com `aponta`, só mostra, sem tocar.
 */
export type PassoDaDemonstracao = Readonly<{
  alvo: string | RegExp
  fala: string
  aponta?: true
  /** Qual das peças com esse nome (a 2ª flor é `n: 1`). */
  n?: number
  /** Quanto esperar depois do toque, em ms (o barco que viaja, o Zappy que voa). */
  espera?: number
}>

/**
 * O que a mãozinha joga na abertura. `exemplo` é uma rodada SÓ da demonstração, diferente da que a
 * criança vai jogar: mostra como se mexe, sem dar a resposta. É uma jogada só, não a rodada inteira.
 */
export type RoteiroDaDemonstracao = Readonly<{
  exemplo: FaiscaGameConfig
  /** A consulta já digitada no navegador de exemplo. */
  buscaInicial?: string
  passos: readonly PassoDaDemonstracao[]
}>

export type RoteirosPorMecanica = {
  readonly [M in FaiscaGameMechanic]?: (config: FaiscaGameConfigOf<M>) => RoteiroDaDemonstracao
}

export const toca = (
  alvo: string | RegExp,
  fala: string,
  espera?: number,
): PassoDaDemonstracao => ({ alvo, fala, ...(espera ? { espera } : {}) })

export const aponta = (alvo: string | RegExp, fala: string): PassoDaDemonstracao => ({
  alvo,
  fala,
  aponta: true,
})
