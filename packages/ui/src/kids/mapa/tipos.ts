import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { CorDeFuncao } from '../regua'
import type { Icone } from '../tipos'

export type Materia = 'matematica' | 'financas' | 'computacao' | 'digitacao' | 'empreendedorismo'

export interface ParadaDoMapa {
  nome: string
  /** A ordem no caminho, a partir de 1. */
  numero: number
  icone: Icone
  /** De 0 a 3; `null` quando as estrelas não vieram: somem, em vez de zerar. */
  estrelas: number | null
  /** O nome das três rodadas (Computação, do Inventor em diante). Só aparece em tela larga. */
  rodadas?: readonly string[]
  /** O desafio final que mora dentro de uma ilha (Computação da Faísca): bola marinho. */
  desafio?: boolean
  /** "Pendentes" ligado: o que já terminou fica apagado no mesmo lugar. */
  apagada?: boolean
  /** A bandeira amarela: "Falta o desafio final". */
  falta?: string
}

export interface LugarDoMapa {
  /** Sem nome, é uma ilha de uma parada só: o lugar já tem o nome dela. */
  nome?: string
  /** O nome do grupo ("Banco da vila") ou do desenho ("banco"). */
  marco: string
  /** O desenho próprio de um jogo, no lugar do marco: uma caixa de 110 por 108, com o chão em 108. */
  desenho?: string
  paradas: readonly ParadaDoMapa[]
}

/** A última ilha: o simulado da biblioteca, ou a porta para a outra parte do mapa. */
export type FimDoMapa =
  | { tipo: 'final'; nome: string; feito?: boolean }
  | { tipo: 'parte'; nome: string }

export interface PedidoDoMapa {
  banda: AgeBand
  materia: Materia
  /** A largura do lugar onde o mapa entra, em px. */
  largura: number
  lugares: readonly LugarDoMapa[]
  fim?: FimDoMapa | null
  /** O número da parada de agora; `'fim'` quando só falta a última ilha; `null` sem nenhuma. */
  agora: number | 'fim' | null
  /** No celular, as ilhas abertas além da de agora (posição em `lugares`). */
  abertos?: readonly number[]
  /** O mar inteiro já desenhado, de 1200 por 600 (Computação da Faísca, onde cada nível tem o seu). */
  cena?: string
  /** As medidas da faixa, em px. Vêm da tela, para acompanhar "Botões maiores". */
  medidas?: MedidasDoMapa
}

export interface MedidasDoMapa {
  parada: number
  apoio: number
  cartao: number
  zappy: number
}

export interface PlacaMontada {
  lugar: number
  x: number
  y: number
  /** O ponto é o meio da placa; senão, é o começo dela. */
  noMeio: boolean
  larguraMaxima?: number
  pequena: boolean
  /** Ilha fechada do celular: a placa é o botão que abre. */
  abre: boolean
}

export interface ParadaMontada {
  lugar: number
  parada: ParadaDoMapa
  cor: CorDeFuncao
  /** O canto de cima, à esquerda, da caixa da parada. */
  x: number
  y: number
  largura: number
  /** A largura do nome, já quebrado em linhas parecidas. */
  larguraDoNome: number
  agora: boolean
}

export interface MapaMontado {
  largura: number
  altura: number
  /** Na Faísca o mapa inteiro cresce com a tela: a medida da bola e da letra, em px. */
  medida?: { parada: number; letra: number }
  /** O mar, as ilhas, o caminho e os lugares, num `<svg>` só. */
  arte: string
  placas: PlacaMontada[]
  paradas: ParadaMontada[]
  fim: { x: number; y: number; largura: number; agora: boolean } | null
  /** O canto de cima, à esquerda, do Zappy, que espera na parada de agora. */
  zappy: { x: number; y: number; lado: number } | null
}
