'use client'

import { ArosGame } from './k4-aros'
import { CodigoConGame } from './k4-codigo'
import { GuardarConGame } from './k4-guardar'
import { ProdutosGame } from './k4-produtos'
import { TrocasGame } from './k4-trocas'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Construtor · experiências das aulas do curso, grupo 4 (aulas 16–20). Arquivo do agente deste
 * grupo: só ele mexe aqui e nos `k4-*.tsx`. Cada mecânica `aula_con_*` liga o seu componente.
 */
export const K4_JOGOS: ExploradorJogos = {
  aula_con_aros: ArosGame,
  aula_con_codigo: CodigoConGame,
  aula_con_guardar: GuardarConGame,
  aula_con_trocas: TrocasGame,
  aula_con_produtos: ProdutosGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const K4_FIGURAS: ExploradorFiguras = {}
