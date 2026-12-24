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
  /** O nome do momento na linha do alto, quando não é o de sempre daquela posição. */
  nome?: Readonly<{ key: string; title: string }>
}>

/** Os dois momentos de cada aula, pelo número da aula (1 a 12). */
export type AulasFaiscaDoGrupo = Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento]>
>

/** Os momentos de cada aula do Explorador: dois de base e, quando o conteúdo pede, mais um ou dois. */
export type AulasExploradorDoGrupo = Readonly<
  Record<number, readonly [AulaFaiscaMomento, AulaFaiscaMomento, ...AulaFaiscaMomento[]]>
>
/** O momento a mais que traz outra pergunta da prova ou da BNCC. */
export const DESAFIO = { key: 'desafio', title: 'Agora um desafio' } as const
export const OUTRO_DESAFIO = { key: 'outro-desafio', title: 'Mais um desafio' } as const
/** O momento em que a criança inventa. */
export const CRIE_O_SEU = { key: 'crie-o-seu', title: 'Agora crie o seu' } as const
