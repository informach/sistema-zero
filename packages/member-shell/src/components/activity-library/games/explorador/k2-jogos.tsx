'use client'

import { AreaGame } from './k2-area'
import { CaminhosGame } from './k2-caminhos'
import { GirosGame } from './k2-giros'
import { MontarGame } from './k2-montar'
import { TabelaGame } from './k2-tabela'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Construtor · experiências das aulas do curso, grupo 2 (aulas 6–10). Arquivo do agente deste
 * grupo: só ele mexe aqui e nos `k2-*.tsx`. Cada mecânica `aula_con_*` liga o seu componente.
 */
export const K2_JOGOS: ExploradorJogos = {
  aula_con_montar: MontarGame,
  aula_con_giros: GirosGame,
  aula_con_area: AreaGame,
  aula_con_tabela: TabelaGame,
  aula_con_caminhos: CaminhosGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const K2_FIGURAS: ExploradorFiguras = {}
