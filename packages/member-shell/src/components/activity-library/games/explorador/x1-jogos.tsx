'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { BarrasGame } from './x1-barras'
import { CasasGame } from './x1-casas'
import { SaltosGame } from './x1-saltos'
import { VistasGame } from './x1-vistas'

/**
 * Explorador · experiências das aulas do curso, grupo 1 (E01–E04). Arquivo do agente deste grupo: só
 * ele mexe aqui e nos `x1-*.tsx`. Cada mecânica `aula_exp_*` liga o seu componente.
 */
export const X1_JOGOS: ExploradorJogos = {
  aula_exp_casas: CasasGame,
  aula_exp_saltos: SaltosGame,
  aula_exp_vistas: VistasGame,
  aula_exp_barras: BarrasGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const X1_FIGURAS: ExploradorFiguras = {}
