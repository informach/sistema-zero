'use client'

import { ConBalancaGame } from './k1-balanca'
import { ConCasasGame } from './k1-casas'
import { ConCicloGame } from './k1-ciclo'
import { ConDuracaoGame } from './k1-duracao'
import { ConFracoesGame } from './k1-fracoes'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Construtor · experiências das aulas do curso, grupo 1 (aulas 1–5). Arquivo do agente deste
 * grupo: só ele mexe aqui e nos `k1-*.tsx`. Cada mecânica `aula_con_*` liga o seu componente.
 */
export const K1_JOGOS: ExploradorJogos = {
  aula_con_casas: ConCasasGame,
  aula_con_duracao: ConDuracaoGame,
  aula_con_ciclo: ConCicloGame,
  aula_con_fracoes: ConFracoesGame,
  aula_con_balanca: ConBalancaGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const K1_FIGURAS: ExploradorFiguras = {}
