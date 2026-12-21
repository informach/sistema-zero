'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { ReaCaminhosGame } from './y2-caminhos'
import { ReaDuracaoGame } from './y2-duracao'

/**
 * Realizador · experiências novas das aulas do curso, grupo y2 (R06 e R10 caminhos, R14 duração). Arquivo do agente
 * deste grupo: só ele mexe aqui e nos `y2-*.tsx`. Cada mecânica `aula_rea_*` liga o seu componente.
 */
export const Y2_JOGOS: ExploradorJogos = {
  aula_rea_caminhos: ReaCaminhosGame,
  aula_rea_duracao: ReaDuracaoGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const Y2_FIGURAS: ExploradorFiguras = {}
