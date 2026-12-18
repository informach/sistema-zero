'use client'

import { InvBarrasGame } from './n1-barras'
import { InvParidadeGame } from './n1-paridade'
import { InvRestosGame } from './n1-restos'
import { InvSinaisGame } from './n1-sinais'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Inventor · experiências novas das aulas do curso, grupo 1 (I05 restos, I06 paridade, I07 sinais, I08/I21 barras). Arquivo do agente deste
 * grupo: só ele mexe aqui e nos `n1-*.tsx`. Cada mecânica `aula_inv_*` liga o seu componente.
 */
export const N1_JOGOS: ExploradorJogos = {
  aula_inv_restos: InvRestosGame,
  aula_inv_paridade: InvParidadeGame,
  aula_inv_sinais: InvSinaisGame,
  aula_inv_barras: InvBarrasGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const N1_FIGURAS: ExploradorFiguras = {}
