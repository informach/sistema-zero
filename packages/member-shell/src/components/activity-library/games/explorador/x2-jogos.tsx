'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { BalancaGame } from './x2-balanca'
import { DireitaGame } from './x2-direita'
import { GraficoGame } from './x2-grafico'
import { ReguaGame } from './x2-regua'
import { TabelaGame } from './x2-tabela'

/**
 * Explorador · experiências das aulas do curso, grupo 2 (E05–E09). Arquivo do agente deste grupo: só
 * ele mexe aqui e nos `x2-*.tsx`. Cada mecânica `aula_exp_*` liga o seu componente.
 */
export const X2_JOGOS: ExploradorJogos = {
  aula_exp_regua: ReguaGame,
  aula_exp_direita: DireitaGame,
  aula_exp_tabela: TabelaGame,
  aula_exp_grafico: GraficoGame,
  aula_exp_balanca: BalancaGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const X2_FIGURAS: ExploradorFiguras = {}
