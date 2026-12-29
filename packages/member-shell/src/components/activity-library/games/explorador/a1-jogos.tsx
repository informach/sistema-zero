'use client'

import { BlocoGame } from './a1-bloco'
import { ChegouGame } from './a1-chegou'
import { IguaisGame } from './a1-iguais'
import { LugaresGame } from './a1-lugares'
import type { ExploradorFiguras, ExploradorJogos } from './tipos'

/**
 * Faísca · experiências das aulas, grupo 1 (A01–A04). Arquivo do agente deste grupo: só ele mexe
 * aqui e nos `a1-*.tsx`. Cada mecânica liga o seu componente.
 */
export const A1_JOGOS: ExploradorJogos = {
  aula_lugares: LugaresGame,
  aula_chegou: ChegouGame,
  aula_iguais: IguaisGame,
  aula_bloco: BlocoGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const A1_FIGURAS: ExploradorFiguras = {}
