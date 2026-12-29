'use client'

import { AlgarismosGame, algarismosCartao } from './m5-algarismos'
import { CalendarioGame, calendarioCartao } from './m5-calendario'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Básico · acampamento 5. Arquivo do agente deste acampamento: só ele mexe aqui e nos
 * `m5-*.tsx`. Cada mecânica liga o seu componente; sem componente, o jogo ainda não tem tela.
 */
export const M5_JOGOS: ExploradorJogos = {
  calendario: CalendarioGame,
  algarismos: AlgarismosGame,
}

/** As figuras dos cartões A–E deste acampamento. */
export const M5_FIGURAS: ExploradorFiguras = {
  calendario: calendarioCartao,
  algarismos: algarismosCartao,
}
