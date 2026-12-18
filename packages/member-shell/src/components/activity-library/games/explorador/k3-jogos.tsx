'use client'

import { CaixasGame } from './k3-caixas'
import { EscalaGame } from './k3-escala'
import { MedianaGame } from './k3-mediana'
import { PistasGame } from './k3-pistas'
import { PorcentoGame } from './k3-porcento'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Construtor · experiências das aulas do curso, grupo 3 (aulas 11–15). Arquivo do agente deste
 * grupo: só ele mexe aqui e nos `k3-*.tsx`. Cada mecânica `aula_con_*` liga o seu componente.
 */
export const K3_JOGOS: ExploradorJogos = {
  aula_con_mediana: MedianaGame,
  aula_con_pistas: PistasGame,
  aula_con_porcento: PorcentoGame,
  aula_con_escala: EscalaGame,
  aula_con_caixas: CaixasGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const K3_FIGURAS: ExploradorFiguras = {}
