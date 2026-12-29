'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { VisFuncionalGame } from './w2-funcional'
import { VisReta3dGame } from './w2-reta3d'
import { VisTrigonometriaGame } from './w2-trigonometria'

/**
 * Visionário · experiências novas das aulas do curso, grupo 2 (V19 seno e área, V24 escolhas que revelam a regra, V25 reta no espaço). Arquivo do agente deste grupo:
 * só ele mexe aqui e nos `w2-*.tsx`. Cada mecânica `aula_vis_*` liga o seu componente.
 */
export const W2_JOGOS: ExploradorJogos = {
  aula_vis_trigonometria: VisTrigonometriaGame,
  aula_vis_funcional: VisFuncionalGame,
  aula_vis_reta3d: VisReta3dGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const W2_FIGURAS: ExploradorFiguras = {}
