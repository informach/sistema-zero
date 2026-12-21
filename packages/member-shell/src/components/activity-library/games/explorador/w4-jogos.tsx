'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { VisTabelaGame } from './w4-tabela'

/**
 * Visionário · experiências novas das aulas do curso, grupo 4 (V20 a tabela das moedas e dos dados). Arquivo do agente deste grupo:
 * só ele mexe aqui e nos `w4-*.tsx`. Cada mecânica `aula_vis_*` liga o seu componente.
 */
export const W4_JOGOS: ExploradorJogos = {
  aula_vis_tabela_casos: VisTabelaGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const W4_FIGURAS: ExploradorFiguras = {}
