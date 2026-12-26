import { iconeDeTexto } from '@sistemazero/ui/kids/icone-de-texto'
import type { LucideIcon } from 'lucide-react'

/** Uma parada do desenho: qual jogo ela abre (a ordem no catálogo, a partir de 1) e o ícone. */
export interface ParadaDesenhada {
  jogo: number
  icone: LucideIcon
  /** O desafio final que mora dentro de uma ilha (Computação da Faísca). */
  desafio?: boolean
}

export interface LugarDesenhado {
  /** Sem nome, é uma ilha de uma parada só. */
  nome?: string
  /** O nome do desenho (`farol`) ou do grupo que já tem um (`Feira da vila`). */
  marco: string
  /** O desenho próprio do jogo, no lugar do marco (Computação do Explorador). */
  desenho?: string
  paradas: readonly ParadaDesenhada[]
}

/**
 * Onde cada jogo mora no mapa. Só o desenho: o nome, as estrelas e a rodada de cada parada vêm do
 * próprio jogo, para o mapa nunca dizer uma coisa e o jogo outra.
 */
export interface MapaDesenhado {
  /** O mar já pronto (`public/mapas/<cena>.svg`), quando o nível tem o seu. */
  cena?: string
  lugares: readonly LugarDesenhado[]
}

export type NivelDoMapa = 'basico' | 'intermediario' | 'avancado'
export type MapasDaMateria = Readonly<Record<NivelDoMapa, MapaDesenhado>>

/** O ícone desenhado para uma parada da Faísca: um traço só ou o miolo de um `<svg>`. */
export const traco = (desenho: string) =>
  iconeDeTexto(desenho.startsWith('<') ? desenho : `<path d="${desenho}"/>`)
