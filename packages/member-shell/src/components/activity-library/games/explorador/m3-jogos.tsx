'use client'

import { figuraPesos, PesosGame } from './m3-balanca'
import { CobrirGame, figuraCobrir } from './m3-cobrir'
import { figuraRuas, RuasGame } from './m3-ruas'
import { figuraTorres, TorresGame } from './m3-torres'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Básico · acampamento 3. Arquivo do agente deste acampamento: só ele mexe aqui e nos
 * `m3-*.tsx`. Cada mecânica liga o seu componente; sem componente, o jogo ainda não tem tela.
 */
export const M3_JOGOS: ExploradorJogos = {
  pesos: PesosGame,
  ruas: RuasGame,
  cobrir: CobrirGame,
  torres: TorresGame,
}

/** As figuras dos cartões A–E deste acampamento. */
export const M3_FIGURAS: ExploradorFiguras = {
  pesos: figuraPesos,
  ruas: figuraRuas,
  cobrir: figuraCobrir,
  torres: figuraTorres,
}
