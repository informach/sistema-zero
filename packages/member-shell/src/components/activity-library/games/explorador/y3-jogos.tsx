'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { ReaBalancaGame } from './y3-balanca'
import { ReaGirosGame } from './y3-giros'
import { ReaMedianaGame } from './y3-mediana'

/**
 * Realizador · experiências novas das aulas do curso, grupo y3 (R08 mediana, R09 balança, R16 giros). Arquivo do agente
 * deste grupo: só ele mexe aqui e nos `y3-*.tsx`. Cada mecânica `aula_rea_*` liga o seu componente.
 */
export const Y3_JOGOS: ExploradorJogos = {
  aula_rea_mediana: ReaMedianaGame,
  aula_rea_balanca: ReaBalancaGame,
  aula_rea_giros: ReaGirosGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const Y3_FIGURAS: ExploradorFiguras = {}
