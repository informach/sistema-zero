'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { ReaBarrasGame } from './y1-barras'
import { ReaFiosGame } from './y1-fios'
import { ReaVistasGame } from './y1-vistas'

/**
 * Realizador · experiências novas das aulas do curso, grupo y1 (R03 vistas, R04 barras, R05 fios). Arquivo do agente
 * deste grupo: só ele mexe aqui e nos `y1-*.tsx`. Cada mecânica `aula_rea_*` liga o seu componente.
 */
export const Y1_JOGOS: ExploradorJogos = {
  aula_rea_vistas: ReaVistasGame,
  aula_rea_barras: ReaBarrasGame,
  aula_rea_fios: ReaFiosGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const Y1_FIGURAS: ExploradorFiguras = {}
