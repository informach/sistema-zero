'use client'

import { InvMalhaGame } from './n2-malha'
import { InvPiramideGame } from './n2-piramide'
import { InvUrnaGame } from './n2-urna'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Inventor · experiências novas das aulas do curso, grupo 2 (I10 malha, I13 pirâmide, I16 urna). Arquivo do agente deste
 * grupo: só ele mexe aqui e nos `n2-*.tsx`. Cada mecânica `aula_inv_*` liga o seu componente.
 */
export const N2_JOGOS: ExploradorJogos = {
  aula_inv_malha: InvMalhaGame,
  aula_inv_piramide: InvPiramideGame,
  aula_inv_urna: InvUrnaGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const N2_FIGURAS: ExploradorFiguras = {}
