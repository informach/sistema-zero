import type { FaiscaGameConfig, FaiscaGameSolution } from '../schemas'

/**
 * Um momento da seção "Faça você" de uma aula da Faísca: 1 · como no vídeo (o mesmo exemplo) ou
 * 2 · agora outro caso (a verificação do roteiro, jogável). `rever` é a frase-chave do vídeo que o
 * Zappy repete no botão Rever. A solução é privada: o player recebe o momento sem ela.
 */
export type AulaFaiscaMomento = Readonly<{
  prompt: string
  hints: readonly string[]
  rever: string
  config: FaiscaGameConfig
  solution: FaiscaGameSolution
}>

/** Os dois momentos de cada aula, pelo número da aula (1 a 12). */
export type AulasFaiscaDoGrupo = Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
>
