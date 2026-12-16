'use client'

import {
  type FaiscaGameConfig,
  type FaiscaGamePlay,
  isExploradorGame,
} from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import type { FaiscaRound } from '../faisca-av-kit'
import type { FaiscaGameMode } from '../faisca-game-kit'
import { M1_FIGURAS, M1_JOGOS } from './m1-jogos'
import { M2_FIGURAS, M2_JOGOS } from './m2-jogos'
import { M3_FIGURAS, M3_JOGOS } from './m3-jogos'
import { M4_FIGURAS, M4_JOGOS } from './m4-jogos'
import { M5_FIGURAS, M5_JOGOS } from './m5-jogos'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

type Common = Readonly<{
  id: string
  disabled: boolean
  marks: ReadonlySet<string>
  mode: FaiscaGameMode
  onSay: (text: string) => void
  onPlay: (play: FaiscaGamePlay) => void
  onDecide: (play: FaiscaGamePlay) => void
  round: FaiscaRound
}>

const JOGOS: ExploradorJogos = { ...M1_JOGOS, ...M2_JOGOS, ...M3_JOGOS, ...M4_JOGOS, ...M5_JOGOS }
const FIGURAS: ExploradorFiguras = {
  ...M1_FIGURAS,
  ...M2_FIGURAS,
  ...M3_FIGURAS,
  ...M4_FIGURAS,
  ...M5_FIGURAS,
}

type AnyView = (props: Common & { config: FaiscaGameConfig; play: FaiscaGamePlay }) => ReactNode

/**
 * Despacho do Explorador: cada acampamento registra os seus jogos (`mN-jogos.tsx`). Fora do
 * Explorador devolve `undefined` e a Faísca segue como sempre.
 */
export function exploradorGame(
  config: FaiscaGameConfig,
  play: FaiscaGamePlay,
  common: Common,
): ReactNode | undefined {
  if (!isExploradorGame(config) || config.mechanic !== play.mechanic) return undefined
  const View = JOGOS[config.mechanic] as AnyView | undefined
  if (!View) return null
  return <View {...common} config={config} play={play} />
}

/** A figura do cartão A–E de um jogo do Explorador (`undefined` fora do Explorador). */
export function exploradorCardFigure(config: FaiscaGameConfig): ReactNode | undefined {
  if (!isExploradorGame(config)) return undefined
  const figura = FIGURAS[config.mechanic] as ((config: FaiscaGameConfig) => ReactNode) | undefined
  return figura ? figura(config) : null
}
