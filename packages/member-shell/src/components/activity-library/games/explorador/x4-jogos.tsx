'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { CodigoGame } from './x4-codigo'
import { GuardarGame } from './x4-guardar'
import { RetangulosGame } from './x4-retangulos'
import { TempoGame } from './x4-tempo'
import { UnidadeGame } from './x4-unidade'

/**
 * Explorador · experiências das aulas do curso, grupo 4 (E14–E18). Arquivo do agente deste grupo: só
 * ele mexe aqui e nos `x4-*.tsx`. Cada mecânica `aula_exp_*` liga o seu componente.
 */
export const X4_JOGOS: ExploradorJogos = {
  aula_exp_codigo: CodigoGame,
  aula_exp_guardar: GuardarGame,
  aula_exp_unidade: UnidadeGame,
  aula_exp_tempo: TempoGame,
  aula_exp_retangulos: RetangulosGame,
}

/** As experiências das aulas não têm cartão A–E. */
export const X4_FIGURAS: ExploradorFiguras = {}
