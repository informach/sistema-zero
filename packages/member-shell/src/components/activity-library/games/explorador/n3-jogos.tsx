'use client'

import { InvarianteGame } from './n3-invariante'
import { MagicoGame } from './n3-magico'
import { MaquinaGame } from './n3-maquina'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Inventor · experiências novas das aulas do curso, grupo 3 (I18 invariante, I27 quadrado mágico,
 * I28 máquina). Arquivo do agente deste grupo: só ele mexe aqui e nos `n3-*.tsx`. Cada mecânica
 * `aula_inv_*` liga o seu componente.
 */
export const N3_JOGOS: ExploradorJogos = {
  aula_inv_invariante: InvarianteGame,
  aula_inv_magico: MagicoGame,
  aula_inv_maquina: MaquinaGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const N3_FIGURAS: ExploradorFiguras = {}
