'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { VisInducaoGame } from './w1-inducao'
import { VisPolinomioGame } from './w1-polinomio'
import { VisRecorrenciaGame } from './w1-recorrencia'

/**
 * Visionário · experiências novas das aulas do curso, grupo 1 (V08 valor e resto, V09 próximo termo, V10 quadrado por camadas). Arquivo do agente deste grupo:
 * só ele mexe aqui e nos `w1-*.tsx`. Cada mecânica `aula_vis_*` liga o seu componente.
 */
export const W1_JOGOS: ExploradorJogos = {
  aula_vis_polinomio: VisPolinomioGame,
  aula_vis_recorrencia: VisRecorrenciaGame,
  aula_vis_inducao: VisInducaoGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const W1_FIGURAS: ExploradorFiguras = {}
