import type { ExploradorMechanic, FaiscaGameConfig } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import type { FaiscaAvGameProps } from '../faisca-av-kit'

/** As props de um jogo do Explorador: as do Avançado (placa, jeitos achados, “Achei todos”). */
export type ExploradorGameProps<M extends ExploradorMechanic> = FaiscaAvGameProps<M>

/** Os jogos de um acampamento: a mecânica e o componente que a desenha. */
export type ExploradorJogos = Readonly<{
  [M in ExploradorMechanic]?: (props: ExploradorGameProps<M>) => ReactNode
}>

/** A figura do cartão A–E de cada mecânica (`null` = o brinquedo parado, como na Faísca). */
export type ExploradorFiguras = Readonly<{
  [M in ExploradorMechanic]?: (config: Extract<FaiscaGameConfig, { mechanic: M }>) => ReactNode
}>
