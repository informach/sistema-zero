'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { AreaGame } from './x3-area'
import { CaixasGame } from './x3-caixas'
import { CaminhosGame } from './x3-caminhos'
import { CrescerGame } from './x3-crescer'

/**
 * Explorador · experiências das aulas do curso, grupo 3 (E10–E13). Arquivo do agente deste grupo: só
 * ele mexe aqui e nos `x3-*.tsx`. Cada mecânica `aula_exp_*` liga o seu componente.
 */
export const X3_JOGOS: ExploradorJogos = {
  aula_exp_caminhos: CaminhosGame,
  aula_exp_area: AreaGame,
  aula_exp_crescer: CrescerGame,
  aula_exp_caixas: CaixasGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const X3_FIGURAS: ExploradorFiguras = {}
