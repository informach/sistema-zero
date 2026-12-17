'use client'

import { DobrarGame, figuraDobrar } from './i3-dobrar'
import { EsquinasGame, figuraEsquinas } from './i3-esquinas'
import { figuraLanafrente, LanafrenteGame } from './i3-lanafrente'
import { figuraTrocas, TrocasGame } from './i3-trocas'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Explorador Intermediário · acampamento 3: Igualdades e caminhos (I09–I12). Arquivo do agente
 * deste acampamento: só ele mexe aqui e nos `i3-*.tsx`. Cada mecânica liga o seu componente.
 */
export const I3_JOGOS: ExploradorJogos = {
  trocas: TrocasGame,
  esquinas: EsquinasGame,
  dobrar: DobrarGame,
  lanafrente: LanafrenteGame,
}

/** As figuras dos cartões A–E deste acampamento. */
export const I3_FIGURAS: ExploradorFiguras = {
  trocas: figuraTrocas,
  esquinas: figuraEsquinas,
  dobrar: figuraDobrar,
  lanafrente: figuraLanafrente,
}
