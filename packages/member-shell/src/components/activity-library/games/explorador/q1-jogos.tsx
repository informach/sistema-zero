'use client'

import { ArqCandidatosGame } from './q1-candidatos'
import { ArqPitagorasGame } from './q1-pitagoras'
import { ArqRegrasGame } from './q1-regras'
import { ArqSemelhancaGame } from './q1-semelhanca'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Arquiteto · experiências novas das aulas do curso, grupo 1 (A10 candidatos, A13 regras, A15 semelhança, A16 Pitágoras). Arquivo do agente deste
 * grupo: só ele mexe aqui e nos `q1-*.tsx`. Cada mecânica `aula_arq_*` liga o seu componente.
 */
export const Q1_JOGOS: ExploradorJogos = {
  aula_arq_candidatos: ArqCandidatosGame,
  aula_arq_regras: ArqRegrasGame,
  aula_arq_semelhanca: ArqSemelhancaGame,
  aula_arq_pitagoras: ArqPitagorasGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const Q1_FIGURAS: ExploradorFiguras = {}
