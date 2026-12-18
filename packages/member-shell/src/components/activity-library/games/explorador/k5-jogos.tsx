'use client'

import { DiagonaisGame } from './k5-diagonais'
import { DivisaoGame } from './k5-divisao'
import { RetangulosGame } from './k5-retangulos'
import { TempoGame } from './k5-tempo'
import { UnidadeGame } from './k5-unidade'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Construtor · experiências das aulas do curso, grupo 5 (aulas 21–25). Arquivo do agente deste
 * grupo: só ele mexe aqui e nos `k5-*.tsx`. Cada mecânica `aula_con_*` liga o seu componente.
 */
export const K5_JOGOS: ExploradorJogos = {
  aula_con_divisao: DivisaoGame,
  aula_con_unidade: UnidadeGame,
  aula_con_tempo: TempoGame,
  aula_con_retangulos: RetangulosGame,
  aula_con_diagonais: DiagonaisGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const K5_FIGURAS: ExploradorFiguras = {}
