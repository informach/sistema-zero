'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { VisEntreQuadradosGame } from './w3-entre'
import { VisSeparadoresGame } from './w3-separadores'

/**
 * Visionário · experiências novas das aulas do curso, grupo 3 (V33 peças iguais e separadores, V34 entre dois quadrados). Arquivo do agente deste grupo:
 * só ele mexe aqui e nos `w3-*.tsx`. Cada mecânica `aula_vis_*` liga o seu componente.
 */
export const W3_JOGOS: ExploradorJogos = {
  aula_vis_separadores: VisSeparadoresGame,
  aula_vis_entre_quadrados: VisEntreQuadradosGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const W3_FIGURAS: ExploradorFiguras = {}
