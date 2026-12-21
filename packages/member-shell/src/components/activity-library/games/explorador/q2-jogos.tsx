'use client'

import { ArqRaizGame } from './q2-raiz'
import { ArqSeparadoresGame } from './q2-separadores'
import { ArqSistemaGame } from './q2-sistema'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Arquiteto · experiências novas das aulas do curso, grupo 2 (A19 separadores, A23 raiz, A28 sistema). Arquivo do agente deste
 * grupo: só ele mexe aqui e nos `q2-*.tsx`. Cada mecânica `aula_arq_*` liga o seu componente.
 */
export const Q2_JOGOS: ExploradorJogos = {
  aula_arq_separadores: ArqSeparadoresGame,
  aula_arq_raiz: ArqRaizGame,
  aula_arq_sistema: ArqSistemaGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const Q2_FIGURAS: ExploradorFiguras = {}
