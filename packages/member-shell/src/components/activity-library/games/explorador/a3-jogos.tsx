'use client'

import { ParesView } from './a3-pares'
import { PistasView } from './a3-pistas'
import { SacolaView } from './a3-sacola'
import { SementeView } from './a3-semente'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Faísca · experiências das aulas, grupo 3 (A09–A12). Arquivo do agente deste grupo: só ele mexe
 * aqui e nos `a3-*.tsx`. Cada mecânica liga o seu componente.
 */
export const A3_JOGOS: ExploradorJogos = {
  aula_semente: SementeView,
  aula_pistas: PistasView,
  aula_sacola: SacolaView,
  aula_pares: ParesView,
}

/** As experiências das aulas não têm cartão A–E. */
export const A3_FIGURAS: ExploradorFiguras = {}
